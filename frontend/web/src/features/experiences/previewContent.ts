import type { FactViewData } from "../mediums/fact-view/types";

// Static design content, bundled with the frontend.
export const factPreview: FactViewData = {
  title: "Orangutans",
  eyebrow: "Meet the forest dwellers",
  description:
    "Great apes with reddish hair, long arms, and a life among the trees.",
  image: {
    src: "/examples/orangutan.jpg",
    alt: "An adult orangutan with reddish hair and broad cheeks at Singapore Zoo",
    width: 960,
    height: 960,
    caption: "Up close with an orangutan",
    credit: "Bjørn C. Tørrissen",
    creditUrl:
      "https://commons.wikimedia.org/wiki/File:Portrait_of_an_Orangutan_2012.JPG",
    license: "CC BY-SA 3.0 · Cropped",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
  },
  source: {
    label: "WWF",
    url: "https://www.worldwildlife.org/resources/facts/where-do-orangutans-live-and-8-other-orangutan-facts/",
  },
  details: [
    {
      label: "Habitat",
      title: "A life in the treetops",
      text: "Wild orangutans live in the rainforests of Borneo and Sumatra, spending most of their lives in trees.",
      marker: "Borneo + Sumatra",
    },
    {
      label: "Food",
      title: "Fruit comes first",
      text: "Fruit makes up about 60% of their diet. Figs, mangoes, and other forest fruits are on the menu.",
      marker: "60% fruit",
    },
    {
      label: "Daily life",
      title: "Bedtime in the canopy",
      text: "Orangutans build nests for sleeping among the trees. The forest canopy is both their home and their bedroom.",
      marker: "A home above the ground",
    },
  ],
};

export const conversationPreview = `## A place to explore

This is placeholder content for the conversation layout. Your prompt appears above, and follow-up messages are available in **History**.

### Try the workspace

- Ask **what is an orangutan?** to show the sample fact viewer.
- Use **just chat** or **facts only** to preview different layouts.
- Use **bring back the facts** to restore the sample viewer.

Everything here runs locally in this tab. Responses are canned, and attachments display their names without uploading files.`;

export const PREVIEW_DELAY_MS = 900;
