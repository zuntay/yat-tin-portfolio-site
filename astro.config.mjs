import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import site from './content/site.json' with { type: 'json' };
import { responsiveImages } from './scripts/responsive-images.mjs';

export default defineConfig({
  site: site.siteUrl || undefined,
  output: 'static',
  trailingSlash: 'always',
  markdown: { processor: unified({ rehypePlugins: [responsiveImages] }) },
  devToolbar: { enabled: false },
});
