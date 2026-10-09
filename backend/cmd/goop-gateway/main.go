package main

import (
	"github.com/qualanwoodard/goop/cmd/goop-gateway/server"
)

func main() {
	s := server.New(8080)
	if err := s.Run(); err != nil {
		panic(err)
	}
}
