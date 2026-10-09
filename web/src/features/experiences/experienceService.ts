import type { SubmittedMessage } from "../chat/types";
import type {
  ConnectionState,
  ExperienceCommand,
  ExperienceSnapshot,
  Submission,
} from "./types";

export class ExperienceServiceError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function toSubmission(message: SubmittedMessage): Submission {
  return {
    text: message.text,
    attachments: message.files.map((file) => ({
      name: file.name,
      size: file.size,
      mediaType: file.type,
    })),
  };
}

async function request<T>(path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/experiences${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers:
        body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new ExperienceServiceError(
      "Couldn’t reach your experiences. Try again when the connection returns.",
      0,
    );
  }
  let data: T & { error?: string };
  try {
    data = await response.json();
  } catch {
    throw new ExperienceServiceError(
      "Couldn’t load your experiences. Check that the demo service is running.",
      response.status,
    );
  }
  if (!response.ok) {
    const message =
      response.status === 404
        ? "This experience is no longer available. The demo keeps experiences until its service restarts."
        : data.error || "Couldn’t update this experience. Please try again.";
    throw new ExperienceServiceError(message, response.status);
  }
  return data;
}

const pathFor = (id: string) => `/${encodeURIComponent(id)}`;
export const experienceService = {
  route: (message: SubmittedMessage) =>
    request<ExperienceSnapshot>("/route", toSubmission(message)),
  get: (id: string) => request<ExperienceSnapshot>(pathFor(id)),
  command: (id: string, command: ExperienceCommand) =>
    request<ExperienceSnapshot>(`${pathFor(id)}/commands`, command),

  subscribe(
    id: string,
    onSnapshot: (snapshot: ExperienceSnapshot) => void,
    onConnection: (connection: ConnectionState) => void,
    onError: (message: string) => void,
  ): () => void {
    const source = new EventSource(`/api/experiences${pathFor(id)}/events`);
    let closed = false;
    let checking = false;
    source.addEventListener("snapshot", (event: MessageEvent<string>) => {
      if (closed) return;
      try {
        const snapshot: ExperienceSnapshot = JSON.parse(event.data);
        if (snapshot.id !== id || !Number.isSafeInteger(snapshot.revision))
          throw new Error("Invalid snapshot");
        onSnapshot(snapshot);
        onConnection("connected");
      } catch {
        closed = true;
        source.close();
        onConnection("reconnecting");
        onError(
          "Couldn’t read this experience’s updates. Reload its state to try again.",
        );
      }
    });
    source.onerror = () => {
      if (closed) return;
      onConnection("reconnecting");
      // Subscriptions may reconnect; user commands are never automatically resent.
      if (checking) return;
      checking = true;
      void experienceService
        .get(id)
        .then((snapshot) => {
          if (!closed) onSnapshot(snapshot);
        })
        .catch((error: unknown) => {
          if (
            !closed &&
            error instanceof ExperienceServiceError &&
            error.status === 404
          ) {
            closed = true;
            source.close();
            onError(error.message);
          }
        })
        .finally(() => {
          checking = false;
        });
    };
    return () => {
      closed = true;
      source.close();
    };
  },
};
