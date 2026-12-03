import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
const root = path.resolve('public/images/projects');
const manifest = {};
for (const project of await fs.readdir(root, { withFileTypes: true })) {
  if (!project.isDirectory()) continue;
  for (const file of await fs.readdir(path.join(root, project.name))) {
    if (!/\.(png|jpe?g|webp)$/i.test(file)) continue;
    const source = path.join(root, project.name, file);
    const meta = await sharp(source).metadata();
    const stem = path.parse(file).name;
    const outDir = path.resolve('public/images/optimized', project.name);
    await fs.mkdir(outDir, { recursive: true });
    const variants = [];
    const widths = [...new Set([Math.min(800, meta.width), Math.min(1600, meta.width)])];
    for (const width of widths) {
      const filename = `${stem}-${width}.webp`;
      const output = path.join(outDir, filename);
      const srcTime = (await fs.stat(source)).mtimeMs;
      const outTime = await fs.stat(output).then(s => s.mtimeMs).catch(() => 0);
      if (srcTime > outTime) await sharp(source).resize({ width, withoutEnlargement: true }).webp({ quality: 86 }).toFile(output);
      variants.push({ src: `/images/optimized/${project.name}/${filename}`, width });
    }
    manifest[`/images/projects/${project.name}/${file}`] = {
      src: variants.at(-1).src,
      srcset: variants.map(v => `${v.src} ${v.width}w`).join(', '),
      width: meta.width, height: meta.height,
    };
  }
}
await fs.mkdir('src/generated', { recursive: true });
await fs.writeFile('src/generated/images.json', JSON.stringify(manifest, null, 2) + '\n');
console.log(`Prepared ${Object.keys(manifest).length} images with responsive WebP variants.`);
