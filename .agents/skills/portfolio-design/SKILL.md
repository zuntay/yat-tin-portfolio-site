---
name: portfolio-design
description: Use for Tin Lee portfolio case studies, project cards, artwork, responsive layout and interactive demonstrations. For release-only work use portfolio-release.
---

# Design and storytelling

## Start with the evidence

**Do** identify the project's core value, the approved reference and what must stay unchanged. Compare the current page with the original at the same scale. Check content/projects, public assets, earlier Git versions and available owner-provided Wix media, CAD, boards or Figma frames. Ask for a missing critical reference if the mechanism cannot be verified.

**Don't** treat an earlier generated render as proof of design. Never invent parts, dimensions, user research, production status, awards or individual credit. Keep team attribution accurate. Treat screenshot annotations as instructions about the marked area only.

## Tell the story visually

Lead with the person and the problem. Show the first step, the choice and its consequence using the actual work. Prefer original artwork, a short screen recording or a sequence of details over paragraphs describing the interaction. Keep important changes visible on phones and make full screens accessible. Never present an intended benefit as a measured outcome.

## Build the page

- **Do** edit content/projects/*.md against src/content.config.ts. Follow src/pages/projects/[id].astro, src/components/ConceptStory.astro and existing project components. Use src/styles/tokens.css and global.css. Keep the shared title, subtitle, categories, facts, gutters and navigation. Keep each project's own palette.
- **Do** use SMEG as the hero reference. The image alone spans 100vw behind the header at the shared 85svh height. The title below starts slightly soft and sharpens on scroll. Preserve portrait sources and the hidden picture source rule for narrow Safari. Keep entire illustration boards visible. Check focal points at both extremes.
- **Don't** add hero labels, custom page heights or a second introduction. Choose a strong legible card crop separately. Keep section 01 short enough to reach the main demonstration quickly. Put the strongest evidence early. Use concise first-person copy about decisions and outcomes. Omit redundant captions and generation labels.
- **Do** give each view a purpose. Show annotated drawings large with a full-resolution option. Use transparent cutouts for isolated studies where appropriate. Preserve realistic materials, contact shadows, scale, perspective and camera angle. Check hands and distant objects as well as the product.
- **Don't** repeat the same shot, paste a white rectangle onto a dark page, cover critical details with text or use unrelated branding as a transition.

## Project cards

**Do** use Touch of Time as the reference for the shared glass panel in `src/styles/home.css`. Keep its translucent gradients, 6px backdrop blur and 1.1 saturation. Check contrast over the actual scene and keep the main subject visible above the text.

**Do** fill the entire card with one continuous scene. Use the original `cover` alone when it fills the card. For shorter images, use imagegen to extend the surroundings downward. Store the portrait WebP under `public/media/card-scenes/` and set `cardScene` beside `cover` in the project Markdown. Keep the original subject above the extension. Match perspective, texture, light and shadows. Blend only the join and scale both layers together on hover and keyboard focus.

**Don't** fill the lower half with solid colour, stretched strips or a blurred copy. Avoid per-project panel opacity overrides, duplicate subjects, floating app screens and changes to the original design.

**Check** the built gallery at 1500, 930, 390 and 320 pixels in Chromium and WebKit. Inspect the join, lower corners, text legibility and subject crop at rest, on hover and with keyboard focus. Confirm the extended image loads and reaches the bottom of the tallest card.

On competition cards, pair the logo with readable text giving the competition, year, result and any verified finalist and entry counts.

Keep homepage filters broad. Group UX research under UX Design. Retain precise professional terms such as UX research, usability testing and interface design within relevant project pages when supported by the work. Name the method and connect it to a decision. Distinguish planned studies from completed work.

## Homepage interaction

**Do** use `src/pages/index.astro`, `src/scripts/home-scroll.ts` and `src/styles/home.css` together. Keep the six keywords flying into the introduction over 2.4 seconds, staggered by 65 milliseconds. Each starts in its category colour. Hold that colour for the first 900 milliseconds of its own flight, then fade to the normal near-black ink over 1.65 seconds.

**Do** preserve the desktop pointer pull, glow, enlargement and soft blur on nearby letters. Cache the text geometry, reuse pointer calculations and pause the hidden gallery cards until the transition begins.

**Do** keep the bottom thumbnails drifting horizontally in the original 65-second loop. Keep the rounded edges and soft blur. Make the entire row one accessible “View all projects” button. A click, tap or keyboard activation uses the same gallery transition as a fresh downward scroll. Keyword links open their matching category.

**Don't** queue scrolling during the entrance. Discard the rest of a swipe, held scroll key or trackpad gesture that started during it. Treat wheel events less than 150 milliseconds apart as part of that gesture. Explicit clicks can queue a visit. Avoid curved card paths, clipped edges and horizontal page overflow.

**Check** the built homepage in Chromium and WebKit. Scroll during the entrance and confirm the introduction stays on screen. Scroll again after landing, then reload and try the bottom row and a keyword. Verify colour timing, pointer response, keyboard activation and the absence of a horizontal scrollbar on desktop and phone.

## Artwork and motion

Use the imagegen skill for requested image edits or missing renders. Keep the original and review the candidate side by side at full size. For local fixes inspect the untouched areas too. Reject a changed silhouette, joint, reflection geometry or interface. Use the PDF skill to inspect supplied boards and the Figma skill for linked frames when available. Use Three.js with approved geometry for real 3D contact. Avoid simulating mechanical movement by distorting a still.

**Do** make comparisons demonstrate themselves on entering view. Reuse src/scripts/study-playback.ts for tabs with a visible counter, progress and pause control. It starts at 25% visibility. SeatTrials uses four seconds per view and LINEFORM sphere studies use 2.4 seconds. ClockThinking and pen-table use a 45% trigger and four-second steps. Keep manual selection, keyboard access, touch and reduced-motion alternatives. Pause offscreen and on hidden tabs, resume from the same position and honour manual pause.

**Don't** require a click to discover the second state, trap scrolling or force autoplay when reduced motion is requested. Check the first change, return scroll, tab switch and manual pause in a browser.

Consult [project details](references/projects.md) for the project being edited. Follow portfolio-release for final checks.
