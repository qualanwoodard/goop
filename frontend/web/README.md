# Goop frontend

Standalone React + TypeScript + Vite UI prototype with plain CSS. Conversations,
facts, and attachments use local placeholders. There is no backend connection,
API contract, upload, or persistence. UI experiences and mediums do not imply
that an experiences API will exist.

## Run and check

Use Node.js 24 (included in the devcontainer). From `web/`:

```bash
npm ci
npm run dev       # Vite on :5173; no backend needed
npm test          # Preview state, conversation history, and wing physics
npm run typecheck # TypeScript without generating assets or a bundle
npm run build     # Export artwork, check types, and build dist/
npm run preview   # Serve the standalone built frontend
```

Vite refreshes source changes automatically. Wing artwork changes also need
`npm run assets` while the server is running. `dev` and `build` export artwork
when they start. `node_modules/` and `dist/` are disposable generated output.
Extra Vite options can be passed through, for example `npm run dev -- --port 5174`.

## Design studies

With Vite running, open `/conversation-studies.html` to compare layouts or
`/conversation-transitions.html` to compare follow-up transitions. The transition
study includes replay, slow motion, simulated response delays, history, and custom
prompts with scripted Markdown replies. Both studies run without the backend and
are separate from the production entry point.

## Try the local preview

1. Send any prompt to show a canned conversation reply.
2. Ask `what is an orangutan?` to add the fact viewer. Select Food or Daily life.
3. Send `just chat`, then `bring back the facts` to restore that selection.
4. Send `open a fresh fact view` to start at the first topic, or `facts only`
   to hide the conversation while preserving its local history.
5. Pause a preparing preview, then use Continue preview to resume the same turn.
6. Attach a file to preview its name; its contents are not uploaded or read.

Returning home starts over. Reloading discards the workspace. Responses are
canned, and the short simulated delay exists only to preview loading controls.

## Where to change things

Paths below are relative to `web/` unless otherwise marked. Shared colors live
in the theme; local spacing and sizing live with the component.

| Change | Edit here |
| --- | --- |
| Colors, page gradient, glass surfaces, attachment colors | `src/styles/theme.css` |
| Font family and document defaults | `src/styles/global.css` |
| Visual timing/easing | `src/styles/motion.ts` |
| Composer width, home wings, page spacing, transitions | `src/app/App.css` |
| Composer styling, controls, attachments | `src/features/chat/ChatComposer/ChatComposer.css` |
| Animated prompt suggestions | `src/features/chat/ChatComposer/placeholder.ts` |
| Typing/erasing behavior | `src/features/chat/ChatComposer/AnimatedPlaceholder.tsx` |
| Textarea sizing and focus | `src/features/chat/ChatComposer/useComposerTextarea.ts` |
| Shared workspace and medium layout | `src/features/experiences/ExperienceFrame/ExperienceFrame.css` |
| Active medium rendering and preview status | `src/features/experiences/ExperienceHost.tsx` |
| Conversation reading sheet and history | `src/features/mediums/conversation/` |
| Fact photo, topics, and detail cards | `src/features/mediums/fact-view/` |
| Local navigation, state, and preview timers | `src/features/experiences/useExperience.ts` |
| Placeholder interactions | `src/features/experiences/preview.ts` |
| Canned replies, facts, photo attribution, and simulated delay | `src/features/experiences/previewContent.ts` |
| Wing spring behavior | `src/components/Wings/wingSpring.ts` |
| Wing presentation | `src/components/Wings/Wings.css` |
| Wing shape and glass colors | `src/assets/graphics/wingArtwork.ts`, then `npm run assets` |
| Theme toggle | `src/app/theme/ThemeToggle.css` |
| Favicon | `src/assets/graphics/wing-loop.svg`, then `npm run assets` |

Visual durations are in milliseconds. CSS timing variables derive from the motion
module and inherit from the app shell. The simulated response delay lives in `previewContent.ts`. Responsive overrides are near the bottom of each
stylesheet; the fact medium uses container queries to adapt to its panel width.

## Organization and responsibilities

`src/features/experiences/` owns frontend presentation types, local preview
transitions, canned content, and the React state hook. `ExperienceHost.tsx`
composes the active viewers inside `ExperienceFrame/`. Conversation and fact
viewers live under `src/features/mediums/`; the composer lives under
`src/features/chat/`. None of these types describe a server contract.

The app keeps the composer and wings mounted across navigation. Medium instances
retain state while hidden. Submitted attachments keep metadata for display only.

Entrances advance on completion events. Reduced motion skips them, and animated
placeholder/wing loops pause while the document is hidden. Conversation presents
the current prompt and its replies together on a reading sheet. History lists
questions rather than individual messages; new turns bring the new exchange forward.
Responses render Markdown through `react-markdown` and `remark-gfm`, including
tables, task lists, links, and fenced code. Raw HTML is skipped and the renderer’s
default URL filtering stays enabled. Wide tables and code scroll within the sheet.
New turns use a prompt handoff: the visible answer fades upward, the submitted
question rises from the composer, and the reply enters gently from the left.
Response reveal waits for that handoff; the local preview timer runs independently.
History changes do not replay the handoff. Reduced motion skips both handoff
and typing animation. Timing is centralized in `src/styles/motion.ts`.

## Artwork and design references

See the [graphics guide](src/assets/graphics/README.md) for editable versus generated
assets, [example photo notes](public/examples/README.md) for attribution, and
[original conversation notes](../docs/conversation-design.md) for the initial visual
intent. Keep generated wing SVGs and `public/favicon.svg` in sync using
`npm run assets`; edit their sources rather than generated copies.
