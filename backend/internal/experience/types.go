// Package experience owns sessions independently of the HTTP connections viewing them.
package experience

import "time"

type Attachment struct {
	ID        string `json:"id"`
	Name      string `json:"name"`
	Size      int64  `json:"size"`
	MediaType string `json:"mediaType"`
}

type AttachmentInput struct {
	Name      string `json:"name"`
	Size      int64  `json:"size"`
	MediaType string `json:"mediaType"`
}

type Submission struct {
	Text        string            `json:"text"`
	Attachments []AttachmentInput `json:"attachments"`
}

type Message struct {
	ID          string       `json:"id"`
	Role        string       `json:"role"`
	Text        string       `json:"text"`
	Attachments []Attachment `json:"attachments"`
	Status      string       `json:"status"`
}

type Request struct {
	ID                 string `json:"id"`
	UserMessageID      string `json:"userMessageId"`
	AssistantMessageID string `json:"assistantMessageId"`
	Status             string `json:"status"`
}

type FactDetail struct {
	Label  string `json:"label"`
	Title  string `json:"title"`
	Text   string `json:"text"`
	Marker string `json:"marker"`
}

type FactImage struct {
	Src        string `json:"src"`
	Alt        string `json:"alt"`
	Width      int    `json:"width"`
	Height     int    `json:"height"`
	Caption    string `json:"caption"`
	Credit     string `json:"credit"`
	CreditURL  string `json:"creditUrl"`
	License    string `json:"license"`
	LicenseURL string `json:"licenseUrl"`
}

type FactSource struct {
	Label string `json:"label"`
	URL   string `json:"url"`
}

type FactData struct {
	Title       string       `json:"title"`
	Eyebrow     string       `json:"eyebrow"`
	Description string       `json:"description"`
	Image       FactImage    `json:"image"`
	Source      FactSource   `json:"source"`
	Details     []FactDetail `json:"details"`
}

// Type determines the state carried by a medium. Conversation reads the shared transcript.
type Medium struct {
	ID            string    `json:"id"`
	Type          string    `json:"type"`
	CreatedAt     time.Time `json:"createdAt"`
	Fact          *FactData `json:"fact,omitempty"`
	SelectedTopic int       `json:"selectedTopic"`
}

// Snapshot contains semantic state only; browser drafts, focus and scroll are separate.
type Snapshot struct {
	ID              string            `json:"id"`
	Title           string            `json:"title"`
	CreatedAt       time.Time         `json:"createdAt"`
	UpdatedAt       time.Time         `json:"updatedAt"`
	Revision        uint64            `json:"revision"`
	Messages        []Message         `json:"messages"`
	Mediums         map[string]Medium `json:"mediums"`
	ActiveMediumIDs []string          `json:"activeMediumIds"`
	Request         Request           `json:"request"`
}

type Summary struct {
	ID        string    `json:"id"`
	Title     string    `json:"title"`
	UpdatedAt time.Time `json:"updatedAt"`
	Status    string    `json:"status"`
}

type Command struct {
	Type       string      `json:"type"`
	Message    *Submission `json:"message,omitempty"`
	RequestID  string      `json:"requestId,omitempty"`
	MediumID   string      `json:"mediumId,omitempty"`
	TopicIndex *int        `json:"topicIndex,omitempty"`
}
