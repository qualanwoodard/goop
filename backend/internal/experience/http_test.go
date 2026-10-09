package experience

import (
	"bufio"
	"context"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

func TestHTTPClosingPageDoesNotStopWork(t *testing.T) {
	s := testService(t, 60*time.Millisecond)
	mux := http.NewServeMux()
	RegisterRoutes(mux, s)
	server := httptest.NewServer(mux)
	defer server.Close()
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	request, err := http.NewRequestWithContext(ctx, "POST", server.URL+"/api/experiences", strings.NewReader(`{"text":"What is an orangutan?","attachments":[{"name":"notes.txt","size":12,"mediaType":"text/plain"}]}`))
	if err != nil {
		t.Fatal(err)
	}
	response, err := http.DefaultClient.Do(request)
	if err != nil {
		t.Fatal(err)
	}
	if response.StatusCode != http.StatusCreated {
		t.Fatalf("create status: %d", response.StatusCode)
	}
	var state Snapshot
	if err := json.NewDecoder(response.Body).Decode(&state); err != nil {
		t.Fatal(err)
	}
	response.Body.Close()
	cancel()
	viewer, err := http.Get(server.URL + "/api/experiences/" + state.ID + "/events")
	if err != nil {
		t.Fatal(err)
	}
	line, err := bufio.NewReader(viewer.Body).ReadString('\n')
	if err != nil || !strings.HasPrefix(line, "id: ") {
		t.Fatalf("missing initial snapshot: %q %v", line, err)
	}
	viewer.Body.Close() // A closed page detaches its subscription.
	state = awaitReady(t, s, state.ID)
	if len(state.ActiveMediumIDs) != 1 || state.Messages[1].Status != "complete" {
		t.Fatal("HTTP disconnection cancelled the response")
	}
	reopened, err := http.Get(server.URL + "/api/experiences/" + state.ID)
	if err != nil {
		t.Fatal(err)
	}
	defer reopened.Body.Close()
	var recovered Snapshot
	if err := json.NewDecoder(reopened.Body).Decode(&recovered); err != nil {
		t.Fatal(err)
	}
	if recovered.Revision != state.Revision || recovered.Messages[0].Attachments[0].Name != "notes.txt" {
		t.Fatal("reopening did not recover latest serializable state")
	}
}

func TestHTTPErrorsAndBodyValidation(t *testing.T) {
	s := testService(t, time.Hour)
	mux := http.NewServeMux()
	RegisterRoutes(mux, s)
	for _, path := range []string{"/api/experiences/missing", "/api/experiences/missing/events"} {
		response := httptest.NewRecorder()
		mux.ServeHTTP(response, httptest.NewRequest("GET", path, nil))
		if response.Code != http.StatusNotFound {
			t.Fatalf("missing resource status: %d", response.Code)
		}
	}
	for _, body := range []string{`{}`, `{"text":"hello","unexpected":true}`, `{"text":"hello"} {}`, `null`} {
		response := httptest.NewRecorder()
		mux.ServeHTTP(response, httptest.NewRequest("POST", "/api/experiences", strings.NewReader(body)))
		if response.Code != http.StatusBadRequest {
			t.Fatalf("invalid body %q status: %d", body, response.Code)
		}
	}
	response := httptest.NewRecorder()
	mux.ServeHTTP(response, httptest.NewRequest("GET", "/api/experiences", nil))
	data, _ := io.ReadAll(response.Result().Body)
	if strings.TrimSpace(string(data)) != "[]" {
		t.Fatalf("failed creates changed list: %s", data)
	}
}

func TestHTTPHomeSubmissionReturnsTheBackendSelectedExperience(t *testing.T) {
	s := testService(t, time.Hour)
	mux := http.NewServeMux()
	RegisterRoutes(mux, s)
	var first Snapshot
	for i := 0; i < 2; i++ {
		response := httptest.NewRecorder()
		mux.ServeHTTP(response, httptest.NewRequest("POST", "/api/experiences/route", strings.NewReader(`{"text":"Route this prompt","attachments":[]}`)))
		if response.Code != http.StatusOK {
			t.Fatalf("route status: %d", response.Code)
		}
		var state Snapshot
		if err := json.Unmarshal(response.Body.Bytes(), &state); err != nil {
			t.Fatal(err)
		}
		if i == 0 {
			first = state
		} else if state.ID != first.ID || state.Request.ID != first.Request.ID {
			t.Fatal("route did not return the retained experience")
		}
	}
}
