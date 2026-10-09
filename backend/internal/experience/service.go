package experience

import (
	"context"
	"crypto/rand"
	"encoding/json"
	"errors"
	"sort"
	"strings"
	"sync"
	"time"
)

var (
	ErrNotFound = errors.New("experience not found")
	ErrInvalid  = errors.New("invalid experience command")
	ErrConflict = errors.New("the request has changed; reload its current state")
	ErrBusy     = errors.New("this experience is still working; try your message again when its response finishes")
)

type entry struct {
	state       Snapshot
	cancel      context.CancelFunc
	subscribers map[chan Snapshot]struct{}
}

// Service is the demo authority. Replace its process-memory store and scripted runner
// when a durable experience service is available; the browser remains a subscriber.
type Service struct {
	mu          sync.Mutex
	experiences map[string]*entry
	delay       time.Duration
	closed      bool
}

func NewService(delay time.Duration) *Service {
	return &Service{experiences: make(map[string]*entry), delay: delay}
}

func newID(prefix string) string { return prefix + "-" + rand.Text() }

func normalizeSubmission(input Submission) (Submission, error) {
	input.Text = strings.TrimSpace(input.Text)
	if len(input.Text) > 20000 || len(input.Attachments) > 32 || (input.Text == "" && len(input.Attachments) == 0) {
		return Submission{}, ErrInvalid
	}
	for _, attachment := range input.Attachments {
		if strings.TrimSpace(attachment.Name) == "" || len(attachment.Name) > 1024 || attachment.Size < 0 {
			return Submission{}, ErrInvalid
		}
	}
	return input, nil
}

func (s *Service) Create(input Submission) (Snapshot, error) {
	input, err := normalizeSubmission(input)
	if err != nil {
		return Snapshot{}, err
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.closed {
		return Snapshot{}, ErrConflict
	}
	return s.createLocked(input), nil
}

// Route is the home submission boundary. The demo recognizes previous prompts;
// a future router can choose a session using richer context behind this interface.
func (s *Service) Route(input Submission) (Snapshot, error) {
	input, err := normalizeSubmission(input)
	if err != nil {
		return Snapshot{}, err
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.closed {
		return Snapshot{}, ErrConflict
	}
	e := findDemoExperience(s.experiences, input)
	if e == nil {
		return s.createLocked(input), nil
	}
	if e.state.Request.Status == "preparing" {
		// Re-entering with the pending prompt attaches to its existing work.
		// A different prompt cannot replace or interrupt that response.
		if !matchesSubmission(e.state.Messages[len(e.state.Messages)-2], input) {
			return Snapshot{}, ErrBusy
		}
		return clone(e.state), nil
	}
	s.appendTurnLocked(e, input)
	s.publishLocked(e)
	return clone(e.state), nil
}

func (s *Service) createLocked(input Submission) Snapshot {
	now := time.Now().UTC()
	title := input.Text
	if title == "" {
		title = "Take a look at these files"
	}
	if runes := []rune(title); len(runes) > 100 {
		title = string(runes[:100]) + "…"
	}
	e := &entry{
		state: Snapshot{ID: newID("experience"), Title: title, CreatedAt: now, UpdatedAt: now,
			Messages: []Message{}, Mediums: map[string]Medium{}, ActiveMediumIDs: []string{}},
		subscribers: make(map[chan Snapshot]struct{}),
	}
	s.experiences[e.state.ID] = e
	s.appendTurnLocked(e, input)
	s.publishLocked(e)
	return clone(e.state)
}

func (s *Service) Get(id string) (Snapshot, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	e, ok := s.experiences[id]
	if !ok {
		return Snapshot{}, ErrNotFound
	}
	return clone(e.state), nil
}

func (s *Service) List() []Summary {
	s.mu.Lock()
	defer s.mu.Unlock()
	result := make([]Summary, 0, len(s.experiences))
	for _, e := range s.experiences {
		result = append(result, Summary{ID: e.state.ID, Title: e.state.Title, UpdatedAt: e.state.UpdatedAt, Status: e.state.Request.Status})
	}
	sort.Slice(result, func(i, j int) bool { return result[i].UpdatedAt.After(result[j].UpdatedAt) })
	return result
}

func (s *Service) Command(id string, command Command) (Snapshot, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	e, ok := s.experiences[id]
	if !ok {
		return Snapshot{}, ErrNotFound
	}
	if s.closed {
		return Snapshot{}, ErrConflict
	}
	switch command.Type {
	case "submit":
		if command.Message == nil {
			return Snapshot{}, ErrInvalid
		}
		if e.state.Request.Status == "preparing" {
			return Snapshot{}, ErrConflict
		}
		input, err := normalizeSubmission(*command.Message)
		if err != nil {
			return Snapshot{}, err
		}
		s.appendTurnLocked(e, input)
	case "stop":
		if command.RequestID != e.state.Request.ID || e.state.Request.Status != "preparing" {
			return Snapshot{}, ErrConflict
		}
		e.cancel()
		e.state.Request.Status = "stopped"
		s.replyLocked(e).Status = "stopped"
	case "retry":
		if command.RequestID != e.state.Request.ID || e.state.Request.Status != "stopped" {
			return Snapshot{}, ErrConflict
		}
		s.startRequestLocked(e)
	case "select-fact-topic":
		medium, ok := e.state.Mediums[command.MediumID]
		if !ok || medium.Type != "fact-view" || command.TopicIndex == nil || *command.TopicIndex < 0 || *command.TopicIndex >= len(medium.Fact.Details) {
			return Snapshot{}, ErrInvalid
		}
		medium.SelectedTopic = *command.TopicIndex
		e.state.Mediums[medium.ID] = medium
	default:
		return Snapshot{}, ErrInvalid
	}
	s.publishLocked(e)
	return clone(e.state), nil
}

func (s *Service) appendTurnLocked(e *entry, input Submission) {
	attachments := make([]Attachment, 0, len(input.Attachments))
	for _, file := range input.Attachments {
		attachments = append(attachments, Attachment{ID: newID("attachment"), Name: file.Name, Size: file.Size, MediaType: file.MediaType})
	}
	user := Message{ID: newID("message"), Role: "user", Text: input.Text, Attachments: attachments, Status: "complete"}
	reply := Message{ID: newID("message"), Role: "assistant", Attachments: []Attachment{}, Status: "pending"}
	e.state.Messages = append(e.state.Messages, user, reply)
	e.state.Request = Request{UserMessageID: user.ID, AssistantMessageID: reply.ID}
	s.startRequestLocked(e)
}

func (s *Service) startRequestLocked(e *entry) {
	if e.cancel != nil {
		e.cancel()
	}
	// Work belongs to the service, never to an HTTP or subscription context.
	ctx, cancel := context.WithCancel(context.Background())
	e.cancel = cancel
	e.state.Request.ID = newID("request")
	e.state.Request.Status = "preparing"
	s.replyLocked(e).Status = "pending"
	id, requestID := e.state.ID, e.state.Request.ID
	go func() {
		timer := time.NewTimer(s.delay)
		defer timer.Stop()
		select {
		case <-ctx.Done():
			return
		case <-timer.C:
			s.complete(id, requestID)
		}
	}()
}

func (s *Service) replyLocked(e *entry) *Message {
	return &e.state.Messages[len(e.state.Messages)-1]
}

func (s *Service) complete(id, requestID string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	e, ok := s.experiences[id]
	if !ok || s.closed || e.state.Request.ID != requestID || e.state.Request.Status != "preparing" {
		return
	}
	prompt := e.state.Messages[len(e.state.Messages)-2].Text
	reply := applyDemoResponse(&e.state, prompt)
	s.replyLocked(e).Text = reply
	s.replyLocked(e).Status = "complete"
	e.state.Request.Status = "ready"
	s.publishLocked(e)
}

// Subscribe atomically registers a viewer and queues the latest snapshot. Full
// snapshots allow a slow subscriber to skip intermediate revisions safely.
func (s *Service) Subscribe(id string) (<-chan Snapshot, func(), error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	e, ok := s.experiences[id]
	if !ok {
		return nil, nil, ErrNotFound
	}
	if s.closed {
		return nil, nil, ErrConflict
	}
	updates := make(chan Snapshot, 1)
	e.subscribers[updates] = struct{}{}
	updates <- clone(e.state)
	return updates, func() {
		s.mu.Lock()
		defer s.mu.Unlock()
		if _, exists := e.subscribers[updates]; exists {
			delete(e.subscribers, updates)
			close(updates)
		}
	}, nil
}

func (s *Service) publishLocked(e *entry) {
	e.state.Revision++
	e.state.UpdatedAt = time.Now().UTC()
	for ch := range e.subscribers {
		update := clone(e.state)
		select {
		case ch <- update:
		default:
			select {
			case <-ch:
			default:
			}
			ch <- update
		}
	}
}

// Cloning through the wire representation prevents clients and subscribers from
// sharing mutable maps/slices with the authority, and keeps snapshots serializable.
func clone(state Snapshot) Snapshot {
	data, err := json.Marshal(state)
	if err != nil {
		panic(err)
	}
	var result Snapshot
	if err := json.Unmarshal(data, &result); err != nil {
		panic(err)
	}
	return result
}

func (s *Service) Close() {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.closed = true
	for _, e := range s.experiences {
		if e.cancel != nil {
			e.cancel()
		}
		for ch := range e.subscribers {
			delete(e.subscribers, ch)
			close(ch)
		}
	}
}
