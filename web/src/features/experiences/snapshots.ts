import type { ExperienceSnapshot } from "./types";

// GET, command acknowledgements and subscriptions may arrive in a different order.
export function applySnapshot(
  current: ExperienceSnapshot | null,
  incoming: ExperienceSnapshot,
  selectedId: string | null,
): ExperienceSnapshot | null {
  if (incoming.id !== selectedId) return current;
  if (current?.id === incoming.id && current.revision >= incoming.revision)
    return current;
  return incoming;
}
