# Graphics

| File | Use | Where to edit |
| --- | --- | --- |
| `wing-left.svg` | A transparent standalone left wing with the page's glow | `wingArtwork.ts`, then `npm run assets` |
| `wing-right.svg` | The mirrored right wing | `wingArtwork.ts`, then `npm run assets` |
| `wings.svg` | Both wings in their initial resting pose | `wingArtwork.ts`, then `npm run assets` |
| `halo.svg` | Transparent metallic halo, the current favicon | Edit this SVG directly, then `npm run assets` |
| `background.svg` | Standalone pastel background | Edit this SVG directly |
| `wingArtwork.ts` | Shared wing path, colors, glow, and resting transform | Edit this file directly |

The wing SVGs are generated, static assets you can open in a browser, import into
a design tool, or reuse elsewhere. Their view boxes include room for the soft glow.
The live `Wings` component uses the same artwork definitions and supplies its own
unique SVG IDs and interactive transforms.

`background.svg` is a reusable rendition of the current backdrop. The live page
keeps its responsive CSS gradients in `src/app/App.css`; changes to either
background version should also be reflected in the other.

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
`ChatBox.css` rather than being exported as an image. Font files remain fonts;
they are under `src/assets/fonts/Camera/`, including the original accompanying note.
