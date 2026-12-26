package main

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"io/fs"
	"log"
	"os"
	"path/filepath"
	"time"
)

const (
	scanEvery = 10 * time.Second
	pingEvery = time.Hour
	maxWait   = 5 * time.Minute
)

type film struct {
	path  string
	size  int64
	mtime time.Time
}

// fileKey identifies a version of a file without keeping its name, which often holds the patient's name.
func (f film) fileKey() string {
	sum := sha256.Sum256(fmt.Appendf(nil, "%s|%d|%d", f.path, f.size, f.mtime.UnixNano()))
	return hex.EncodeToString(sum[:])
}

// listFilms finds every film under the folder. Subfolders that cannot be read are skipped.
func listFilms(folder string) ([]film, error) {
	var films []film
	err := filepath.WalkDir(folder, func(path string, d fs.DirEntry, err error) error {
		if err != nil {
			if path == folder {
				return err
			}
			return nil
		}
		if !d.Type().IsRegular() || !isFilm(path) {
			return nil
		}
		if info, err := d.Info(); err == nil && info.Size() > 0 {
			films = append(films, film{path, info.Size(), info.ModTime()})
		}
		return nil
	})
	return films, err
}

// markExisting makes the agent leave the films that were there before the setup alone.
func markExisting(store Store, id, folder string) (int, error) {
	films, err := listFilms(folder)
	if err != nil {
		return 0, err
	}
	seen := make(map[string]bool, len(films))
	for _, f := range films {
		seen[f.fileKey()] = true
	}
	return len(films), store.saveSeen(id, seen)
}

type watcher struct {
	store  Store
	id     string
	client *Client
	folder string
	seen   map[string]bool
	// waiting holds the unsent files of the last scan. A file is sent only when
	// it did not change between two scans, so a film still being written is left alone.
	waiting map[string]bool
}

// scan sends the new, finished films. It never changes or removes a file in the folder.
func (w *watcher) scan(ctx context.Context) error {
	films, err := listFilms(w.folder)
	if err != nil {
		return fmt.Errorf("klasör okunamadı: %w", withoutPath(err))
	}
	waiting := map[string]bool{}
	var failed error
	for _, f := range films {
		key := f.fileKey()
		if w.seen[key] {
			continue
		}
		waiting[key] = true
		if !w.waiting[key] || failed != nil {
			continue
		}
		err := w.send(ctx, f)
		if errors.Is(err, errRejected) || errors.Is(err, errUnsupported) {
			log.Printf("Film atlandı: %v", err)
		} else if err != nil {
			// The server or the network, or a file that is still locked: try again later.
			failed = err
			continue
		} else {
			log.Print("Film gönderildi.")
		}
		w.seen[key] = true
		delete(waiting, key)
		if err := w.store.saveSeen(w.id, w.seen); err != nil {
			return withoutPath(err)
		}
	}
	w.waiting = waiting
	return failed
}

func (w *watcher) send(ctx context.Context, f film) error {
	if f.size > maxSource {
		return fmt.Errorf("%w: dosya 100 MB'tan büyük", errUnsupported)
	}
	data, err := os.ReadFile(f.path)
	if err != nil {
		return withoutPath(err)
	}
	upload, err := forUpload(data)
	if err != nil {
		return err
	}
	name, err := filepath.Rel(w.folder, f.path)
	if err != nil {
		name = filepath.Base(f.path)
	}
	return w.client.upload(ctx, filepath.ToSlash(name), f.mtime, upload)
}

// withoutPath drops the file name from an error, so that no patient name reaches the log.
func withoutPath(err error) error {
	var pathErr *fs.PathError
	if errors.As(err, &pathErr) {
		return pathErr.Err
	}
	return err
}

// watch runs until the setup is changed or removed, or the clinic disconnects this computer.
func watch(ctx context.Context, store Store) error {
	cfg, err := store.loadConfig()
	if err != nil {
		return err
	}
	key, err := unprotect(cfg.Key)
	if err != nil {
		return fmt.Errorf("anahtar okunamadı: %w", err)
	}
	seen, err := store.loadSeen(cfg.ID)
	if err != nil {
		return err
	}
	w := &watcher{store: store, id: cfg.ID, client: newClient(cfg.Server, string(key)), folder: cfg.Folder, seen: seen}
	log.Print("Ajan başladı.")

	var lastPing time.Time
	wait := scanEvery
	for {
		if now, err := store.loadConfig(); err != nil || now.ID != cfg.ID {
			log.Print("Kurulum değişti, ajan duruyor.")
			return nil
		}
		err := w.scan(ctx)
		if err == nil && time.Since(lastPing) >= pingEvery {
			if err = w.client.ping(ctx); err == nil {
				lastPing = time.Now()
			}
		}
		switch {
		case errors.Is(err, errRevoked):
			return err
		case err != nil:
			log.Printf("Yeniden denenecek: %v", err)
			wait = min(wait*2, maxWait)
		default:
			wait = scanEvery
		}
		select {
		case <-ctx.Done():
			return nil
		case <-time.After(wait):
		}
	}
}
