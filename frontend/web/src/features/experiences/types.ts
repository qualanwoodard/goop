import type { FactViewData } from "../mediums/fact-view/types";

// Frontend presentation state for the local prototype, independent of any API.
export type Attachment = {
  id: string;
  name: string;
  size: number;
  mediaType: string;
};

export type ExperienceMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  attachments: Attachment[];
  status: "pending" | "complete" | "stopped";
};

export type MediumInstance =
  | { id: string; type: "conversation" }
  | {
      id: string;
      type: "fact-view";
      fact: FactViewData;
      selectedTopic: number;
    };

export type ExperiencePreview = {
  id: string;
  title: string;
  messages: ExperienceMessage[];
  mediums: Record<string, MediumInstance>;
  activeMediumIds: string[];
  response: {
    id: string;
    userMessageId: string;
    assistantMessageId: string;
    status: "preparing" | "ready" | "stopped";
  };
};
