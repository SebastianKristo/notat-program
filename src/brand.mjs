// Skjold-merket: fem avrundede loddrette streker (Skjold Lab-familien).
// Brukes både av React-komponentene og av scripts/icons.mjs, som lager app-ikonene.
export const MARK_W = 35.7, MARK_H = 28;
const HEIGHTS = [14.7, 22, 28, 22, 14.7], BAR_W = 4.5, GAP = 3.3, RADIUS = 2.3;
export const BARS = HEIGHTS.map((h, i) => ({ x: i * (BAR_W + GAP), y: (MARK_H - h) / 2, w: BAR_W, h, rx: RADIUS, mid: i === 2 }));

export const COLORS = { ink: '#0b0b0c', paper: '#f2f2ee', gold: '#f0c46a', goldDark: '#d9a441' };

// Fargevarianter for appikonet. Nøklene (a, b, c) og de interne navnene (Ark, Krystall, Marg)
// beholdes slik at ikonvalget til eksisterende installasjoner fortsatt virker etter oppdatering.
export const ICON_VARIANTS = {
  b: { label: 'Mørk', bg: COLORS.ink, bar: COLORS.paper, mid: COLORS.goldDark },
  a: { label: 'Lys', bg: COLORS.paper, bar: COLORS.ink, mid: COLORS.goldDark },
  c: { label: 'Gull', bg: COLORS.ink, bar: COLORS.goldDark, mid: COLORS.gold }
};

const bars = (bar, mid) => BARS.map(b => `<rect x="${+b.x.toFixed(2)}" y="${+b.y.toFixed(2)}" width="${b.w}" height="${b.h}" rx="${b.rx}" fill="${b.mid ? mid : bar}"/>`).join('');

// Bare merket, uten bakgrunn
export const markSvg = (bar = COLORS.paper, mid = COLORS.goldDark) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${MARK_W} ${MARK_H}" width="${MARK_W * 4}" height="${MARK_H * 4}">${bars(bar, mid)}</svg>`;

// Appikon 1024×1024. rounded: avrundede hjørner (Mac/favicon); ellers fylt firkant (iOS/Android maskerer selv).
// scale styrer hvor stort merket er (andel av bredden).
export function iconSvg(variant = 'b', { rounded = true, scale = 0.46, size = 1024 } = {}) {
  const v = ICON_VARIANTS[variant] || ICON_VARIANTS.b;
  const s = (size * scale) / MARK_W, tx = (size - MARK_W * s) / 2, ty = (size - MARK_H * s) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">` +
    `<rect width="${size}" height="${size}" rx="${rounded ? size * 0.2227 : 0}" fill="${v.bg}"/>` +
    `<g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${s.toFixed(4)})">${bars(v.bar, v.mid)}</g></svg>`;
}
