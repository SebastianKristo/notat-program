// Liquid Glass på iPhone og iPad (iOS 26): de faste knappene øverst og nederst tegnes som systemets glassknapper.
// CSS kan ikke lage ekte glass i appvisningen (WKWebView). Tillegget i native/glass legger native glassknapper over
// appvisningen, på samme plass som web-knappene. Web-knappene blir usynlige (beholder plassen), og et trykk på
// glasset kjører samme handling som web-knappen.
//
// Bruk: gi web-knappen data-glass="<nøkkel>" og beskriv den i spec (et ref-objekt, fylles under render):
//   { <nøkkel>: { gruppe, valgt, prikk, deler: [{ id?, symbol, tekst, etikett, bilde, dempet, fet, venstre, f }] } }
// symbol er et SF Symbol-navn. bilde: true tegner [data-glass-bilde] i knappen (Skjold-merket) som bilde.
// Knapper i samme gruppe smelter sammen som i systemets verktøylinjer.
//
// Glasset skjules for en knapp når noe annet ligger over den (meny, vindu, KI-arket): da vises web-knappen under.
// Android, nettleseren, Mac og eldre iOS: ingenting skjer, CSS-knappene vises som før.
import { useEffect, useLayoutEffect, useState } from 'react';
import { registerPlugin } from '@capacitor/core';
import { isCapacitor, platform } from './native.js';

const SkjoldGlass = registerPlugin('SkjoldGlass');

let stotte = null;
const harGlass = () => stotte ??= isCapacitor() && platform() === 'ios'
  ? SkjoldGlass.tilgjengelig().then(r => !!r?.aktiv, () => false)
  : Promise.resolve(false);

const VIST = 'data-glass-vist';

export function useGlass(ramme, spec) {
  const [aktiv, setAktiv] = useState(false);
  const [planlegg, setPlanlegg] = useState(null);
  useEffect(() => { let av = false; harGlass().then(a => { if (!av) setAktiv(a); }); return () => { av = true; }; }, []);

  useEffect(() => {
    if (!aktiv) return;
    let raf = 0, sist = '', stoppet = false, versjon = 0;
    const synk = async () => {
      raf = 0;
      const v = ++versjon;
      const { knapper, vist } = await mal(ramme.current, spec.current || {});
      if (stoppet || v !== versjon) return;
      const morkt = getComputedStyle(document.documentElement).colorScheme !== 'light';
      const json = JSON.stringify([knapper, morkt]);
      if (json !== sist) {
        sist = json;
        try { await SkjoldGlass.vis({ knapper, morkt }); } catch (e) { console.warn('Glass', e); sist = ''; return; }
        if (stoppet || v !== versjon) return;
      }
      merk(ramme.current, vist);
    };
    const neste = () => { if (!raf && !stoppet) raf = requestAnimationFrame(() => { synk(); }); };
    setPlanlegg(() => neste);

    const trykk = SkjoldGlass.addListener('trykk', ({ id }) => {
      for (const [n, sp] of Object.entries(spec.current || {})) {
        const d = (sp.deler || []).find(x => (x.id || n) === id);
        if (d) { d.f?.(); return; }
      }
    });
    const vv = window.visualViewport;
    window.addEventListener('resize', neste);
    vv?.addEventListener('resize', neste); vv?.addEventListener('scroll', neste);
    document.addEventListener('animationend', neste, true);
    document.addEventListener('transitionend', neste, true);
    document.addEventListener('visibilitychange', neste);
    // Menyer og vinduer som åpnes eller lukkes (også fra andre deler av appen)
    const mo = new MutationObserver(neste);
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class', 'data-theme'] });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'data-theme', 'data-contrast'] });
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(neste) : null;
    if (ro && ramme.current) ro.observe(ramme.current);
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    mq?.addEventListener?.('change', neste);
    neste();
    return () => {
      stoppet = true; cancelAnimationFrame(raf); setPlanlegg(null);
      trykk.then(h => h.remove()).catch(() => {});
      window.removeEventListener('resize', neste);
      vv?.removeEventListener('resize', neste); vv?.removeEventListener('scroll', neste);
      document.removeEventListener('animationend', neste, true);
      document.removeEventListener('transitionend', neste, true);
      document.removeEventListener('visibilitychange', neste);
      mo.disconnect(); ro?.disconnect(); mq?.removeEventListener?.('change', neste);
      SkjoldGlass.vis({ knapper: [], morkt: true }).catch(() => {});
      document.querySelectorAll(`[${VIST}]`).forEach(el => el.removeAttribute(VIST));
    };
  }, [aktiv]);

  // Etter hver tegning av appen: rammene kan ha flyttet seg, eller knappene kan ha byttet innhold
  useLayoutEffect(() => { planlegg?.(); });
  return aktiv;
}

// Finner web-knappene og hvor de står, i punkter i appvisningen
async function mal(root, spec) {
  if (!root || document.hidden) return { knapper: [], vist: new Set() };
  // Tekststørrelsen i appen er CSS-zoom på #root. Rammen dekker hele vinduet, så forholdet gir skalaen
  // uansett om nettleseren oppgir rammene med eller uten zoom.
  const rr = root.getBoundingClientRect();
  const s = rr.width > 0 ? window.innerWidth / rr.width : 1;
  const vv = window.visualViewport, ox = vv?.offsetLeft || 0, oy = vv?.offsetTop || 0;
  const knapper = [], vist = new Set();
  for (const el of root.querySelectorAll('[data-glass]')) {
    const id = el.dataset.glass, sp = spec[id];
    if (!sp?.deler?.length) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) continue;
    // Ligger noe over knappen (meny, vindu, ark)? Da står web-knappen under det, og glasset skjules.
    const treff = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (!treff || !el.contains(treff)) continue;
    const deler = [];
    for (const d of sp.deler) deler.push({
      id: d.id || id, symbol: d.symbol, tekst: d.tekst, etikett: d.etikett,
      dempet: !!d.dempet, fet: !!d.fet, venstre: !!d.venstre,
      bilde: d.bilde ? await tegnBilde(el.querySelector('[data-glass-bilde]')) : undefined,
    });
    const rund = x => Math.round(x * 2) / 2;
    knapper.push({ id, x: rund(r.left * s - ox), y: rund(r.top * s - oy), b: rund(r.width * s), h: rund(r.height * s),
      gruppe: sp.gruppe || 'standard', valgt: !!sp.valgt, prikk: !!sp.prikk, deler });
    vist.add(el);
  }
  return { knapper, vist };
}

// Web-knappene som har glass over seg blir usynlige (styles.css), de andre vises
function merk(root, vist) {
  document.querySelectorAll(`[${VIST}]`).forEach(el => { if (!vist.has(el)) el.removeAttribute(VIST); });
  vist.forEach(el => { if (!el.hasAttribute(VIST)) el.setAttribute(VIST, ''); });
}

// Skjold-merket i knappen (Logo: rund flate med strekene) som PNG i 3x, så glassknappen kan vise det
const bilder = new Map();
function tegnBilde(holder) {
  const flate = holder?.firstElementChild, svg = flate?.querySelector('svg');
  if (!flate || !svg) return Promise.resolve(undefined);
  const zoom = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--zoom')) || 1;
  const k = 3 * zoom, W = flate.offsetWidth, H = flate.offsetHeight;
  const sw = parseFloat(svg.getAttribute('width')) || 0, sh = parseFloat(svg.getAttribute('height')) || 0;
  const kopi = svg.cloneNode(true);
  // Fargene står som CSS-variabler; bildet trenger de ferdige fargene
  const orig = svg.querySelectorAll('rect'), nye = kopi.querySelectorAll('rect');
  orig.forEach((r, i) => nye[i]?.setAttribute('fill', getComputedStyle(r).fill));
  kopi.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  kopi.setAttribute('width', sw * k); kopi.setAttribute('height', sh * k);
  kopi.removeAttribute('style');
  const bg = getComputedStyle(flate).backgroundColor;
  const nokkel = [bg, W, H, k, kopi.outerHTML].join('|');
  if (bilder.has(nokkel)) return bilder.get(nokkel);
  if (bilder.size > 10) bilder.clear();
  const p = new Promise(ok => {
    const c = document.createElement('canvas');
    c.width = Math.round(W * k); c.height = Math.round(H * k);
    const g = c.getContext('2d');
    if (!g || !c.width) return ok(undefined);
    g.fillStyle = bg;
    g.beginPath(); g.arc(c.width / 2, c.height / 2, Math.min(c.width, c.height) / 2, 0, Math.PI * 2); g.fill();
    const img = new Image();
    img.onload = () => {
      g.drawImage(img, (c.width - sw * k) / 2, (c.height - sh * k) / 2, sw * k, sh * k);
      try { ok(c.toDataURL('image/png')); } catch { ok(undefined); }
    };
    img.onerror = () => ok(undefined);
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(kopi.outerHTML);
  });
  bilder.set(nokkel, p);
  return p;
}
