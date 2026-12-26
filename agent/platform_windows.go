package main

import (
	"errors"
	"io/fs"
	"os"
	"os/exec"
	"runtime"
	"syscall"
	"unsafe"

	"golang.org/x/sys/windows"
	"golang.org/x/sys/windows/registry"
)

const (
	exeName = "dentasphere-ajan.exe"
	runKey  = `Software\Microsoft\Windows\CurrentVersion\Run`
	runName = "DentaSphere Ajan"
)

// openConsole gives the setup a window. The program is built without one, so
// that the background process stays invisible.
func openConsole() {
	windows.NewLazySystemDLL("kernel32.dll").NewProc("AllocConsole").Call()
	if in, err := os.OpenFile("CONIN$", os.O_RDWR, 0); err == nil {
		os.Stdin = in
	}
	if out, err := os.OpenFile("CONOUT$", os.O_RDWR, 0); err == nil {
		os.Stdout = out
	}
}

// protect encrypts the key with DPAPI: only this Windows user on this computer can read it.
func protect(data []byte) ([]byte, error) {
	in, out := blob(data), windows.DataBlob{}
	if err := windows.CryptProtectData(&in, nil, nil, 0, nil, windows.CRYPTPROTECT_UI_FORBIDDEN, &out); err != nil {
		return nil, err
	}
	return takeBlob(out), nil
}

func unprotect(data []byte) ([]byte, error) {
	in, out := blob(data), windows.DataBlob{}
	if err := windows.CryptUnprotectData(&in, nil, nil, 0, nil, windows.CRYPTPROTECT_UI_FORBIDDEN, &out); err != nil {
		return nil, err
	}
	return takeBlob(out), nil
}

func blob(data []byte) windows.DataBlob {
	if len(data) == 0 {
		return windows.DataBlob{}
	}
	return windows.DataBlob{Size: uint32(len(data)), Data: &data[0]}
}

func takeBlob(b windows.DataBlob) []byte {
	defer windows.LocalFree(windows.Handle(unsafe.Pointer(b.Data)))
	return append([]byte(nil), unsafe.Slice(b.Data, b.Size)...)
}

// onlyInstance waits for the process of an earlier setup to stop, and reports false if one keeps running.
func onlyInstance() bool {
	name, err := windows.UTF16PtrFromString(`Local\DentaSphereAjan`)
	if err != nil {
		return false
	}
	// The mutex belongs to the thread and is released when the process ends.
	runtime.LockOSThread()
	handle, err := windows.CreateMutex(nil, false, name)
	if handle == 0 || (err != nil && !errors.Is(err, windows.ERROR_ALREADY_EXISTS)) {
		return false
	}
	// The old process looks at its settings at least every maxWait.
	event, err := windows.WaitForSingleObject(handle, uint32((maxWait + scanEvery).Milliseconds()))
	return err == nil && (event == windows.WAIT_OBJECT_0 || event == windows.WAIT_ABANDONED)
}

// install copies the program into the agent's folder, starts it, and has Windows start it at every sign-in.
func install(store Store) error {
	target := store.path(exeName)
	if err := copySelf(target); err != nil {
		return err
	}
	key, _, err := registry.CreateKey(registry.CURRENT_USER, runKey, registry.SET_VALUE)
	if err != nil {
		return err
	}
	defer key.Close()
	if err := key.SetStringValue(runName, `"`+target+`" izle`); err != nil {
		return err
	}
	cmd := exec.Command(target, "izle")
	cmd.SysProcAttr = &syscall.SysProcAttr{CreationFlags: windows.DETACHED_PROCESS | windows.CREATE_NEW_PROCESS_GROUP}
	return cmd.Start()
}

func copySelf(target string) error {
	self, err := os.Executable()
	if err != nil {
		return err
	}
	selfInfo, err := os.Stat(self)
	if err != nil {
		return err
	}
	if info, err := os.Stat(target); err == nil {
		if os.SameFile(selfInfo, info) {
			return nil
		}
		// A running program cannot be overwritten, but it can be renamed.
		old := target + ".eski"
		os.Remove(old)
		if err := os.Rename(target, old); err != nil {
			return err
		}
	}
	data, err := os.ReadFile(self)
	if err != nil {
		return err
	}
	return os.WriteFile(target, data, 0o700)
}

func uninstall(store Store) error {
	// The program file stays when it is still running; it does nothing without its settings.
	os.Remove(store.path(exeName))
	key, err := registry.OpenKey(registry.CURRENT_USER, runKey, registry.SET_VALUE)
	if err != nil {
		return err
	}
	defer key.Close()
	if err := key.DeleteValue(runName); err != nil && !errors.Is(err, fs.ErrNotExist) {
		return err
	}
	return nil
}
