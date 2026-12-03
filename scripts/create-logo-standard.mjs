import fs from 'node:fs';
import sharp from 'sharp';
const site = JSON.parse(fs.readFileSync('content/site.json','utf8'));
const source = fs.readFileSync(`public/images/brand/${site.appearance.logoFinish === 'raised' ? 'tin-lee-precision.svg' : 'tin-lee-engraved.svg'}`,'utf8');
const geometry = source.slice(source.indexOf('  <g'), source.lastIndexOf('</svg>'))
  .replaceAll('filter="url(#raised)"','').replaceAll('filter="url(#engraved)"','').replaceAll('#ffffff','#202624').replaceAll('url(#material)','#202624');
const grid = Array.from({length:36},(_,i)=>`<path d="M${i*10} 0V320 M0 ${i*10}H210"/>`).join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="1000" viewBox="0 0 1400 1000">
<rect width="1400" height="1000" fill="#fafbf8"/>
<g font-family="Helvetica,Arial,sans-serif" fill="#202624">
<text x="70" y="66" font-size="30" font-weight="600">TIN LEE — LOGO CONSTRUCTION</text>
<text x="70" y="100" font-size="16" fill="#64706a">Custom geometry · white relief on white · 17 November 2026</text>
<g transform="translate(100 150) scale(2.2)">
<defs><clipPath id="gridClip"><rect width="210" height="320"/></clipPath></defs><g clip-path="url(#gridClip)" fill="none" stroke="#dfe7e1" stroke-width=".35">${grid}</g>
<rect x="29" y="22" width="154" height="278" fill="none" stroke="#66a398" stroke-width=".7"/>
<g fill="none" stroke="#c5816c" stroke-width=".65" stroke-dasharray="2 2"><path d="M118 105V310 M164 105V310 M20 200H190 M20 258H190 M20 297H190"/></g>
${geometry}
<g font-size="5.2" fill="#a05e49"><text x="112" y="317">A</text><text x="158" y="317">B</text><text x="185" y="202">200</text><text x="185" y="260">258</text><text x="185" y="299">297</text></g>
</g>
<g transform="translate(710 185)" font-size="20">
<text y="0" font-size="24" font-weight="600">Construction rules</text>
<text y="52">Stroke: 6 units, uniform weight</text>
<text y="94">Square ends · sharp T/L joins</text>
<text y="136">T bar: 118 units · stem: 175 units</text>
<text y="178">L stem: 152u · T/L axis spacing: 24u</text>
<text y="220">Column A: i / first e, x = 118</text>
<text y="262">Column B: n / second e, x = 164</text>
<text y="304">e centre spacing: 46 units</text>
<text y="346">e visible gap: 8 units</text>
<text y="388">Upper baseline: 200 · lower: 297</text>
<text y="430">Lowercase height: 39 units</text>
<text y="472">Clear space: at least 2 strokes (12u)</text>
<text y="535" font-size="24" font-weight="600">Surface and reproduction</text>
<text y="577">Shared cool-white material · matte texture</text>
<text y="619">Inner shadow + recessed surface highlight</text>
<text y="661" font-size="16" fill="#64706a">Dark geometry shown only to make the grid readable.</text>
</g>
<text x="70" y="925" font-size="17">Sketch-derived custom paths. Rajdhani researched as a squared sans reference; no font embedded.</text>
<text x="70" y="956" font-size="15" fill="#64706a">Construction grid is the source of alignment. Surface appearance is an artistic SPI D3 approximation.</text>
</g></svg>`;
fs.writeFileSync('docs/branding/logo-standard.svg',svg);
await sharp(Buffer.from(svg)).png().toFile('docs/branding/logo-standard.png');
await sharp(Buffer.from(source)).resize(315,480).flatten({background:'#e6e9ef'}).png().toFile('docs/branding/logo-white-preview.png');
