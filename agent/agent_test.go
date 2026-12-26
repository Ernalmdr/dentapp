package main

import (
	"bufio"
	"bytes"
	"context"
	"errors"
	"image"
	"image/color"
	"image/jpeg"
	"image/png"
	"io"
	"math/rand/v2"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"golang.org/x/image/bmp"
	"golang.org/x/image/tiff"
)

func gray(w, h int) *image.Gray16 {
	img := image.NewGray16(image.Rect(0, 0, w, h))
	r := rand.New(rand.NewPCG(1, 2))
	for y := range h {
		for x := range w {
			img.SetGray16(x, y, color.Gray16{Y: uint16(r.Uint32())})
		}
	}
	return img
}

func encoded(t *testing.T, encode func(io.Writer) error) []byte {
	t.Helper()
	var b bytes.Buffer
	if err := encode(&b); err != nil {
		t.Fatal(err)
	}
	return b.Bytes()
}

func pngOf(t *testing.T, img image.Image) []byte {
	return encoded(t, func(w io.Writer) error { return png.Encode(w, img) })
}

func TestForUpload(t *testing.T) {
	small := gray(20, 10)
	ready := pngOf(t, small)
	if got, err := forUpload(ready); err != nil || !bytes.Equal(got, ready) {
		t.Fatalf("a small PNG must go unchanged: %v", err)
	}

	got, err := forUpload(encoded(t, func(w io.Writer) error { return tiff.Encode(w, small, nil) }))
	if err != nil {
		t.Fatal(err)
	}
	img, err := png.Decode(bytes.NewReader(got))
	if err != nil {
		t.Fatal(err)
	}
	if img.At(7, 3) != small.At(7, 3) {
		t.Fatal("a 16-bit TIFF must become a PNG without loss")
	}

	got, err = forUpload(encoded(t, func(w io.Writer) error { return bmp.Encode(w, small) }))
	if err != nil || !bytes.HasPrefix(got, []byte("\x89PNG")) {
		t.Fatalf("BMP must become PNG: %v", err)
	}

	// Noise does not pack, so this PNG is over the limit.
	large := pngOf(t, gray(2000, 1500))
	if len(large) <= maxUpload {
		t.Fatal("test image too small")
	}
	got, err = forUpload(large)
	if err != nil || len(got) > maxUpload {
		t.Fatalf("a large film must be made to fit: %d bytes, %v", len(got), err)
	}
	if cfg, err := jpeg.DecodeConfig(bytes.NewReader(got)); err != nil || cfg.Width != 2000 {
		t.Fatalf("a large film keeps its size in pixels: %v %v", cfg, err)
	}

	for name, data := range map[string][]byte{"text": []byte("not a film"), "cut TIFF": []byte("II*\x00")} {
		if _, err := forUpload(data); !errors.Is(err, errUnsupported) {
			t.Errorf("%s: got %v", name, err)
		}
	}
}

func TestParseServer(t *testing.T) {
	for in, want := range map[string]string{
		"klinik.example.com":            "https://klinik.example.com",
		" https://a.example.com/login ": "https://a.example.com",
		"http://localhost:3000":         "http://localhost:3000",
		"http://a.example.com":          "",
		"":                              "",
	} {
		if got, err := parseServer(in); got != want || (err != nil) != (want == "") {
			t.Errorf("parseServer(%q) = %q, %v", in, got, err)
		}
	}
}

// server stands in for DentaSphere and records the names of the films it got.
type server struct {
	*httptest.Server
	status int
	films  []string
}

func newServer(t *testing.T) *server {
	s := &server{status: http.StatusCreated}
	mux := http.NewServeMux()
	mux.HandleFunc("POST /api/agent/pair", func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusCreated)
		io.WriteString(w, `{"key":"gizli","clinicName":"Test Kliniği"}`)
	})
	mux.HandleFunc("POST /api/agent/images", func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("Authorization") != "Bearer gizli" {
			t.Error("missing key")
		}
		if _, part, err := r.FormFile("file"); err != nil || part.Header.Get("Content-Type") != "image/png" {
			t.Errorf("the server needs the film with its type: %v", err)
		}
		w.WriteHeader(s.status)
		if s.status == http.StatusCreated {
			s.films = append(s.films, r.FormValue("fileName"))
		}
	})
	s.Server = httptest.NewServer(mux)
	t.Cleanup(s.Close)
	return s
}

func write(t *testing.T, path string, data []byte) {
	t.Helper()
	if err := os.MkdirAll(filepath.Dir(path), 0o700); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, data, 0o600); err != nil {
		t.Fatal(err)
	}
}

func TestScan(t *testing.T) {
	ctx := context.Background()
	srv := newServer(t)
	store, folder := Store{t.TempDir()}, t.TempDir()
	film := pngOf(t, gray(5, 5))
	write(t, filepath.Join(folder, "eski.png"), film)
	if n, err := markExisting(store, "1", folder); n != 1 || err != nil {
		t.Fatal(n, err)
	}
	start := func() *watcher {
		seen, err := store.loadSeen("1")
		if err != nil {
			t.Fatal(err)
		}
		return &watcher{store: store, id: "1", client: newClient(srv.URL, "gizli"), folder: folder, seen: seen}
	}
	expect := func(step string, want ...string) {
		t.Helper()
		if strings.Join(srv.films, ",") != strings.Join(want, ",") {
			t.Fatalf("%s: sent %v, want %v", step, srv.films, want)
		}
	}

	w := start()
	path := filepath.Join(folder, "Ayşe 10248", "pano.png")
	write(t, path, film[:10])
	write(t, filepath.Join(folder, "not.txt"), []byte("x"))
	w.scan(ctx)
	expect("first sight")
	write(t, path, film) // still being written: the size changed
	w.scan(ctx)
	expect("changed since the last scan")

	srv.status = http.StatusBadGateway
	if err := w.scan(ctx); err == nil {
		t.Fatal("a server error must be reported")
	}
	srv.status = http.StatusCreated
	w.scan(ctx)
	expect("after the server is back", "Ayşe 10248/pano.png")
	w.scan(ctx)
	w = start()
	w.scan(ctx)
	w.scan(ctx)
	expect("sent once, also after a restart", "Ayşe 10248/pano.png")

	// A film the server refuses for good must not block the next one.
	srv.status = http.StatusBadRequest
	write(t, filepath.Join(folder, "a.png"), film)
	w.scan(ctx)
	if err := w.scan(ctx); err != nil {
		t.Fatal(err)
	}
	srv.status = http.StatusCreated
	write(t, filepath.Join(folder, "b.png"), film)
	w.scan(ctx)
	w.scan(ctx)
	expect("refused film skipped", "Ayşe 10248/pano.png", "b.png")

	srv.status = http.StatusUnauthorized
	write(t, filepath.Join(folder, "c.png"), film)
	w.scan(ctx)
	if err := w.scan(ctx); !errors.Is(err, errRevoked) {
		t.Fatalf("got %v", err)
	}

	if got, _ := os.ReadFile(path); !bytes.Equal(got, film) {
		t.Fatal("the clinic's file was changed")
	}
	if state, err := os.ReadFile(store.seenPath("1")); err != nil || bytes.Contains(state, []byte("pano")) {
		t.Fatal("file names must not be kept")
	}
}

func TestSetupStoresTheKeyAndSkipsOldFilms(t *testing.T) {
	srv := newServer(t)
	store, folder := Store{t.TempDir()}, t.TempDir()
	write(t, filepath.Join(folder, "eski.png"), []byte("x"))
	in := bufio.NewScanner(strings.NewReader(srv.URL + "\n\"" + folder + "\"\nABCDE-FGHJK\n"))
	if err := pairAndSave(context.Background(), store, in, io.Discard); err != nil {
		t.Fatal(err)
	}
	cfg, err := store.loadConfig()
	if err != nil || cfg.Clinic != "Test Kliniği" || cfg.Folder != folder {
		t.Fatalf("%+v %v", cfg, err)
	}
	if key, err := unprotect(cfg.Key); err != nil || string(key) != "gizli" {
		t.Fatalf("%q %v", key, err)
	}
	if seen, _ := store.loadSeen(cfg.ID); len(seen) != 1 {
		t.Fatal("old films must be marked")
	}
	if err := store.clear(); err != nil {
		t.Fatal(err)
	}
	if err := watch(context.Background(), store); err == nil {
		t.Fatal("must not run without settings")
	}
}
