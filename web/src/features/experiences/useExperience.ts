import { useCallback, useEffect, useRef, useState } from "react";
import type { SubmittedMessage } from "../chat/types";
import type { ConversationReadingState } from "../mediums/conversation/ConversationMedium";
import {
  experienceService,
  ExperienceServiceError,
  toSubmission,
} from "./experienceService";
import { applySnapshot } from "./snapshots";
import type {
  ConnectionState,
  ExperienceCommand,
  ExperienceSnapshot,
} from "./types";

const errorMessage = (error: unknown) =>
  error instanceof Error
    ? error.message
    : "Couldn’t update this experience. Please try again.";

// Owns navigation and a projection of service state. Unmounting only unsubscribes.
export default function useExperience() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedRef = useRef<string | null>(null);
  const navigation = useRef(0);
  const [snapshot, setSnapshot] = useState<ExperienceSnapshot | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [connection, setConnection] = useState<ConnectionState>("connecting");
  const [subscriptionVersion, setSubscriptionVersion] = useState(0);
  const readingStates = useRef(new Map<string, ConversationReadingState>());

  const accept = useCallback((incoming: ExperienceSnapshot) => {
    if (selectedRef.current !== incoming.id) return;
    setSnapshot((current) =>
      applySnapshot(current, incoming, selectedRef.current),
    );
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    const version = navigation.current;
    setConnection("connecting");
    return experienceService.subscribe(
      selectedId,
      accept,
      (next) => {
        if (navigation.current === version) setConnection(next);
      },
      (message) => {
        if (navigation.current === version) {
          setError(message);
        }
      },
    );
  }, [selectedId, subscriptionVersion, accept]);

  function select(id: string | null, state: ExperienceSnapshot | null = null) {
    navigation.current++;
    selectedRef.current = id;
    setSelectedId(id);
    setSnapshot(state);
    setError(null);
  }

  async function runCommand(command: ExperienceCommand): Promise<boolean> {
    const id = selectedRef.current;
    if (!id) return false;
    const version = navigation.current;
    setError(null);
    try {
      const state = await experienceService.command(id, command);
      if (navigation.current === version) accept(state);
      return true;
    } catch (failure) {
      if (navigation.current === version) {
        setError(errorMessage(failure));
        if (
          failure instanceof ExperienceServiceError &&
          failure.status === 409
        ) {
          try {
            const state = await experienceService.get(id);
            if (navigation.current === version) accept(state);
          } catch {
            /* Keep the original actionable error. */
          }
        }
      }
      return false;
    }
  }

  async function submit(message: SubmittedMessage): Promise<boolean> {
    setSubmitting(true);
    setError(null);
    const version = navigation.current;
    try {
      if (selectedRef.current)
        return await runCommand({
          type: "submit",
          message: toSubmission(message),
        });
      const state = await experienceService.route(message);
      if (navigation.current === version) select(state.id, state);
      return true;
    } catch (failure) {
      if (navigation.current === version) setError(errorMessage(failure));
      return false;
    } finally {
      setSubmitting(false);
    }
  }

  function leave() {
    select(null);
  }

  async function reload() {
    const id = selectedRef.current;
    if (!id) {
      setError(null);
      return;
    }
    const version = navigation.current;
    setError(null);
    try {
      const state = await experienceService.get(id);
      if (navigation.current === version) {
        accept(state);
        setSubscriptionVersion((value) => value + 1);
      }
    } catch (failure) {
      if (navigation.current === version) {
        setError(errorMessage(failure));
      }
    }
  }

  return {
    selectedId,
    snapshot,
    submitting,
    error,
    connection,
    readingStates: readingStates.current,
    submit,
    leave,
    reload,
    stop: () =>
      snapshot && runCommand({ type: "stop", requestId: snapshot.request.id }),
    retry: () =>
      snapshot && runCommand({ type: "retry", requestId: snapshot.request.id }),
    selectTopic: (mediumId: string, topicIndex: number) =>
      runCommand({ type: "select-fact-topic", mediumId, topicIndex }),
  };
}
