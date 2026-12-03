import fs from 'node:fs';
import sharp from 'sharp';
const site = JSON.parse(fs.readFileSync('content/site.json','utf8'));
const source=fs.readFileSync(`public/images/brand/${site.appearance.logoFinish === 'raised' ? 'tin-lee-precision.svg' : 'tin-lee-engraved.svg'}`,'utf8');
const flat=source.replaceAll('filter="url(#raised)"','').replaceAll('filter="url(#engraved)"','').replaceAll('#ffffff','#111111').replaceAll('url(#material)','#111111');
const image=async(s,w)=>sharp(Buffer.from(s)).resize(w).png().toBuffer();
const labels=Buffer.from(`<svg width="1000" height="650"><rect width="1000" height="650" fill="white"/><g fill="#333" font-family="Helvetica,Arial" font-size="18"><text x="50" y="40">ENGRAVED SURFACE · 210px</text><text x="320" y="40">FLAT MASTER · 210px</text><text x="600" y="40">ACTUAL HEADER SIZES</text><text x="600" y="100">90px</text><text x="740" y="100">49px</text><text x="600" y="310">Shared material + inner edge shadow</text><text x="600" y="340">Recessed floor + lower-right highlight</text><text x="600" y="400">Geometry and stroke weight retained</text><text x="600" y="430">T/L axes: 24 units apart</text><text x="600" y="490">Small-size browser check pending</text></g></svg>`);
await sharp(labels).composite([{input:await image(source,210),left:50,top:80},{input:await image(flat,210),left:320,top:80},{input:await image(source,90),left:600,top:120},{input:await image(source,49),left:740,top:120}]).png().toFile('docs/branding/logo-scale-review.png');
