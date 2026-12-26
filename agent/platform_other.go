//go:build !windows

package main

import "fmt"

// The agent is for Windows. On other systems it only runs for development:
// the key is not encrypted and `izle` is started by hand.

func openConsole() {}

func protect(data []byte) ([]byte, error)   { return data, nil }
func unprotect(data []byte) ([]byte, error) { return data, nil }

func onlyInstance() bool { return true }

func install(Store) error {
	fmt.Println("Windows dışında arka planda başlatılmaz: `dentasphere-ajan izle` ile çalıştırınız.")
	return nil
}

func uninstall(Store) error { return nil }
