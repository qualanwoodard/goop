# Experiences and mediums

An **experience** is an ongoing session that the user enters after prompting from
home, with the backend choosing an existing session or creating a new one. It has a stable identity and accumulated
context. Its mediums can appear, disappear, or change as the task develops.

A **medium** is an interactive viewer within the experience. The initial types
are `conversation` and `fact-view`. Experiences have no fixed kind or preset:
the same experience can show conversation alone, facts alone, or both.

## Ownership and state

```text
Experience service
  Experience snapshot: identity, history, medium instances, composition, request
  Response runner: updates the experience independently of browser connections
    ↓ snapshots                         ↑ user commands
Web app
  Home: submit a prompt; enter the experience selected by the backend
  Experience renderer: display the active medium instances
    Conversation medium: shared messages and replies
    Fact medium: image, explanation, selected topic, source
  Shared composer: draft text and browser attachments
```

The service is the authority for semantic state. The browser loads a snapshot,
subscribes to updates, and sends actions. Navigating home, closing a page, or
losing a subscription never stops the agent's work. Stop is an explicit command.
On a later visit, a home submission goes through the backend router. Its selected
experience carries the latest state, including work completed while no browser
was connected. The web app does not expose an experience chooser.

The demo uses the existing Go gateway and an in-memory store. This proves page
closure and reopening while that process runs. **Restarting the backend clears
the demo experiences.** Production durable storage, job recovery, authentication,
and real agent execution remain future integration work.

The serializable snapshot contains:

| State | Purpose |
| --- | --- |
| Experience ID, title, created/updated timestamps | Stable session identity and activity metadata |
| Revision | Reject stale or duplicate snapshots |
| Messages with IDs, roles, reply status, attachment metadata | Context that survives conversation viewer removal |
| Medium instances indexed by ID | Retained content and state, independent of visibility |
| Ordered active medium IDs | Current composition of the workspace |
| Current request ID, turn references, status | Separate execution identity from session and medium identity |

Conversation instances display the shared transcript. Fact instances carry their
content and selected topic. Backend snapshots do not contain browser `File`
objects, DOM nodes, focus, pixel scroll positions, or unsent drafts. The demo saves
submitted attachment names, sizes, and media types; it does not upload their bytes.

The client keeps its draft composer mounted during navigation. Conversation
reading positions are retained by medium ID while the page remains open. Closing
the page discards these temporary UI details while the service retains the
experience's semantic state.

## Medium composition

The service's scripted runner currently uses three independent actions:

- **Create** an instance with a new ID and initial state.
- **Deactivate** an instance by removing its ID from the active list.
- **Activate** a retained instance by ID to restore its state.

An eventual agent chooses whether to restore an existing medium or create a fresh
one. Retained instances are not implicitly reset or destroyed. Follow-up prompts
append turns to the same experience. React uses medium IDs as keys so updating
history or composition does not remount the whole workspace.

The demo displays at most one active instance of each type. The model uses
instance IDs rather than one state slot per type, allowing richer compositions
later. New medium types can add their typed state and renderer without creating
another experience category. A DSL and general layout language remain deferred.

| Demo prompt | Change after the response completes |
| --- | --- |
| Initial ordinary prompt | Create a conversation viewer |
| Initial orangutan question | Create a fact viewer |
| Orangutan question while conversation is active | Add facts alongside conversation |
| `just chat` | Activate conversation; deactivate facts |
| `bring back the facts` | Restore the latest fact instance with its selected topic |
| `open a fresh fact view` | Create a fresh orangutan instance; deactivate the previous facts |
| `facts only` | Activate the latest facts; deactivate conversation |

A restore request creates an initial instance when none exists. Ordinary follow-ups
activate conversation without removing facts. The instructions are examples of
local prompt handling, not an agent protocol. Replies are labeled demo content.

The service records a submitted user message and a pending assistant reply
immediately. After 1800ms, it commits the reply and composition together. Stop
cancels that completion without deleting earlier work. Retry reuses the same turn
and assistant message, with a new request ID. Stale completions cannot affect a
newer request. The current runner produces complete replies; token streaming can
later update the same assistant message through the snapshot subscription.

## Service interface

| Endpoint | Behavior |
| --- | --- |
| `POST /api/experiences/route` | Select or create an experience from a home submission `{ text, attachments }` |
| `POST /api/experiences` | Explicit creation endpoint for service clients and diagnostics |
| `GET /api/experiences` | Service summaries for diagnostics; not queried by the home UI |
| `GET /api/experiences/{id}` | Latest complete snapshot |
| `POST /api/experiences/{id}/commands` | Submit, stop, retry, or select a fact topic |
| `GET /api/experiences/{id}/events` | Server-sent `snapshot` events |

The browser delegates home submissions to the routing endpoint and renders the
returned snapshot without selecting an experience ID itself. The current demo
router finds sessions containing an equivalent previous user prompt, normalizing
case and whitespace and matching attachment metadata. It selects the most recently
updated match, or creates a new session if no match exists. This is a temporary
backend policy, separate from medium selection and replaceable by a real router.

Routing a new submission to a ready or stopped experience appends a turn. Repeating
the prompt of a currently pending response returns that existing state without
duplicating work. A different prompt routed to a busy experience returns 409 and
preserves the browser draft. An eventual service can extend this with queueing.

Commands use a `type` discriminator: `submit` includes a `message` submission;
`stop` and `retry` include the current `requestId`; `select-fact-topic` includes
`mediumId` and `topicIndex`. Unknown resources return 404, invalid commands 400,
and stale requests or overlapping submissions 409. Commands and creation return
the resulting snapshot.

Subscriptions register and queue the current snapshot atomically. Later updates
carry increasing revisions. Full snapshots allow the service to coalesce updates
for a slow viewer, and let a reconnect recover the latest state without an event
replay log. Clients ignore revisions older than their displayed state and updates
for experiences they have left. A disconnected subscription can retry; user
commands are never automatically resent.

The Go response runner belongs to the service lifecycle and does not use the HTTP
request context. A lost browser connection closes only its subscription.

## Code organization

- `backend/internal/experience/`: serializable types, session authority, scripted
  runner, HTTP/SSE handlers, tests, and the source-backed orangutan JSON fixture.
- `web/src/features/experiences/`: transport adapter, navigation/subscription hook,
  revision reconciliation, generic renderer/frame, and
  service-state types.
- `web/src/features/mediums/`: conversation and fact viewers, each with local styles
  and typed inputs/actions.
- `web/src/features/chat/ChatComposer/`: reusable draft input and attachment controls.

Shared page composition remains in `app/`. Mediums receive state and emit user
actions; they do not interpret prompts or decide the workspace composition.

A single medium uses the available workspace. Conversation and facts appear side
by side on wide screens and stack below 1024px. The fact viewer adapts to its panel
width. Conversation follows new messages while the reader is near the bottom;
otherwise it retains the reading position and offers Jump to latest.

## Verification and next steps

Go tests cover background work after HTTP/SSE disconnection, independent sessions,
retained and fresh instances, stop/retry and stale completions, serializable
snapshots, subscription consistency, invalid commands, and concurrent access.
Client tests cover stale/detached snapshot reconciliation, serializable attachment
metadata, and mutation failures without automatic retries.

Browser acceptance checks exercise closing a page during work and restoring the
completed session in a fresh browser context through backend routing, changing
composition through prompts,
selection persistence, multiple viewers, transcript scrolling, stop/retry, failed
submissions, attachments, and responsive layouts.

Next, a durable experience service can replace the demo's memory store and runner
behind this boundary. Add whiteboard or guided-form mediums as concrete tasks
require them. Extract a richer composition format from those interactions, while
keeping session identity, medium identity, request identity, and navigation distinct.

The [original conversation notes](conversation-design.md) retain the visual intent
and history of the initial fact-view prototype.
