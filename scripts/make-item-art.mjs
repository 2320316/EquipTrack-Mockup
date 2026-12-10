import { writeFileSync } from 'node:fs'
const I = '#1f2933', B = '#1f5fe0', O = '#f47b20', G = '#c9d1dc', L = '#e8edf3', W = '#ffffff'
const wrap = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="#f4f6f9"/>${body}</svg>`
const circ = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`
const rect = (x, y, w, h, f, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}"/>`
const line = (x1, y1, x2, y2, s, w = 3) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${s}" stroke-width="${w}" stroke-linecap="round"/>`
const ticks = (x0, y, n, step, len, s) => Array.from({ length: n }, (_, i) => line(x0 + i * step, y, x0 + i * step, y + (i % 5 === 0 ? len * 1.6 : len), s, 1.5)).join('')
const pins = (x, y, n, step, vertical) => Array.from({ length: n }, (_, i) => vertical ? rect(x, y + i * step, 5, 3, O) : rect(x + i * step, y, 3, 5, O)).join('')

const art = {
  'digital-oscilloscope-100mhz': rect(28, 48, 144, 104, I, 8) + rect(40, 60, 84, 66, '#0f1720', 4) +
    `<polyline points="44,95 60,70 76,120 92,70 108,120 120,95" fill="none" stroke="#3ddc84" stroke-width="2.5"/>` +
    circ(146, 76, 10, G) + circ(146, 108, 10, G) + circ(60, 140, 5, O) + circ(84, 140, 5, O) + circ(108, 140, 5, O),
  'bench-power-supply-30v-5a': rect(24, 62, 152, 82, '#3b4654', 8) + rect(36, 74, 56, 28, '#0f1720', 3) +
    `<text x="64" y="95" font-family="monospace" font-size="18" fill="#ff5a4e" text-anchor="middle">30.0</text>` +
    circ(118, 88, 12, G) + circ(150, 88, 12, G) + circ(52, 126, 7, '#d33') + circ(80, 126, 7, I) + rect(104, 120, 52, 10, O, 2),
  'digital-multimeter': rect(66, 22, 68, 156, O, 10) + rect(76, 34, 48, 28, '#d9e8d0', 3) +
    `<text x="100" y="55" font-family="monospace" font-size="16" fill="${I}" text-anchor="middle">12.6</text>` +
    circ(100, 100, 22, I) + line(100, 100, 112, 88, W, 3) + circ(82, 148, 6, I) + circ(100, 148, 6, I) + circ(118, 148, 6, I),
  'soldering-station': rect(28, 130, 96, 36, '#3b4654', 6) + rect(40, 140, 36, 14, '#0f1720', 2) + circ(100, 148, 8, O) +
    line(120, 138, 168, 70, I, 10) + line(168, 70, 178, 54, G, 4) + line(40, 130, 40, 96, G, 3) + circ(40, 92, 5, G),
  'esp32-devkit-bundle': rect(52, 24, 96, 152, '#202a36', 6) + rect(72, 36, 56, 52, G, 3) + rect(78, 44, 44, 12, I) +
    `<text x="100" y="82" font-family="monospace" font-size="10" fill="${I}" text-anchor="middle">ESP32</text>` +
    rect(88, 150, 24, 26, '#8a94a3', 2) + pins(54, 100, 10, 7, true) + pins(141, 100, 10, 7, true) + circ(76, 120, 4, B),
  'fpga-development-board': rect(24, 40, 152, 120, '#1f7a4d', 8) + rect(62, 68, 60, 60, I, 4) + rect(68, 74, 48, 48, '#2b3644', 2) +
    pins(66, 62, 6, 9, false) + pins(66, 128, 6, 9, false) + rect(132, 60, 30, 14, G, 2) + rect(132, 100, 30, 14, G, 2) + circ(40, 56, 5, O) + circ(40, 144, 5, O) + circ(160, 144, 5, O),
  'logic-analyzer-8-channel': rect(50, 50, 100, 60, B, 8) + `<text x="100" y="86" font-family="sans-serif" font-weight="700" font-size="14" fill="${W}" text-anchor="middle">LOGIC 8</text>` +
    Array.from({ length: 8 }, (_, i) => line(58 + i * 12, 110, 58 + i * 12, 150, ['#222', '#8b4513', '#d33', O, '#e6c200', '#2a9d4a', B, '#8a4fd1'][i], 3) + circ(58 + i * 12, 154, 4, G)).join(''),
  'arduino-starter-kit': rect(30, 50, 140, 100, '#0a8f9a', 10) + rect(36, 64, 38, 34, G, 3) + rect(110, 62, 44, 16, I, 2) + circ(128, 112, 12, I) + pins(80, 54, 10, 6, false) + pins(80, 140, 10, 6, false) + circ(52, 128, 5, O),
  't-square-36': rect(24, 60, 24, 80, '#8a5a2b', 3) + rect(48, 94, 130, 12, '#d9a45e', 2) + ticks(56, 94, 20, 6, 4, I),
  'drafting-set-compass-dividers': circ(100, 34, 10, I) + line(100, 40, 66, 150, G, 8) + line(100, 40, 134, 150, G, 8) + line(66, 150, 62, 170, I, 3) + line(134, 150, 138, 170, O, 4) + line(80, 100, 120, 100, I, 3) + rect(30, 176, 140, 4, L),
  'drawing-board-a2': rect(26, 36, 148, 118, '#d9a45e', 6) + rect(38, 48, 124, 94, W, 2) + line(46, 128, 150, 70, B, 2.5) + line(46, 70, 150, 128, O, 2.5) + rect(26, 154, 148, 10, '#8a5a2b', 3),
  'engineer-s-scale-ruler': rect(20, 76, 160, 48, '#f2c94c', 4) + ticks(28, 76, 26, 6, 8, I) + ticks(28, 124, 26, 6, -8, I) + rect(24, 98, 152, 3, I),
  'digital-caliper-150mm': rect(24, 92, 152, 16, G, 2) + ticks(32, 92, 24, 6, 6, I) + rect(24, 56, 12, 52, G, 2) + rect(80, 62, 40, 46, I, 4) + rect(86, 68, 28, 14, '#d9e8d0', 2) + rect(80, 108, 10, 30, G, 2),
  'laser-distance-meter': rect(76, 26, 48, 120, B, 10) + rect(86, 38, 28, 22, '#d9e8d0', 3) + circ(100, 84, 8, I) + circ(100, 108, 8, I) + rect(92, 18, 16, 8, I, 2) + line(100, 18, 100, 6, '#ff3b30', 3) + rect(76, 146, 48, 6, '#ff3b30', 2) + circ(100, 172, 5, '#ff3b30'),
  'surveying-tripod': rect(82, 36, 36, 20, O, 3) + rect(92, 56, 16, 14, I) + line(100, 70, 56, 166, '#8a5a2b', 7) + line(100, 70, 144, 166, '#8a5a2b', 7) + line(100, 70, 100, 170, '#8a5a2b', 7) + line(56, 166, 52, 172, I, 5) + line(144, 166, 148, 172, I, 5),
  'crimping-tool-set': line(60, 160, 110, 80, I, 12) + line(140, 160, 100, 80, I, 12) + `<path d="M84 80 Q100 36 116 80 Z" fill="${G}"/>` + line(60, 160, 66, 150, O, 14) + line(140, 160, 134, 150, O, 14) + circ(100, 90, 5, I),
  'hand-tool-kit': rect(40, 120, 120, 14, G, 3) + line(46, 40, 46, 120, I, 12) + rect(40, 24, 12, 22, O, 3) + line(80, 140, 150, 46, '#8a94a3', 10) + circ(154, 40, 16, '#8a94a3') + circ(154, 40, 7, '#f4f6f9') + line(100, 140, 100, 160, B, 14),
  'heat-gun': `<path d="M50 70 h80 a14 14 0 0 1 14 14 v16 a14 14 0 0 1 -14 14 h-80 a14 14 0 0 1 -14 -14 v-16 a14 14 0 0 1 14 -14z" fill="${O}"/>` + rect(144, 78, 24, 28, I, 3) + rect(58, 112, 34, 52, I, 8) + circ(80, 92, 7, W) +
    line(176, 82, 190, 76, '#ff5a4e', 3) + line(176, 92, 192, 92, '#ff9a3c', 3) + line(176, 102, 190, 108, '#ff5a4e', 3),
  'safety-goggles': rect(26, 78, 66, 48, 'rgba(31,95,224,0.25)', 18) + rect(108, 78, 66, 48, 'rgba(31,95,224,0.25)', 18) +
    `<rect x="26" y="78" width="66" height="48" rx="18" fill="none" stroke="${I}" stroke-width="5"/><rect x="108" y="78" width="66" height="48" rx="18" fill="none" stroke="${I}" stroke-width="5"/>` +
    line(92, 98, 108, 98, I, 5) + line(26, 96, 12, 90, O, 6) + line(174, 96, 188, 90, O, 6),
  'lab-coat-m': `<path d="M70 30 L100 56 L130 30 L168 54 L158 92 L140 86 L140 170 L60 170 L60 86 L42 92 L32 54 Z" fill="${W}" stroke="${G}" stroke-width="3"/>` +
    line(100, 56, 100, 170, G, 2.5) + `<path d="M70 30 L100 80 L130 30" fill="none" stroke="${G}" stroke-width="3"/>` + rect(68, 118, 26, 22, L, 2) + circ(106, 100, 2.5, G) + circ(106, 120, 2.5, G) + circ(106, 140, 2.5, G),
}
for (const [id, body] of Object.entries(art)) writeFileSync(`public/items/${id}.svg`, wrap(body))
console.log(Object.keys(art).length, 'illustrations')
