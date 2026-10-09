import type { FactViewData } from "../mediums/fact-view/types";

// Serializable service state. Browser File objects and navigation live outside it.
export type Attachment = {
  id: string;
  name: string;
  size: number;
  mediaType: string;
};
export type Submission = {
  text: string;
  attachments: Omit<Attachment, "id">[];
};

export type ExperienceMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  attachments: Attachment[];
  status: "pending" | "complete" | "stopped";
};

export type RequestStatus = "preparing" | "ready" | "stopped";
type MediumIdentity = { id: string; createdAt: string };
export type MediumInstance =
  | (MediumIdentity & { type: "conversation" })
  | (MediumIdentity & {
      type: "fact-view";
      fact: FactViewData;
      selectedTopic: number;
    });

export type ExperienceSnapshot = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  revision: number;
  messages: ExperienceMessage[];
  mediums: Record<string, MediumInstance>;
  activeMediumIds: string[];
  request: {
    id: string;
    userMessageId: string;
    assistantMessageId: string;
    status: RequestStatus;
  };
};

export type ExperienceCommand =
  | { type: "submit"; message: Submission }
  | { type: "stop" | "retry"; requestId: string }
  | { type: "select-fact-topic"; mediumId: string; topicIndex: number };
export type ConnectionState = "connecting" | "connected" | "reconnecting";
