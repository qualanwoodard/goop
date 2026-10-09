export type DemoResponseKind = "orangutan" | "unconnected";

export const demoResponseDelay = 1800;
export const examplePrompt = "What is an orangutan?";

// Preserve the prototype's matching behavior; other prompts get no invented answer.
export function getDemoResponseKind(text: string): DemoResponseKind {
  return /orang[ -]?utan|organgutan/i.test(text) ? "orangutan" : "unconnected";
}
