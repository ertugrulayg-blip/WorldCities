// Çizimler: simgeler, açılış sahnesi, katlı kâğıt.
const I = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  help: '<path d="M8.5 9a3.5 3.5 0 1 1 5 3.2c-1 .5-1.5 1.1-1.5 2.3"/><path d="M12 18.5v.1"/>',
  gear: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>',
  pen: '<path d="M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19z"/><path d="M13.500 7l3.500 3.500"/>',
  del: '<path d="M9 5h11v14H9l-6-7z"/><path d="M12.500 9.500l4.500 5M17 9.500l-4.500 5"/>',
  bulb: '<path d="M9 17c0-2-3-3.500-3-7.500a6 6 0 0 1 12 0c0 4-3 5.500-3 7.500z"/><path d="M10 20.500h4"/>',
  play: '<path d="M8 5.500v13l11-6.500z"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 9v.1M15 15v.1M15 9v.1M9 15v.1"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  up: '<path d="M4 20v-5h5v-5h5V5h6"/>',
  list: '<path d="M8 10l4 4 4-4"/>',
};
export const icon = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;

const GRID = `<pattern id="kare" width="15" height="15" patternUnits="userSpaceOnUse"><rect width="15" height="15" fill="#fff"/><path d="M15 0V15H0" fill="none" stroke="#c9d6f3" stroke-width="1"/></pattern>`;
const H = 'font-family="Patrick Hand"';

export const pencil = (x, y, rot, s = 1) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">
  <path d="M0 0L26-10V10Z" fill="#f3cf9f"/><path d="M0 0L9-3.500V3.500Z" fill="#141a33"/>
  <path d="M26-10H158V-3H26Z" fill="#ffdf70"/><path d="M26-3H158V4H26Z" fill="#ffcb2e"/><path d="M26 4H158V10H26Z" fill="#d79a00"/>
  <path d="M158-10H174V10H158Z" fill="#c4cbe0"/><path d="M163-10V10M168-10V10" stroke="#8f99b8" stroke-width="2"/>
  <path d="M174-10H188Q194-10 194-4V4Q194 10 188 10H174Z" fill="#f28a86"/><path d="M174 4H194Q194 10 188 10H174Z" fill="#cf5d59"/></g>`;

/** Katlanıp kapatılmış kâğıt. c: kalem rengi */
export const folded = (c, label = '?') => `<path d="M8 14H168V204H8Z" fill="#0002" transform="translate(9 9)"/>
  <path d="M8 14H168V204H8Z" fill="url(#kare)"/>
  <path d="M8 14H168V122L88 150L8 122Z" fill="#0b144522"/>
  <path d="M8 8H168V112L88 140L8 112Z" fill="#eef2fe"/><path d="M8 8H168V20H8Z" fill="#fff"/>
  <path d="M8 112L88 140L168 112" fill="none" stroke="#b3bfe2" stroke-width="2"/>
  <text x="88" y="104" ${H} font-size="104" text-anchor="middle" fill="${c}">${label}</text>`;

export const foldSvg = (c, label) => `<svg class="fold" viewBox="0 0 190 220" aria-hidden="true"><defs>${GRID}</defs>${folded(c, label)}</svg>`;

export const scene = () => `<svg class="scene" viewBox="8 40 384 296" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><defs>${GRID}</defs>
  <g transform="translate(24 74) rotate(-9)">
    <path d="M9 9H179V229H9Z" fill="#0002"/><path d="M0 0H170V220H0Z" fill="url(#kare)"/><path d="M24 0V220" stroke="#f0a3a0" stroke-width="1.500"/>
    <g ${H} fill="#2340c7"><text x="36" y="56" font-size="54" letter-spacing="6">5790</text><text x="36" y="118" font-size="54" letter-spacing="6">5871</text><text x="36" y="180" font-size="54" letter-spacing="6" >56</text></g>
    <path d="M36 66q58 5 108 0" fill="none" stroke="#0b8a4b" stroke-width="4" stroke-linecap="round" stroke-dasharray="24 200"/>
    <path d="M36 128q58 5 108 0" fill="none" stroke="#0b8a4b" stroke-width="4" stroke-linecap="round" stroke-dasharray="24 200"/>
    <circle cx="80" cy="100" r="21" fill="none" stroke="#f2a100" stroke-width="3.500"/><circle cx="106" cy="100" r="19" fill="none" stroke="#f2a100" stroke-width="3.500"/><circle cx="77" cy="38" r="21" fill="none" stroke="#f2a100" stroke-width="3.500"/>
  </g>
  <g transform="translate(208 62) rotate(8)">${folded('#d62f2b')}</g>
  ${pencil(118, 236, 38, 1.05)}</svg>`;
