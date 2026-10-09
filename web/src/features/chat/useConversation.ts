import { useEffect, useState } from "react";
import { demoResponseDelay, getDemoResponseKind } from "./demo/demoResponse";
import type { ResponseState, SubmittedMessage } from "./types";

// Backend integration starts here: replace the demo timer and response selection.
// Rendering and composer draft state remain independent of request orchestration.
export default function useConversation() {
  const [message, setMessage] = useState<SubmittedMessage | null>(null);
  const [responseState, setResponseState] = useState<ResponseState>("ready");
  const [requestVersion, setRequestVersion] = useState(0);

  useEffect(() => {
    if (responseState !== "preparing") return;
    const timer = window.setTimeout(
      () => setResponseState("ready"),
      demoResponseDelay,
    );
    // Stop, retry, reset, replacement, and unmount all cancel the previous reveal.
    return () => window.clearTimeout(timer);
  }, [responseState, requestVersion]);

  function submit(nextMessage: SubmittedMessage) {
    setMessage(nextMessage);
    setResponseState("preparing");
    setRequestVersion((version) => version + 1);
  }

  function retry() {
    if (message) submit(message);
  }

  function stop() {
    setResponseState((state) => (state === "preparing" ? "stopped" : state));
  }

  function reset() {
    setMessage(null);
    setResponseState("ready");
  }

  return {
    message,
    responseState,
    responseKind: getDemoResponseKind(message?.text ?? ""),
    requestVersion,
    submit,
    retry,
    stop,
    reset,
  };
}
