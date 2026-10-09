# Conversation canvas — design notes

> These are the original prototype notes. The current architecture and next steps
> are in [Experiences and mediums](experience-design.md). The orangutan example is
> now a fact-view medium within a resumable, service-owned experience.

## Intent

The front page is established. The next experience is a conversation with an agent
where interactive and visual components carry the answer, with text providing
orientation and supplementary detail. The user should feel they stay in the same
space throughout the conversation.

Give the answer immediately, then let interaction reveal depth. Do not hide the
basic answer behind a click. Avoid presenting long, uninterrupted blocks of text.

## Example: “What is an orangutan?”

- Lead with photographs and a short description.
- Offer clearly labeled topics such as Habitat, Food, and Daily life.
- Open the selected topic within the existing answer area.
- Use a small fact card for a single interesting detail.
- Keep the composer available for freeform follow-ups.

Possible presentation:

```text
Submitted question                                      History

Large visual viewer       Subject title
                          One-sentence explanation
                          Habitat / Food / Daily life
                          Selected detail or small fact card

                   Persistent message input
```

The animal facts used in examples should be source-backed. Initial reference:
[WWF orangutan facts](https://www.worldwildlife.org/stories/where-do-orangutans-live-and-eight-other-orangutan-facts).

## Initial components

| Component | Role |
| --- | --- |
| Visual viewer | Explore photographs, illustrations, video, or annotated imagery. |
| Fact card | Present one detail, with optional deeper exploration. |
| Detail explorer | Organize information into labeled topics. |
| Comparison view | Compare subjects along consistent dimensions. |
| Follow-up controls | Offer useful next directions alongside free typing. |

Maps, timelines, and charts can be introduced when actual questions call for them.
Use the fewest components that communicate an answer well; a small question may
only need one card. The agent should select from a designed component registry
and provide content, rather than inventing arbitrary UI and behavior each turn.

## From the front page to an answer

1. Acknowledge Send immediately: preserve the question above the answer area.
2. Move the existing composer toward the bottom, keeping its identity and focus.
3. Let the wings recede into a smaller agent presence.
4. Reveal an answer area with stable geometry while content is being prepared.
5. Reveal available content progressively, without rearranging controls or
   requiring a page navigation.

Honor reduced motion. Preserve attachments in the submitted-question context.
Allow the user to stop a pending request and return to the front page to replay
the transition. Do not claim simulated example content is a real agent answer.

## Follow-ups and continuity

- “Where do they live?” focuses the habitat view for the current subject.
- “Compare them with gorillas” introduces a comparison.
- A new subject creates another canvas state; previous states should eventually
  be reachable through history.
- Keep the user's selected topic, image, and scroll position stable unless the
  request calls for a change. Do not overwrite something they are examining.

## First implementation — send interaction

Start with a local prototype of the actual Send action. Preserve the front page's
background, glass treatment, typography, and entrance. Animate the existing
composer into a persistent bottom position, acknowledge the question, and show
the transition into a waiting state. Use a clearly labeled orangutan example to
judge the answer layout; other prompts should get an honest prototype placeholder.

This is a UI experiment with local example data. Backend streaming, real agent
responses, attachment processing, durable history, and component selection are
later work.

## Questions to explore after trying it

- Should the wings remain in the conversation header or disappear after arrival?
- Does a bottom composer feel natural on both desktop and mobile?
- How much answer content should appear initially?
- When should a follow-up update a component versus create a new canvas state?
- What is the smallest useful navigation for earlier questions and discoveries?

## Discussion log

- 2026-10-09: Proposed a persistent conversation canvas and a small set of visual
  components. The user asked to save these thoughts and begin designing the UX/UI
  around Send from the existing front page.
- First local prototype: Send keeps the composer mounted, moves it to the bottom,
  and shrinks the wings into the header. The submitted question and attachments
  appear immediately. A brief, cancellable waiting state leads to a labeled
  orangutan example or an honest placeholder for other questions. Desktop places
  the image beside the short answer; mobile puts the short answer before the image
  so the explanation is visible immediately. Back to start replays the experience
  and retains unsent drafts.
