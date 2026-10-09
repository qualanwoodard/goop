package server

import (
	"fmt"
	"net/http"
	"time"

	"github.com/qualanwoodard/goop/internal/experience"
)

type Server struct {
	port int
}

func New(port int) Server {
	return Server{
		port: port,
	}
}

func (s Server) Run() error {
	mux := http.NewServeMux()

	s.setupRoutes(mux)
	experiences := experience.NewService(1800 * time.Millisecond)
	defer experiences.Close()
	experience.RegisterRoutes(mux, experiences)

	p := new(http.Protocols)
	p.SetHTTP1(true)
	p.SetUnencryptedHTTP2(true)
	srv := http.Server{
		Addr:      fmt.Sprintf("0.0.0.0:%d", s.port),
		Handler:   mux,
		Protocols: p,
	}

	return srv.ListenAndServe()
}

func (s Server) setupRoutes(m *http.ServeMux) {
	m.Handle("/health", HealthHandler{})
}
