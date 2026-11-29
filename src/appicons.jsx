import React from 'react';
import { BARS, ICON_VARIANTS } from './brand.mjs';

// Appikonene: Skjold-merket i tre fargevarianter. Mørk (b) er standard.
// Nøklene er de samme som før, så et lagret ikonvalg peker fortsatt på et gyldig ikon.
export const APP_ICONS = Object.fromEntries(Object.entries(ICON_VARIANTS).map(([k, v]) => [k, v.label]));

export function AppIcon({ variant = 'b', size = 30 }) {
  const v = ICON_VARIANTS[variant] || ICON_VARIANTS.b;
  const s = 471 / 35.7, tx = (1024 - 471) / 2, ty = (1024 - 28 * s) / 2;
  return <svg width={size} height={size} viewBox="0 0 1024 1024" style={{ display: 'block', flex: 'none' }}>
    <rect width="1024" height="1024" rx="228" fill={v.bg} />
    <g transform={`translate(${tx} ${ty}) scale(${s})`}>{BARS.map((b, i) => <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} rx={b.rx} fill={b.mid ? v.mid : v.bar} />)}</g>
  </svg>;
}
