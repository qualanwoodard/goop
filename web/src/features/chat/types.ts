// UI-owned types. These describe the current canvas, not a backend wire format.
export type SubmittedMessage = { text: string; files: File[] };
export type ResponseState = "preparing" | "ready" | "stopped";
