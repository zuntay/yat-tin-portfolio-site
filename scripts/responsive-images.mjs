import fs from 'node:fs';
import path from 'node:path';
let manifest;
function getManifest() {
  if (!manifest) {
    const file = path.resolve('src/generated/images.json');
    manifest = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  }
  return manifest;
}
export function imageAttributes(src) {
  const info = getManifest()[src];
  if (!info) return { src };
  return { src: info.src, srcset: info.srcset, width: info.width, height: info.height };
}
export function responsiveImages() {
  return tree => {
    function walk(node) {
      if (node.type === 'element' && node.tagName === 'img') {
        Object.assign(node.properties, imageAttributes(node.properties.src), {
          loading: 'lazy', decoding: 'async', sizes: '(max-width: 800px) 92vw, 72vw',
        });
      }
      node.children?.forEach(walk);
    }
    walk(tree);
  };
}
