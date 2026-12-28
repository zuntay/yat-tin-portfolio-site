# Tin Lee — portfolio

A static Astro portfolio built from the supplied sketches and project handover. Work and Bio are the main sections; eleven editable case studies sit under Work.

## Preview

```sh
pnpm install
pnpm dev
```

Open http://127.0.0.1:4321. For a production check: `pnpm check && pnpm build`, then `pnpm preview`.

## Editing

- Project text and metadata: `content/projects/*.md`
- Homepage/Bio/contact: `content/site.json`
- Category labels and colours: `content/categories.json`
- Design tokens: `src/styles/tokens.css`
- Original project images: `public/images/projects/`
- Flower timing: `src/lib/motion.ts`

Image variants regenerate before development and production builds. Original detailed boards remain available at full size. The source archive/sketches stay local and are excluded from Git.

The production site deploys through Vercel on pushes to main. The build generates responsive variants and the image manifest from the source images.
