import fs from 'node:fs/promises';
import sharp from 'sharp';
// Bake the existing SVG lighting for reliable small header rendering across browsers.
for (const name of ['tin-lee-engraved','tin-lee-precision']) {
 const source=`public/images/brand/${name}.svg`,target=`public/images/brand/${name}.png`;
 const previous=await fs.stat(target).catch(()=>null),original=await fs.stat(source);
 if(!previous || previous.mtimeMs<original.mtimeMs)await sharp(source,{density:288}).resize(630,960).png().toFile(target);
}
