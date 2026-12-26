package main

import (
	"crypto/rand"
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"net/url"
	"os"
	"path/filepath"
	"strings"
)

// Config is what the setup stores for the background process.
type Config struct {
	// ID changes with every setup, so a background process started before it knows to stop.
	ID     string `json:"id"`
	Server string `json:"server"`
	Clinic string `json:"clinic"`
	Folder string `json:"folder"`
	// Key is the agent's secret, encrypted for this Windows user (see protect).
	Key []byte `json:"key"`
}

// Store is the agent's own folder: settings, the list of films already dealt with, and the log.
type Store struct{ Dir string }

func (s Store) path(name string) string { return filepath.Join(s.Dir, name) }

func (s Store) loadConfig() (Config, error) {
	var cfg Config
	err := readJSON(s.path("ayar.json"), &cfg)
	return cfg, err
}

func (s Store) saveConfig(cfg Config) error { return writeJSON(s.path("ayar.json"), cfg) }

// seenPath is separate for each setup: a process of the setup before, still
// finishing its last film, must not write over the new list.
func (s Store) seenPath(id string) string { return s.path("gonderilen-" + id + ".json") }

// loadSeen returns the keys (see fileKey) of the files that need no upload.
func (s Store) loadSeen(id string) (map[string]bool, error) {
	seen := map[string]bool{}
	return seen, readJSON(s.seenPath(id), &seen)
}

func (s Store) saveSeen(id string, seen map[string]bool) error {
	return writeJSON(s.seenPath(id), seen)
}

// clear forgets the current setup, which also stops its background process.
func (s Store) clear() error {
	lists, err := filepath.Glob(s.seenPath("*"))
	if err != nil {
		return err
	}
	for _, path := range append(lists, s.path("ayar.json")) {
		if err := os.Remove(path); err != nil && !errors.Is(err, fs.ErrNotExist) {
			return err
		}
	}
	return nil
}

func readJSON(path string, v any) error {
	data, err := os.ReadFile(path)
	if err != nil {
		return err
	}
	return json.Unmarshal(data, v)
}

// writeJSON replaces the file in one step, so a power cut never leaves half of it.
func writeJSON(path string, v any) error {
	data, err := json.Marshal(v)
	if err != nil {
		return err
	}
	if err := os.MkdirAll(filepath.Dir(path), 0o700); err != nil {
		return err
	}
	tmp := path + ".tmp"
	if err := os.WriteFile(tmp, data, 0o600); err != nil {
		return err
	}
	return os.Rename(tmp, path)
}

// parseServer turns what was typed into "https://host". Plain http is only for a local test server.
func parseServer(input string) (string, error) {
	input = strings.TrimSpace(input)
	if !strings.Contains(input, "://") {
		input = "https://" + input
	}
	u, err := url.Parse(input)
	if err != nil || u.Hostname() == "" {
		return "", errors.New("sunucu adresi geçerli değil")
	}
	local := u.Hostname() == "localhost" || u.Hostname() == "127.0.0.1"
	if u.Scheme != "https" && !(u.Scheme == "http" && local) {
		return "", errors.New("sunucu adresi https ile başlamalı")
	}
	return fmt.Sprintf("%s://%s", u.Scheme, u.Host), nil
}

func newID() string { return rand.Text() }
