package experience

import (
	_ "embed"
	"encoding/json"
	"regexp"
	"slices"
	"strings"
	"time"
)

//go:embed demo/orangutan.json
var orangutanJSON []byte

var orangutanPrompt = regexp.MustCompile(`(?i)orang[ -]?utan|organgutan`)

func normalizedPrompt(text string) string {
	return strings.ToLower(strings.Join(strings.Fields(text), " "))
}

func matchesSubmission(message Message, input Submission) bool {
	if message.Role != "user" || normalizedPrompt(message.Text) != normalizedPrompt(input.Text) || len(message.Attachments) != len(input.Attachments) {
		return false
	}
	for i, attachment := range input.Attachments {
		saved := message.Attachments[i]
		if saved.Name != attachment.Name || saved.Size != attachment.Size || saved.MediaType != attachment.MediaType {
			return false
		}
	}
	return true
}

// This intentionally small demo policy is replaceable independently of the UI.
// It selects the most recently updated session containing the submitted prompt.
func findDemoExperience(experiences map[string]*entry, input Submission) *entry {
	var selected *entry
	for _, candidate := range experiences {
		for _, message := range candidate.state.Messages {
			if matchesSubmission(message, input) && (selected == nil || candidate.state.UpdatedAt.After(selected.state.UpdatedAt)) {
				selected = candidate
				break
			}
		}
	}
	return selected
}

func createMedium(state *Snapshot, kind string) string {
	id := newID("medium")
	medium := Medium{ID: id, Type: kind, CreatedAt: time.Now().UTC()}
	if kind == "fact-view" {
		var fact FactData
		if err := json.Unmarshal(orangutanJSON, &fact); err != nil {
			panic(err)
		}
		medium.Fact = &fact
	}
	state.Mediums[id] = medium
	return id
}

func latestMedium(state *Snapshot, kind string) string {
	var latest Medium
	for _, medium := range state.Mediums {
		if medium.Type == kind && (latest.ID == "" || medium.CreatedAt.After(latest.CreatedAt)) {
			latest = medium
		}
	}
	return latest.ID
}

func ensureMedium(state *Snapshot, kind string) string {
	if id := latestMedium(state, kind); id != "" {
		return id
	}
	return createMedium(state, kind)
}

func deactivate(state *Snapshot, id string) {
	state.ActiveMediumIDs = slices.DeleteFunc(state.ActiveMediumIDs, func(active string) bool { return active == id })
}

func activate(state *Snapshot, id string) {
	if slices.Contains(state.ActiveMediumIDs, id) {
		return
	}
	if state.Mediums[id].Type == "conversation" {
		state.ActiveMediumIDs = append([]string{id}, state.ActiveMediumIDs...)
	} else {
		state.ActiveMediumIDs = append(state.ActiveMediumIDs, id)
	}
}

func applyDemoResponse(state *Snapshot, text string) string {
	prompt := strings.TrimRight(strings.ToLower(strings.TrimSpace(text)), ".!?")
	switch {
	case prompt == "just chat":
		id := ensureMedium(state, "conversation")
		state.ActiveMediumIDs = []string{id}
		return "Let’s continue here. Your fact viewers are saved in this experience. Say ‘bring back the facts’ to restore the latest one."
	case prompt == "bring back the facts" || prompt == "facts only":
		id := ensureMedium(state, "fact-view")
		activate(state, id)
		if prompt == "facts only" {
			state.ActiveMediumIDs = []string{id}
		}
		return "The latest fact viewer is back, with its previous topic selection. Say ‘just chat’ to return to the conversation."
	case prompt == "open a fresh fact view":
		for _, id := range slices.Clone(state.ActiveMediumIDs) {
			if state.Mediums[id].Type == "fact-view" {
				deactivate(state, id)
			}
		}
		activate(state, createMedium(state, "fact-view"))
		return "I’ve opened a fresh orangutan fact viewer at its first topic. Earlier viewers remain saved in this experience."
	case orangutanPrompt.MatchString(text):
		activate(state, ensureMedium(state, "fact-view"))
		return "Orangutans are great apes with reddish hair, long arms, and a life among the trees. Explore Habitat, Food, and Daily life in the fact viewer."
	default:
		activate(state, ensureMedium(state, "conversation"))
		return "This is a local conversation demo. Your messages stay together as this experience develops. Try ‘what is an orangutan?’ to add facts, ‘facts only’ or ‘just chat’ to change the workspace, and ‘bring back the facts’ or ‘open a fresh fact view’ to restore or create a viewer."
	}
}
