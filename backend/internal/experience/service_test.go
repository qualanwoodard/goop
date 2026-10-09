package experience

import (
	"encoding/json"
	"errors"
	"sync"
	"testing"
	"time"
)

func testService(t *testing.T, delay time.Duration) *Service {
	t.Helper()
	s := NewService(delay)
	t.Cleanup(s.Close)
	return s
}

func create(t *testing.T, s *Service, text string) Snapshot {
	t.Helper()
	state, err := s.Create(Submission{Text: text})
	if err != nil {
		t.Fatal(err)
	}
	return state
}

func completeCurrent(t *testing.T, s *Service, id string) Snapshot {
	t.Helper()
	state, err := s.Get(id)
	if err != nil {
		t.Fatal(err)
	}
	s.complete(id, state.Request.ID)
	state, err = s.Get(id)
	if err != nil {
		t.Fatal(err)
	}
	return state
}

func submitAndComplete(t *testing.T, s *Service, id, text string) Snapshot {
	t.Helper()
	if _, err := s.Command(id, Command{Type: "submit", Message: &Submission{Text: text}}); err != nil {
		t.Fatal(err)
	}
	return completeCurrent(t, s, id)
}

func awaitReady(t *testing.T, s *Service, id string) Snapshot {
	t.Helper()
	updates, unsubscribe, err := s.Subscribe(id)
	if err != nil {
		t.Fatal(err)
	}
	defer unsubscribe()
	timeout := time.NewTimer(2 * time.Second)
	defer timeout.Stop()
	for {
		select {
		case state := <-updates:
			if state.Request.Status == "ready" {
				return state
			}
		case <-timeout.C:
			t.Fatal("response did not finish")
			return Snapshot{}
		}
	}
}

func TestCompositionRetainsHistoryAndRestoresOrCreatesMediumState(t *testing.T) {
	s := testService(t, time.Hour)
	state := create(t, s, "Let's think")
	id := state.ID
	state = completeCurrent(t, s, id)
	conversationID := latestMedium(&state, "conversation")
	state = submitAndComplete(t, s, id, "What is an orangutan?")
	factID := latestMedium(&state, "fact-view")
	if len(state.ActiveMediumIDs) != 2 || state.ActiveMediumIDs[0] != conversationID {
		t.Fatal("facts must join the same conversation")
	}
	index := 1
	state, err := s.Command(id, Command{Type: "select-fact-topic", MediumID: factID, TopicIndex: &index})
	if err != nil {
		t.Fatal(err)
	}
	state = submitAndComplete(t, s, id, "just chat")
	if len(state.ActiveMediumIDs) != 1 || state.ActiveMediumIDs[0] != conversationID || state.Mediums[factID].SelectedTopic != 1 {
		t.Fatal("deactivation lost fact state")
	}
	state = submitAndComplete(t, s, id, "bring back the facts")
	if latestMedium(&state, "fact-view") != factID || state.Mediums[factID].SelectedTopic != 1 {
		t.Fatal("restore created or reset a fact viewer")
	}
	state = submitAndComplete(t, s, id, "facts only")
	if len(state.ActiveMediumIDs) != 1 || state.ActiveMediumIDs[0] != factID {
		t.Fatal("conversation should be optional")
	}
	state = submitAndComplete(t, s, id, "open a fresh fact view")
	freshID := latestMedium(&state, "fact-view")
	if freshID == factID || state.Mediums[freshID].SelectedTopic != 0 || state.Mediums[factID].SelectedTopic != 1 {
		t.Fatal("fresh and restored instances must differ")
	}
	state = submitAndComplete(t, s, id, "Continue thinking")
	if state.ID != id || len(state.Messages) != 14 || len(state.ActiveMediumIDs) != 2 || latestMedium(&state, "conversation") != conversationID {
		t.Fatal("follow-ups lost identity or transcript")
	}
}

func TestStopRetryRejectsStaleCompletionsAndDoesNotDuplicateTurns(t *testing.T) {
	s := testService(t, time.Hour)
	state := create(t, s, "orangutan")
	firstRequest := state.Request.ID
	state, err := s.Command(state.ID, Command{Type: "stop", RequestID: firstRequest})
	if err != nil {
		t.Fatal(err)
	}
	s.complete(state.ID, firstRequest)
	stopped, _ := s.Get(state.ID)
	if stopped.Request.Status != "stopped" || len(stopped.Mediums) != 0 {
		t.Fatal("stopped request applied composition")
	}
	state, err = s.Command(state.ID, Command{Type: "retry", RequestID: firstRequest})
	if err != nil {
		t.Fatal(err)
	}
	if state.Request.ID == firstRequest || len(state.Messages) != 2 || state.Messages[1].ID != stopped.Messages[1].ID {
		t.Fatal("retry must reuse the same turn")
	}
	s.complete(state.ID, firstRequest)
	if current, _ := s.Get(state.ID); current.Request.Status != "preparing" {
		t.Fatal("stale completion affected the retried request")
	}
	if _, err := s.Command(state.ID, Command{Type: "stop", RequestID: firstRequest}); !errors.Is(err, ErrConflict) {
		t.Fatal("stale stop should be rejected")
	}
	state = completeCurrent(t, s, state.ID)
	if state.Request.Status != "ready" || len(state.ActiveMediumIDs) != 1 {
		t.Fatal("retry did not complete")
	}
	state = submitAndComplete(t, s, state.ID, "Let's chat")
	if len(state.Messages) != 4 {
		t.Fatal("subsequent turns must append")
	}
}

func TestWorkContinuesWithoutViewersAndExperiencesProgressIndependently(t *testing.T) {
	s := testService(t, 30*time.Millisecond)
	first := create(t, s, "orangutan")
	updates, detach, err := s.Subscribe(first.ID)
	if err != nil {
		t.Fatal(err)
	}
	<-updates
	detach()
	second := create(t, s, "Another task")
	first = awaitReady(t, s, first.ID)
	second = awaitReady(t, s, second.ID)
	if first.ID == second.ID || first.Mediums[first.ActiveMediumIDs[0]].Type != "fact-view" || second.Mediums[second.ActiveMediumIDs[0]].Type != "conversation" {
		t.Fatal("background tasks interfered with each other")
	}
	if len(s.List()) != 2 {
		t.Fatal("leaving removed an experience")
	}
}

func TestSubscriptionStartsAtLatestStateAndCoalescesFullSnapshots(t *testing.T) {
	s := testService(t, time.Hour)
	state := create(t, s, "orangutan")
	loadedRevision := state.Revision
	state = completeCurrent(t, s, state.ID)
	updates, detach, err := s.Subscribe(state.ID)
	if err != nil {
		t.Fatal(err)
	}
	defer detach()
	index := 2
	latest, err := s.Command(state.ID, Command{Type: "select-fact-topic", MediumID: state.ActiveMediumIDs[0], TopicIndex: &index})
	if err != nil {
		t.Fatal(err)
	}
	received := <-updates
	if received.Revision != latest.Revision || received.Revision <= loadedRevision || received.Mediums[state.ActiveMediumIDs[0]].SelectedTopic != index {
		t.Fatal("subscriber missed the current state")
	}
	data, err := json.Marshal(received)
	if err != nil {
		t.Fatal(err)
	}
	var restored Snapshot
	if err := json.Unmarshal(data, &restored); err != nil {
		t.Fatal(err)
	}
	if restored.ID != state.ID || restored.Request.Status != "ready" || len(restored.Messages) != 2 {
		t.Fatal("snapshot cannot be restored from serialization")
	}
	received.Messages[0].Text = "changed by viewer"
	medium := received.Mediums[state.ActiveMediumIDs[0]]
	medium.Fact.Details[0].Text = "changed by viewer"
	current, _ := s.Get(state.ID)
	if current.Messages[0].Text != "orangutan" || current.Mediums[state.ActiveMediumIDs[0]].Fact.Details[0].Text == "changed by viewer" {
		t.Fatal("viewer mutated service state")
	}
}

func TestConcurrentReadsSelectionsAndSubscriptions(t *testing.T) {
	s := testService(t, time.Hour)
	state := create(t, s, "orangutan")
	state = completeCurrent(t, s, state.ID)
	var workers sync.WaitGroup
	for i := 0; i < 30; i++ {
		workers.Go(func() {
			index := 1
			if _, err := s.Command(state.ID, Command{Type: "select-fact-topic", MediumID: state.ActiveMediumIDs[0], TopicIndex: &index}); err != nil {
				t.Error(err)
			}
			_, _ = s.Get(state.ID)
			_ = s.List()
			updates, detach, err := s.Subscribe(state.ID)
			if err != nil {
				t.Error(err)
				return
			}
			<-updates
			detach()
		})
	}
	workers.Wait()
}

func TestInvalidCommandsDoNotMutateState(t *testing.T) {
	s := testService(t, time.Hour)
	if _, err := s.Create(Submission{}); !errors.Is(err, ErrInvalid) {
		t.Fatal("empty submission accepted")
	}
	state := create(t, s, "hello")
	if _, err := s.Command(state.ID, Command{Type: "submit", Message: &Submission{Text: "second"}}); !errors.Is(err, ErrConflict) {
		t.Fatal("concurrent response accepted")
	}
	if _, err := s.Command(state.ID, Command{Type: "select-fact-topic", MediumID: "missing"}); !errors.Is(err, ErrInvalid) {
		t.Fatal("invalid selection accepted")
	}
	if _, err := s.Get("missing"); !errors.Is(err, ErrNotFound) {
		t.Fatal("missing experience did not return an error")
	}
	current, _ := s.Get(state.ID)
	if current.Revision != state.Revision || len(current.Messages) != 2 {
		t.Fatal("invalid command mutated the experience")
	}
}

func TestHomeRoutingCreatesOrResumesWithoutInterruptingPendingWork(t *testing.T) {
	s := testService(t, time.Hour)
	first, err := s.Route(Submission{Text: "What is an orangutan?"})
	if err != nil {
		t.Fatal(err)
	}
	resumed, err := s.Route(Submission{Text: "  WHAT is an   orangutan?  "})
	if err != nil {
		t.Fatal(err)
	}
	if resumed.ID != first.ID || resumed.Request.ID != first.Request.ID || len(resumed.Messages) != 2 || resumed.Revision != first.Revision {
		t.Fatal("routing to pending work must attach without duplication or interruption")
	}
	state := completeCurrent(t, s, first.ID)
	factID := state.ActiveMediumIDs[0]
	index := 1
	if _, err := s.Command(first.ID, Command{Type: "select-fact-topic", MediumID: factID, TopicIndex: &index}); err != nil {
		t.Fatal(err)
	}
	resumed, err = s.Route(Submission{Text: "What is an orangutan?"})
	if err != nil {
		t.Fatal(err)
	}
	if resumed.ID != first.ID || len(resumed.Messages) != 4 || resumed.Mediums[factID].SelectedTopic != 1 {
		t.Fatal("a routed submission must extend the retained experience")
	}
	completeCurrent(t, s, first.ID)
	if _, err := s.Command(first.ID, Command{Type: "submit", Message: &Submission{Text: "A different follow-up"}}); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Route(Submission{Text: "What is an orangutan?"}); !errors.Is(err, ErrBusy) {
		t.Fatal("routing replaced an unrelated pending request")
	}
	other, err := s.Route(Submission{Text: "A new task"})
	if err != nil {
		t.Fatal(err)
	}
	if other.ID == first.ID || len(s.List()) != 2 {
		t.Fatal("an unfamiliar submission must create an experience")
	}
}

func TestConcurrentHomeRoutingSelectsOnePendingExperience(t *testing.T) {
	s := testService(t, time.Hour)
	var workers sync.WaitGroup
	for i := 0; i < 20; i++ {
		workers.Go(func() {
			if _, err := s.Route(Submission{Text: "A shared prompt"}); err != nil {
				t.Error(err)
			}
		})
	}
	workers.Wait()
	if len(s.List()) != 1 {
		t.Fatal("concurrent routing duplicated the pending session")
	}
	state, _ := s.Get(s.List()[0].ID)
	if len(state.Messages) != 2 {
		t.Fatal("concurrent re-entry duplicated the pending turn")
	}
}

func TestDemoRoutingSelectsMostRecentlyUpdatedMatchingExperience(t *testing.T) {
	s := testService(t, time.Hour)
	first := create(t, s, "Repeated prompt")
	first = completeCurrent(t, s, first.ID)
	second := create(t, s, "Repeated prompt")
	completeCurrent(t, s, second.ID)
	submitAndComplete(t, s, first.ID, "Most recent activity")
	routed, err := s.Route(Submission{Text: "repeated prompt"})
	if err != nil {
		t.Fatal(err)
	}
	if routed.ID != first.ID {
		t.Fatal("router did not choose the most recently updated matching session")
	}
}
