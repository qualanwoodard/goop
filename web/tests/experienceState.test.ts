import assert from "node:assert/strict";
import test from "node:test";
import { applySnapshot } from "../src/features/experiences/snapshots.ts";
import {
  experienceService,
  toSubmission,
} from "../src/features/experiences/experienceService.ts";
import type { ExperienceSnapshot } from "../src/features/experiences/types.ts";

const snapshot = (id: string, revision: number): ExperienceSnapshot => ({
  id,
  revision,
  title: "An experience",
  createdAt: "2026-10-09T00:00:00Z",
  updatedAt: "2026-10-09T00:00:00Z",
  messages: [],
  mediums: {},
  activeMediumIds: [],
  request: {
    id: "request-1",
    userMessageId: "user-1",
    assistantMessageId: "assistant-1",
    status: "ready",
  },
});

test("late loads and command acknowledgements cannot replace a newer subscription snapshot", () => {
  const current = snapshot("first", 4);
  assert.equal(applySnapshot(current, snapshot("first", 3), "first"), current);
  assert.equal(applySnapshot(current, snapshot("first", 4), "first"), current);
  const update = snapshot("first", 5);
  assert.equal(applySnapshot(current, update, "first"), update);
});

test("updates for a detached experience cannot replace the selected experience", () => {
  const current = snapshot("second", 2);
  assert.equal(
    applySnapshot(current, snapshot("first", 20), "second"),
    current,
  );
  assert.equal(applySnapshot(null, snapshot("first", 20), null), null);
  const reopened = snapshot("first", 20);
  assert.equal(applySnapshot(null, reopened, "first"), reopened);
});

test("submitted attachments become serializable metadata, without file contents", () => {
  const file = new File(["private contents"], "notes.txt", {
    type: "text/plain",
  });
  const result = toSubmission({ text: "Take a look", files: [file] });
  assert.deepEqual(JSON.parse(JSON.stringify(result)), {
    text: "Take a look",
    attachments: [{ name: "notes.txt", size: 16, mediaType: "text/plain" }],
  });
  assert.ok(!JSON.stringify(result).includes("private contents"));
});

test("failed mutation requests are reported without automatic retries", async (t) => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    throw new Error("offline");
  });
  await assert.rejects(
    experienceService.command("first", {
      type: "stop",
      requestId: "request-1",
    }),
    /Couldn’t reach/,
  );
  assert.equal(calls, 1);
});

test("home submission delegates selection to the routing endpoint", async (t) => {
  const selected = snapshot("backend-selected-experience", 8);
  let calls = 0;
  t.mock.method(
    globalThis,
    "fetch",
    async (url: string, options: RequestInit) => {
      calls++;
      assert.equal(url, "/api/experiences/route");
      assert.equal(options.method, "POST");
      assert.deepEqual(JSON.parse(options.body as string), {
        text: "Return to my work",
        attachments: [],
      });
      return new Response(JSON.stringify(selected));
    },
  );
  const result = await experienceService.route({
    text: "Return to my work",
    files: [],
  });
  assert.deepEqual(result, selected);
  assert.equal(calls, 1);
});

class FakeEventSource {
  static latest: FakeEventSource;
  listeners = new Map<string, (event: { data: string }) => void>();
  onerror: (() => void) | null = null;
  closed = false;

  constructor(_url: string) {
    FakeEventSource.latest = this;
  }
  addEventListener(type: string, callback: (event: { data: string }) => void) {
    this.listeners.set(type, callback);
  }
  close() {
    this.closed = true;
  }
  emit(state: ExperienceSnapshot) {
    this.listeners.get("snapshot")?.({ data: JSON.stringify(state) });
  }
}

test("detaching closes only the subscription and ignores queued updates", (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "EventSource");
  Object.defineProperty(globalThis, "EventSource", {
    configurable: true,
    value: FakeEventSource,
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "EventSource", original);
    else Reflect.deleteProperty(globalThis, "EventSource");
  });
  const received: ExperienceSnapshot[] = [];
  const detach = experienceService.subscribe(
    "first",
    (state) => received.push(state),
    () => {},
    assert.fail,
  );
  const source = FakeEventSource.latest;
  source.emit(snapshot("first", 2));
  detach();
  source.emit(snapshot("first", 3));
  assert.equal(source.closed, true);
  assert.equal(received.length, 1);
});

test("a subscription stops retrying a session lost by a service restart", async (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "EventSource");
  Object.defineProperty(globalThis, "EventSource", {
    configurable: true,
    value: FakeEventSource,
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "EventSource", original);
    else Reflect.deleteProperty(globalThis, "EventSource");
  });
  t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(JSON.stringify({ error: "experience not found" }), {
        status: 404,
      }),
  );
  const errors: string[] = [];
  const detach = experienceService.subscribe(
    "first",
    () => {},
    () => {},
    (message) => errors.push(message),
  );
  const source = FakeEventSource.latest;
  source.onerror?.();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(source.closed, true);
  assert.match(errors[0], /no longer available/);
  detach();
});
