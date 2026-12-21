// Siber seri (NFT #106-125): Siber Savaş güncellemesine selam duran elle çizilmiş vektör mahluklar.
// Her çizim 280 birimlik kareye oturur; şirket kartlarında alt 40 birim borsa kodu şeridine kalır.
const K = 'stroke="#0d0d14" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"'
const yol = (d, dolgu, ek = K) => `<path d="${d}" fill="${dolgu}" ${ek}/>`
const cizgi = (d, renk, kalin = 5) => `<path d="${d}" fill="none" stroke="${renk}" stroke-width="${kalin}" stroke-linecap="round" stroke-linejoin="round"/>`
const kutu = (x, y, w, h, r, dolgu, ek = K) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${dolgu}" ${ek}/>`
const daire = (x, y, r, dolgu, ek = K) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${dolgu}" ${ek}/>`
const goz = (x, y, r = 12, renk = '#0d0d14') =>
  `${daire(x, y, r, '#ffffff')}${daire(x, y + 1, r * 0.5, renk, '')}${daire(x + r * 0.25, y - r * 0.25, r * 0.2, '#ffffff', '')}`
const isik = (x, y, renk) => daire(x, y, 4, renk, '')
const gulus = (x, y, w) => cizgi(`M${x - w} ${y} Q${x} ${y + w} ${x + w} ${y}`, '#0d0d14')

const tugla = (x, y, w) => kutu(x, y, w, 30, 4, '#d9603b')
const KALKAN = 'M140 36 L222 64 Q226 176 140 244 Q54 176 58 64 Z'

const CIZIM = {
  at: () => `${yol('M92 206 L96 112 Q112 62 160 50 L170 30 L184 56 Q214 84 232 122 L212 144 L172 128 Q176 170 190 206 Z', '#b9793e')}
    ${yol('M92 206 L96 112 Q112 62 160 50 L150 72 Q118 90 114 206 Z', '#7a4520')}
    ${cizgi('M122 176 L180 176 M120 146 L168 146', '#7a4520', 4)}${goz(178, 88, 10, '#ff3b3b')}${cizgi('M208 122 L218 118', '#0d0d14')}
    ${kutu(64, 204, 156, 22, 6, '#8f5527')}${daire(94, 238, 17, '#5b3216')}${daire(190, 238, 17, '#5b3216')}${daire(94, 238, 5, '#ffd166', '')}${daire(190, 238, 5, '#ffd166', '')}`,
  duvar: () => `${[[50, 62], [116, 62], [182, 62]].map(([x, y]) => tugla(x, y, 50)).join('')}${[70, 100, 130, 160, 190, 220]
    .slice(1).map((y, i) => (i % 2 ? [[44, 60], [110, 60], [176, 60]] : [[44, 42], [90, 60], [154, 60], [218, 20]]).map(([x, w]) => tugla(x, y - 6, w)).join('')).join('')}
    ${goz(108, 130, 17, '#ff3b3b')}${goz(172, 130, 17, '#ff3b3b')}${cizgi('M86 106 L122 116 M194 106 L158 116', '#0d0d14', 8)}${kutu(100, 172, 80, 22, 4, '#0d0d14', '')}${cizgi('M120 172 L120 194 M140 172 L140 194 M160 172 L160 194', '#ffffff', 4)}`,
  solucan: () => `${[[58, 214, 24], [88, 192, 26], [120, 204, 27], [150, 182, 28], [168, 146, 30]].map(([x, y, r], i) => daire(x, y, r, i % 2 ? '#6fd63f' : '#9cf06a')).join('')}
    ${daire(182, 98, 42, '#9cf06a')}${cizgi('M164 60 L152 34 M200 60 L214 36', '#0d0d14')}${daire(152, 32, 7, '#ff5d8f')}${daire(214, 34, 7, '#ff5d8f')}
    ${goz(168, 92, 13)}${goz(200, 92, 13)}${gulus(184, 114, 14)}`,
  ayna: () => `${yol(KALKAN, '#ffd54a')}${yol('M140 60 L202 80 Q204 164 140 216 Q76 164 78 80 Z', '#c9f3ff')}
    ${yol('M96 86 L134 74 L88 150 Q80 120 80 92 Z', '#ffffff', 'opacity="0.8"')}${yol('M160 70 L176 75 L104 184 L94 170 Z', '#ffffff', 'opacity="0.55"')}
    ${goz(118, 122, 14, '#b8860b')}${goz(162, 122, 14, '#b8860b')}${gulus(140, 154, 18)}${daire(140, 46, 9, '#ff4fd8')}`,
  kasa: () => `${kutu(70, 222, 32, 22, 4, '#33415c')}${kutu(178, 222, 32, 22, 4, '#33415c')}${kutu(46, 62, 188, 164, 16, '#5c7299')}${kutu(64, 80, 152, 128, 10, '#8ea6cf')}
    ${goz(106, 116, 15, '#8b3dff')}${goz(174, 116, 15, '#8b3dff')}${yol('M118 152 Q118 128 140 128 Q162 128 162 152', 'none', 'stroke="#ffd54a" stroke-width="9"')}${kutu(108, 150, 64, 46, 8, '#ffd54a')}${daire(140, 168, 7, '#0d0d14', '')}${cizgi('M140 170 L140 182', '#0d0d14')}`,
  sahin: () => `${yol('M140 118 Q86 40 22 52 Q40 78 34 96 Q52 102 54 124 Q74 128 80 148 Q100 152 118 168 Z', '#a9743f')}${yol('M140 118 Q194 40 258 52 Q240 78 246 96 Q228 102 226 124 Q206 128 200 148 Q180 152 162 168 Z', '#a9743f')}
    ${yol('M112 110 Q140 84 168 110 L166 190 L188 232 L140 220 L92 232 L114 190 Z', '#6b4423')}${daire(140, 88, 32, '#f4f4f2')}${goz(127, 82, 9, '#e0342f')}${goz(153, 82, 9, '#e0342f')}${yol('M130 96 L150 96 L140 118 Z', '#ffb800')}`,
  hayalet: () => `${yol('M66 236 L66 126 Q66 40 140 40 Q214 40 214 126 L214 236 L190 214 L165 238 L140 214 L115 238 L90 214 Z', '#eafcff')}
    ${yol('M100 104 Q116 90 128 112 Q116 134 100 122 Z', '#4b1fa8')}${yol('M180 104 Q164 90 152 112 Q164 134 180 122 Z', '#4b1fa8')}${daire(140, 152, 13, '#4b1fa8')}
    ${['01', '10', '11'].map((s, i) => `<text x="${96 + i * 44}" y="${188 + (i % 2) * 10}" font-family="DejaVu Sans" font-size="22" font-weight="bold" fill="#3dc9e8" text-anchor="middle">${s}</text>`).join('')}`,
  soytari: () => `${yol('M80 116 Q40 100 34 52 Q80 40 112 84 Q124 34 140 26 Q156 34 168 84 Q200 40 246 52 Q240 100 200 116 Z', '#a646ff')}${yol('M112 84 Q124 34 140 26 Q156 34 168 84 L160 116 L120 116 Z', '#ffd166')}
    ${daire(34, 54, 11, '#ffd166')}${daire(246, 54, 11, '#ffd166')}${daire(140, 26, 11, '#ff5d8f')}${daire(140, 168, 66, '#ffe9d6')}${goz(114, 154, 13)}${goz(166, 154, 13)}${daire(140, 176, 14, '#ff3b3b')}${gulus(140, 196, 28)}`,
  madenci: () => `${cizgi('M206 236 L166 76', '#7a4520', 12)}${yol('M108 82 Q164 34 232 66 Q176 66 116 102 Z', '#c9d1d9')}${daire(118, 172, 62, '#ffc48a')}${yol('M54 156 Q58 92 118 92 Q178 92 182 156 Z', '#ffd54a')}${daire(118, 122, 17, '#fff6c9')}
    ${goz(96, 176, 13)}${goz(140, 176, 13)}${gulus(118, 200, 16)}${daire(218, 220, 25, '#ff9f1c')}<text x="218" y="231" font-family="DejaVu Sans" font-size="30" font-weight="bold" fill="#0d0d14" text-anchor="middle">S</text>`,
  dedektif: () => `${yol('M66 256 Q70 204 130 200 Q190 204 194 256 Z', '#7d5a3a')}${daire(130, 146, 60, '#ffd9b8')}${yol('M82 104 Q86 44 130 52 Q174 44 178 104 Z', '#8f6a45')}${yol('M48 116 Q130 82 212 116 Q130 126 48 116 Z', '#6b4a2c')}${cizgi('M84 98 Q130 86 176 98', '#ff5d3b', 9)}
    ${goz(108, 146, 13)}${daire(172, 156, 36, '#bff0ff', 'fill-opacity="0.85" stroke="#ffd54a" stroke-width="9"')}${goz(172, 154, 21, '#1f6fb5')}${cizgi('M198 184 L236 228', '#0d0d14', 16)}${cizgi('M200 186 L234 226', '#ffd54a', 7)}${cizgi('M112 184 L138 186', '#0d0d14')}`,
  asi: () => `<g transform="rotate(38 140 140)">${cizgi('M140 218 L140 272', '#c9d1d9', 7)}${kutu(106, 78, 68, 126, 12, '#eafcff')}${kutu(109, 130, 62, 71, 9, '#37e2a0', '')}${kutu(124, 202, 32, 18, 4, '#8ea6cf')}${kutu(130, 34, 20, 46, 3, '#8ea6cf')}${kutu(104, 18, 72, 18, 7, '#5bc0ff')}
    ${goz(124, 122, 11)}${goz(156, 122, 11)}${gulus(140, 148, 12)}${cizgi('M158 176 L170 176 M158 190 L170 190', '#0d0d14', 3)}</g>`,
  muhafiz: () => `${yol(KALKAN, '#1f9d63')}${yol('M140 58 L204 80 Q206 166 140 218 Q74 166 76 80 Z', '#4be39b')}${yol('M84 96 L196 96 L190 130 Q168 142 140 128 Q112 142 90 130 Z', '#0d0d14')}
    ${cizgi('M102 110 L126 116 M178 110 L154 116', '#ffe14a', 9)}${yol('M130 146 H150 V162 H166 V182 H150 V198 H130 V182 H114 V162 H130 Z', '#ffffff')}`,
  tapu: () => `${kutu(72, 82, 136, 144, 6, '#f7e3b0')}${kutu(58, 212, 164, 28, 14, '#d9b56a')}${yol('M52 90 Q74 30 140 34 Q206 30 228 90 Q140 62 52 90 Z', '#1c1c28')}${daire(140, 56, 11, '#ffffff')}${cizgi('M122 46 L158 68 M158 46 L122 68', '#ffffff', 5)}
    ${goz(168, 116, 14)}${daire(112, 116, 16, '#0d0d14')}${cizgi('M72 98 L208 102', '#0d0d14', 4)}${gulus(140, 142, 16)}${cizgi('M92 176 L160 176 M92 194 L146 194', '#a9803c', 5)}${daire(184, 190, 15, '#e0342f')}`,
  banka: () => `${yol('M36 98 L140 36 L244 98 Z', '#ffe08a')}<text x="140" y="90" font-family="DejaVu Sans" font-size="34" font-weight="bold" fill="#7a2d00" text-anchor="middle">$</text>${kutu(50, 98, 180, 126, 4, '#fff3cf')}${[58, 198].map((x) => kutu(x, 100, 24, 122, 4, '#ffd166')).join('')}
    ${goz(116, 126, 13, '#e0342f')}${goz(164, 126, 13, '#e0342f')}${yol('M92 154 H188 V214 H92 Z', '#5c0f1d')}${yol('M92 154 L104 176 L116 154 L128 176 L140 154 L152 176 L164 154 L176 176 L188 154 Z M92 214 L104 194 L116 214 L128 194 L140 214 L152 194 L164 214 L176 194 L188 214 Z', '#ffffff', 'stroke="#0d0d14" stroke-width="3"')}${kutu(38, 222, 204, 22, 4, '#d9a441')}`,
  ejder: () => `${yol('M88 90 L54 24 L120 66 Z', '#ffe14a')}${yol('M192 90 L226 24 L160 66 Z', '#ffe14a')}${yol('M140 54 Q212 58 210 124 L184 160 L180 214 Q140 246 100 214 L96 160 L70 124 Q68 58 140 54 Z', '#7a3cff')}${yol('M96 160 Q140 138 184 160 L180 214 Q140 246 100 214 Z', '#3df2ff')}
    ${yol('M88 106 L126 122 L96 134 Z', '#ffe14a')}${yol('M192 106 L154 122 L184 134 Z', '#ffe14a')}${daire(122, 178, 6, '#0d0d14', '')}${daire(158, 178, 6, '#0d0d14', '')}${cizgi('M112 208 L124 198 L132 210 L140 198 L148 210 L156 198 L168 208', '#0d0d14')}
    <text x="140" y="96" font-family="DejaVu Sans" font-size="34" font-weight="bold" fill="#ffffff" text-anchor="middle">0</text>`,
  usta: () => `${kutu(56, 184, 168, 52, 6, '#d9603b')}${cizgi('M56 210 H224 M112 184 V210 M168 184 V210 M84 210 V236 M140 210 V236 M196 210 V236', '#0d0d14', 4)}${daire(140, 128, 56, '#ffd9b8')}${yol('M78 112 Q82 46 140 46 Q198 46 202 112 Z', '#ff8a1f')}${kutu(66, 104, 148, 16, 8, '#ffb25a')}
    ${goz(118, 140, 12)}${goz(162, 140, 12)}${cizgi('M116 164 Q128 156 140 164 Q152 156 164 164', '#6b3a1c', 9)}${cizgi('M226 182 L236 150', '#7a4520', 10)}${yol('M212 96 L262 104 L234 156 Z', '#c9d1d9')}`,
  kavanoz: () => `${kutu(82, 34, 116, 30, 8, '#ff6b81')}${kutu(66, 64, 148, 182, 30, '#d6f6ff', `fill-opacity="0.75" ${K}`)}${cizgi('M100 150 L78 138 M100 172 L76 176 M180 150 L202 138 M180 172 L204 176 M126 112 L116 90 M154 112 L164 90', '#0d0d14')}${yol('M140 108 Q184 112 182 164 Q178 212 140 212 Q102 212 98 164 Q96 112 140 108 Z', '#ff9f43')}
    ${goz(124, 142, 13)}${goz(156, 142, 13)}${cizgi('M126 176 Q140 164 154 176', '#0d0d14')}${cizgi('M84 98 L84 190', '#ffffff', 7)}`,
  tunel: () => `${yol('M30 236 V140 Q30 36 140 36 Q250 36 250 140 V236 Z', '#6d7f9e')}${yol('M66 236 V146 Q66 72 140 72 Q214 72 214 146 V236 Z', '#160a33')}${cizgi('M92 236 V150 Q92 100 140 100 Q188 100 188 150 V236', '#8b3dff', 6)}${cizgi('M116 236 V160 Q116 128 140 128 Q164 128 164 160 V236', '#39ff88', 5)}
    ${goz(118, 164, 14, '#39a85f')}${goz(162, 164, 14, '#39a85f')}${cizgi('M50 104 L74 118 M88 54 L100 78 M192 54 L180 78 M230 104 L206 118', '#0d0d14', 4)}${gulus(140, 192, 14)}`,
  sunucu: () => `<ellipse cx="140" cy="34" rx="66" ry="13" fill="none" stroke="#fff6c9" stroke-width="9"/>${yol('M66 112 Q18 84 12 146 Q36 144 38 170 Q54 160 66 176 Z', '#ffffff')}${yol('M214 112 Q262 84 268 146 Q244 144 242 170 Q226 160 214 176 Z', '#ffffff')}${kutu(66, 58, 148, 192, 14, '#26324d')}
    ${kutu(80, 72, 120, 84, 8, '#0d1526')}${goz(114, 106, 15, '#ffb800')}${goz(166, 106, 15, '#ffb800')}${cizgi('M124 136 Q140 148 156 136', '#ffd95a')}${[168, 196, 224].map((y, i) => `${kutu(80, y - 2, 120, 20, 5, '#46587f')}${isik(94, y + 8, '#39ff88')}${isik(108, y + 8, i % 2 ? '#ff5d5d' : '#39ff88')}${cizgi(`M134 ${y + 8} H188`, '#0d1526', 4)}`).join('')}`,
  kralice: () => `${yol('M84 76 L76 26 L110 52 L140 18 L170 52 L204 26 L196 76 Z', '#ffd54a')}${daire(140, 54, 8, '#ff4fd8')}${kutu(62, 76, 156, 116, 24, '#c7cfe0')}${kutu(80, 94, 120, 62, 16, '#141a2b')}${daire(112, 124, 15, '#ff4fd8', '')}${daire(168, 124, 15, '#ff4fd8', '')}${isik(117, 119, '#ffffff')}${isik(173, 119, '#ffffff')}
    ${cizgi('M114 174 H166 M127 168 V180 M140 168 V180 M153 168 V180', '#0d0d14', 4)}${kutu(44, 112, 20, 42, 6, '#8893ab')}${kutu(216, 112, 20, 42, 6, '#8893ab')}${yol('M92 194 H188 L212 246 H68 Z', '#ff5d8f')}${cizgi('M140 200 V240 M110 204 L98 240 M170 204 L182 240', '#0d0d14', 3)}`,
}

export const siberCizimi = (nft) => `<g shape-rendering="geometricPrecision">${CIZIM[nft.siber]()}</g>`
