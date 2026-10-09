# Graphics

| File | Use | Where to edit |
| --- | --- | --- |
| `wing-surface.svg` | Untransformed glass artwork used by both animated wings | `wingArtwork.ts`, then `npm run assets` |
| `wing-left.svg` | A transparent standalone left wing with the page's glass finish | `wingArtwork.ts`, then `npm run assets` |
| `wing-right.svg` | The mirrored right wing | `wingArtwork.ts`, then `npm run assets` |
| `wings.svg` | Both wings in their initial resting pose | `wingArtwork.ts`, then `npm run assets` |
| `halo.svg` | Glass halo with a reflective rim, the current favicon | Edit this SVG directly, then `npm run assets` |
| `background.svg` | Standalone textured pastel background | Edit this SVG directly |
| `grain.svg` | Seamless fine-grain tile behind the glass | Edit this SVG directly |
| `wingArtwork.ts` | Shared wing path, glass material, edge colors, and resting transform | Edit this file directly |

The wing SVGs are generated, static assets you can open in a browser, import into
a design tool, or reuse elsewhere. Their view boxes include room for the soft shadow.
The live `Wings` component uses `wing-surface.svg` as a cached image, mirrors it for
the right wing, and applies CSS transforms for interactive motion. This keeps the
glass filters out of the per-frame painting work. Run `npm run assets` after changing
the shared artwork to update both the live image and standalone exports.

The glass finish combines a translucent fill, light calculated from the curved
silhouette, and a fine reflective edge. It simulates glass shading; it does not
distort the background behind the wings. Lighting stays fixed within each wing
as the existing spring animation moves it.
The chatbox uses a flat translucent panel with backdrop blur, a compact horizontal
layout, a quiet attachment icon, and a solid Send button.

`background.svg` is a reusable rendition of the light backdrop. The live page
keeps its responsive CSS gradients in `src/styles/theme.css`; changes to either
background version should also be reflected in the other.
The grain and diagonal light band sit behind the interface and show softly through
the chatbox's translucent surface. The grain is static.

`halo.svg` is the editable icon source. The export script copies it to
`public/favicon.svg` so the browser can fetch it from a stable URL. Edit the source,
rather than the copy in `public/`.

To render an SVG as an image in a component, import it and pass its URL to an `img`:

```tsx
// From a file inside src/app/:
import haloUrl from "../assets/graphics/halo.svg";

<img src={haloUrl} alt="Goop halo" width={64} height={64} />
```

The textbox is a styled, interactive HTML control, so its appearance stays in
`src/features/chat/ChatComposer/ChatComposer.css` rather than being exported as an image. Font files remain fonts;
they are under `src/assets/fonts/Camera/`, including the original accompanying note.
