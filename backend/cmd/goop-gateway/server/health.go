package server

import "net/http"

type HealthHandler struct {
}

func (h HealthHandler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if _, err := w.Write([]byte("HELLO WORLD")); err != nil {
		w.WriteHeader(http.StatusInternalServerError)
	}
}
