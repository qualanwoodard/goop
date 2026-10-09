# Goop frontend

React + TypeScript + Vite, with plain CSS. An experience is a resumable session
owned by the Go demo service. The web app renders its active mediums: conversation,
facts, or both. Scripted responses and the orangutan facts are labeled local demo
content. See the [experience design](../docs/experience-design.md) for state
ownership, composition, and the service contract.

## Run and check

Use Node.js 24 and Go 1.27 (included in the devcontainer). Start the backend first:

```bash
cd backend
go run ./cmd/goop-gateway   # http://localhost:8080
```

From `web/`, in another terminal:

```bash
npm ci
npm run dev        # http://localhost:5173; /api proxies to the Go gateway
npm test          # Wing physics and experience state/adapter tests
npm run typecheck # TypeScript without generating assets or a bundle
npm run build     # Export artwork, check types, and build dist/
```

The development server proxies `/api` to `127.0.0.1:8080`. A deployed frontend
needs the same-origin `/api` routes forwarded to its experience service. A static
`npm run preview` serves the bundle without that development proxy.

Vite refreshes source changes automatically. Wing artwork changes also need
`npm run assets` while the server is running. `dev` and `build` run that export
when they start. `node_modules/` and `dist/` are disposable generated output.

## Try the experience demo

1. Send any prompt from home to start a conversation.
2. Ask `what is an orangutan?` to add the fact viewer. Select Food or Daily life.
3. Send `just chat`, then `bring back the facts` to restore that selection.
4. Send `open a fresh fact view` for a new instance at its first topic, or
   `facts only` to remove the conversation viewer while preserving its history.
5. Go back to start and send a prompt you previously used in that experience.
   The demo backend recognizes the prompt and routes back to its retained session.
6. Close the page while a response is preparing, then reopen the site and send
   that same prompt. The backend attaches the viewer to the work already running.
7. Send an unfamiliar prompt from home to create a new experience.

The demo holds experiences in backend process memory. Closing or reloading the
page preserves them; restarting the backend clears them. File submissions retain
names and metadata only. Unsent drafts and reading positions are browser-local.
The demo is a single-user prototype; production authentication and durable storage
are future work.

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
| Active medium rendering and request status | `src/features/experiences/ExperienceHost.tsx` |
| Conversation messages and scrolling | `src/features/mediums/conversation/` |
| Fact photo, topics, and detail cards | `src/features/mediums/fact-view/` |
| API and event subscriptions | `src/features/experiences/experienceService.ts` |
| Navigation and projected service state | `src/features/experiences/useExperience.ts` |
| Snapshot revision reconciliation | `src/features/experiences/snapshots.ts` |
| Demo prompt behavior | `../backend/internal/experience/demo.go` |
| Example facts, sources, and photo attribution | `../backend/internal/experience/demo/orangutan.json` |
| Simulated response delay | `../backend/cmd/goop-gateway/server/server.go` |
| Wing spring behavior | `src/components/Wings/wingSpring.ts` |
| Wing presentation | `src/components/Wings/Wings.css` |
| Wing shape and glass colors | `src/assets/graphics/wingArtwork.ts`, then `npm run assets` |
| Theme toggle | `src/app/theme/ThemeToggle.css` |
| Favicon | `src/assets/graphics/halo.svg`, then `npm run assets` |

Visual durations are in milliseconds. CSS timing variables derive from the motion
module and inherit from the app shell. The response delay belongs to the service
rather than visual motion. Responsive overrides are near the bottom of each
stylesheet; the fact medium uses container queries to adapt to its panel width.

## Organization and responsibilities

```text
src/
├── app/                         # Page layout, entrances, theme, measured transitions
├── styles/                      # Palette, document defaults, visual motion
├── features/
│   ├── experiences/
│   │   ├── types.ts             # Serializable service snapshots and commands
│   │   ├── experienceService.ts # HTTP actions and SSE subscriptions
│   │   ├── snapshots.ts         # Reject stale or detached updates
│   │   ├── useExperience.ts     # Navigation and state projection
│   │   ├── ExperienceHost.tsx   # Render current medium instances
│   │   └── ExperienceFrame/     # Shared workspace chrome and layout
│   ├── mediums/
│   │   ├── conversation/        # Shared transcript viewer and reading position
│   │   └── fact-view/           # Controlled fact exploration
│   └── chat/ChatComposer/       # Persistent draft and attachment input
├── components/Wings/            # Decorative presence and spring physics
└── assets/                      # Editable graphics and original fonts
```

Home has no experience picker. Its submissions use `POST /api/experiences/route`;
the backend returns the experience to display. The demo router matches previous
user prompts (case and whitespace normalized, attachment metadata included),
chooses the most recently updated match, and otherwise creates a session. The
real backend can replace that policy without changing the frontend. A repeat of
an already-pending prompt attaches without duplicating its work; a different
submission to a busy matching experience is rejected with the draft preserved.

The app keeps the composer and wings mounted across navigation. Medium components
are keyed by instance ID, not request ID. Follow-ups append service-owned turns;
removing a viewer does not erase its semantic state or the transcript. Fact
selection is a service command, so another viewer or a reopened page sees it.

Browser `SubmittedMessage` inputs contain `File` objects. The service adapter
converts them to metadata before transmission. The service snapshot uses plain
JSON types and can later be maintained by an external durable experience service.

Entrances advance on completion events. Reduced motion skips them, and animated
placeholder/wing loops pause while the document is hidden. Conversation scrolls
to new output only when the reader is following the latest messages.

## Artwork and design references

See the [graphics guide](src/assets/graphics/README.md) for editable versus generated
assets, [example photo notes](public/examples/README.md) for attribution, and
[original conversation notes](../docs/conversation-design.md) for the initial visual
intent. Keep generated wing SVGs and `public/favicon.svg` in sync using
`npm run assets`; edit their sources rather than generated copies.
