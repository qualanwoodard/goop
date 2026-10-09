package experience

import (
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"time"
)

func RegisterRoutes(mux *http.ServeMux, service *Service) {
	mux.HandleFunc("POST /api/experiences/route", func(w http.ResponseWriter, r *http.Request) {
		var input Submission
		if !readJSON(w, r, &input) {
			return
		}
		state, err := service.Route(input)
		if err != nil {
			writeError(w, err)
			return
		}
		writeJSON(w, http.StatusOK, state)
	})
	mux.HandleFunc("GET /api/experiences", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, service.List())
	})
	mux.HandleFunc("POST /api/experiences", func(w http.ResponseWriter, r *http.Request) {
		var input Submission
		if !readJSON(w, r, &input) {
			return
		}
		state, err := service.Create(input)
		if err != nil {
			writeError(w, err)
			return
		}
		writeJSON(w, http.StatusCreated, state)
	})
	mux.HandleFunc("GET /api/experiences/{id}", func(w http.ResponseWriter, r *http.Request) {
		state, err := service.Get(r.PathValue("id"))
		if err != nil {
			writeError(w, err)
			return
		}
		writeJSON(w, http.StatusOK, state)
	})
	mux.HandleFunc("POST /api/experiences/{id}/commands", func(w http.ResponseWriter, r *http.Request) {
		var command Command
		if !readJSON(w, r, &command) {
			return
		}
		state, err := service.Command(r.PathValue("id"), command)
		if err != nil {
			writeError(w, err)
			return
		}
		writeJSON(w, http.StatusOK, state)
	})
	mux.HandleFunc("GET /api/experiences/{id}/events", func(w http.ResponseWriter, r *http.Request) {
		updates, unsubscribe, err := service.Subscribe(r.PathValue("id"))
		if err != nil {
			writeError(w, err)
			return
		}
		defer unsubscribe()
		w.Header().Set("Content-Type", "text/event-stream")
		w.Header().Set("Cache-Control", "no-cache")
		w.Header().Set("X-Accel-Buffering", "no")
		controller := http.NewResponseController(w)
		heartbeat := time.NewTicker(15 * time.Second)
		defer heartbeat.Stop()
		for {
			select {
			case <-r.Context().Done():
				return
			case state, ok := <-updates:
				if !ok {
					return
				}
				data, err := json.Marshal(state)
				if err != nil {
					return
				}
				if _, err = fmt.Fprintf(w, "id: %d\nevent: snapshot\ndata: %s\n\n", state.Revision, data); err != nil {
					return
				}
			case <-heartbeat.C:
				if _, err := io.WriteString(w, ": keep-alive\n\n"); err != nil {
					return
				}
			}
			if err := controller.Flush(); err != nil {
				return
			}
		}
	})
}

func readJSON(w http.ResponseWriter, r *http.Request, target any) bool {
	r.Body = http.MaxBytesReader(w, r.Body, 1024*1024)
	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(target); err != nil {
		writeError(w, ErrInvalid)
		return false
	}
	if err := decoder.Decode(&struct{}{}); err != io.EOF {
		writeError(w, ErrInvalid)
		return false
	}
	return true
}

func writeError(w http.ResponseWriter, err error) {
	status := http.StatusBadRequest
	if errors.Is(err, ErrNotFound) {
		status = http.StatusNotFound
	}
	if errors.Is(err, ErrConflict) || errors.Is(err, ErrBusy) {
		status = http.StatusConflict
	}
	writeJSON(w, status, map[string]string{"error": err.Error()})
}

func writeJSON(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(value)
}
