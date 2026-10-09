# Goop frontend

React + TypeScript + Vite, with plain CSS. The app currently runs independently
of the backend: submitted messages and attachments stay in the browser. The
orangutan answer is a labeled local demo; other prompts show an unconnected canvas.

## Run and check

Use Node.js 24 (included in the devcontainer). From `web/`:

```bash
npm ci
npm run dev        # http://localhost:5173
npm test          # Wing physics regression tests
npm run typecheck # TypeScript without generating assets or a bundle
npm run build     # Export artwork, check types, and build dist/
npm run preview   # http://localhost:4173
```

Vite refreshes source changes automatically. Wing artwork changes also need
`npm run assets` while the server is running. `dev` and `build` run that export
when they start. `node_modules/` and `dist/` are disposable generated output.

## Where to change things

Paths below are relative to `web/`. Shared colors live in the theme; local
spacing and sizing live with the component. Visual durations are in milliseconds.

| Change | Edit here |
| --- | --- |
| Light/dark colors, text, buttons, attachment colors, page gradient | `src/styles/theme.css` — labeled token groups in each theme |
| Font family and document defaults | `src/styles/global.css` |
| Entrance, send transition, answer reveal, hover, pulse, or typing speed | `src/styles/motion.ts` — one source for CSS and JavaScript timing/easing |
| Composer width, home wing size, page spacing, conversation positioning | `src/app/App.css` |
| Composer padding, corners, blur, text size, controls, attachment chips | `src/features/chat/ChatComposer/ChatComposer.css` — common variables at the top |
| Animated prompt suggestions | `src/features/chat/ChatComposer/placeholder.ts` |
| Typing/erasing behavior | `src/features/chat/ChatComposer/AnimatedPlaceholder.tsx` |
| Textarea sizing and focus | `src/features/chat/ChatComposer/useComposerTextarea.ts` |
| Question, answer-area, loading, paused, and status appearance | `src/features/chat/ConversationCanvas/ConversationCanvas.css` |
| Canvas labels and state-specific copy | `src/features/chat/ConversationCanvas/ConversationCanvas.tsx` |
| Example facts and source link | `src/features/chat/demo/orangutan.ts` |
| Example photo, content layout, and detail cards | `src/features/chat/demo/OrangutanPreview.tsx` and its `.css` |
| Demo delay and which prompts show the example | `src/features/chat/demo/demoResponse.ts` |
| Wing pressure, damping, rebound, and flap amplitude | `src/components/Wings/wingSpring.ts` — `wingPhysics` at the top |
| Wing presentation, pivot, and descent path | `src/components/Wings/Wings.css` |
| Wing shape and glass colors | `src/assets/graphics/wingArtwork.ts`, then `npm run assets` |
| Theme toggle appearance | `src/app/theme/ThemeToggle.css` |
| Favicon | `src/assets/graphics/halo.svg`, then `npm run assets` |

For example, adjust `--send-background` in each theme to recolor Send. Change
`motion.wingEntrance` to tune the wing entrance (currently 1500ms), or
`motion.layoutTransition` to tune the home/conversation movement. CSS timing
variables are derived from this module and applied to the app shell; don't
redeclare them in component stylesheets. The simulated response delay is demo
behavior, so it lives separately from visual motion.

Responsive overrides are near the bottom of each stylesheet. Theme tokens are
shared intentionally: changing `--glass` updates every glass surface. To customize
just the composer, change its local `--composer-surface` variable instead.

## Organization and responsibilities

```text
src/
├── main.tsx                   # Global styles, initial theme, React mount
├── app/                       # Page composition and layout
│   ├── App.tsx / App.css
│   ├── useIntroSequence.ts    # Composer → wings → ready
│   ├── useLayoutTransition.ts # Measured movement between views
│   └── theme/                 # Theme preference and toggle
├── styles/                    # Shared palette, global defaults, motion settings
├── features/chat/
│   ├── types.ts               # Submitted message and response status
│   ├── useConversation.ts     # Submit, stop, retry, reset, pending demo lifecycle
│   ├── ChatComposer/          # Draft text/files, sizing, placeholder animation
│   ├── ConversationCanvas/    # Submitted question and response-state rendering
│   └── demo/                  # Temporary example selection, data, and presentation
├── components/Wings/          # Decorative wings, browser events, spring physics
└── assets/                    # Editable graphics and original fonts
```

Keep component markup, styles, and component-specific hooks together. Use the
chat feature for chat-owned behavior; reserve `app/` for page-level composition.
Shared types belong to the feature rather than being exported from a component.
Keep settings named for what they control and include their units.

`App` keeps the composer and wings mounted across view changes. Draft text and
files belong to the composer; the submitted question and pending response belong
to `useConversation`. Retrying or replacing a question resets the answer's local
selection via a request key without resetting the composer.

Entrances advance on completion events rather than duplicated delays. Reduced
motion skips them, and placeholder/wing loops pause while the document is hidden.
The layout hook measures positions before the view changes and animates the same
DOM elements into their new positions.

## Connecting the backend later

Start in `src/features/chat/useConversation.ts`. It currently owns a cleaned-up
timer and selects a demo response kind; those are the integration points to
replace with real request state and response data. Keep cancellation on Stop,
reset, replacement, retry, and unmount so an older response cannot replace the
current one. The canvas consumes explicit state and response kind, and does not
interpret prompts itself.

`SubmittedMessage` holds trimmed text and browser `File` objects. It is a UI type,
not a server payload. Define the transport, upload handling, real response types,
and errors when the backend contract is available. There is no API client or
Vite API proxy configured yet, and the Go gateway currently only exposes `/health`.

The prototype preserves one submitted question. Streaming, real responses,
attachment processing, and durable history remain future work.

## Artwork and design references

See the [graphics guide](src/assets/graphics/README.md) for editable versus generated
assets, [example photo notes](public/examples/README.md) for attribution, and
[conversation design notes](../docs/conversation-design.md) for the intended UX.
Keep generated wing SVGs and `public/favicon.svg` in sync using `npm run assets`;
edit their sources rather than the generated copies.
