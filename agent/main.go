// DentaSphere bağlantı ajanı: sends the films an X-ray program exports to a folder to the clinic's DentaSphere.
//
//	dentasphere-ajan          setup, or the status when already set up
//	dentasphere-ajan izle     background process, started at sign-in
package main

import (
	"bufio"
	"context"
	"errors"
	"fmt"
	"io"
	"log"
	"os"
	"path/filepath"
	"strings"
)

const maxLog = 1 << 20

func main() {
	base, err := os.UserCacheDir() // %LocalAppData% on Windows
	if err != nil {
		log.Fatal(err)
	}
	store := Store{filepath.Join(base, "DentaSphere")}

	if len(os.Args) > 1 && os.Args[1] == "izle" {
		background(store)
		return
	}
	openConsole()
	in := bufio.NewScanner(os.Stdin)
	if err := menu(context.Background(), store, in, os.Stdout); err != nil {
		fmt.Printf("\nHata: %v\n", err)
	}
	fmt.Print("\nPencereyi kapatmak için Enter'a basınız.")
	in.Scan()
}

func background(store Store) {
	if err := os.MkdirAll(store.Dir, 0o700); err != nil {
		return
	}
	logPath := store.path("ajan.log")
	if info, err := os.Stat(logPath); err == nil && info.Size() > maxLog {
		os.Rename(logPath, logPath+".eski")
	}
	if file, err := os.OpenFile(logPath, os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0o600); err == nil {
		defer file.Close()
		log.SetOutput(file)
	}
	if !onlyInstance() {
		return
	}
	if err := watch(context.Background(), store); err != nil {
		log.Printf("Ajan durdu: %v", err)
	}
}

// menu is the window that opens on a double click.
func menu(ctx context.Context, store Store, in *bufio.Scanner, out io.Writer) error {
	fmt.Fprint(out, "DentaSphere Röntgen Bağlantı Ajanı\n\n")
	if cfg, err := store.loadConfig(); err == nil {
		fmt.Fprintf(out, "Klinik:  %s\nSunucu:  %s\nKlasör:  %s\nKayıtlar: %s\n\n", cfg.Clinic, cfg.Server, cfg.Folder, store.path("ajan.log"))
		switch ask(in, out, "Yeniden kurmak için 1, kaldırmak için 2, çıkmak için Enter: ") {
		case "1":
		case "2":
			if err := errors.Join(store.clear(), uninstall(store)); err != nil {
				return err
			}
			fmt.Fprintln(out, "Ajan kaldırıldı. DentaSphere'de Ayarlar > Röntgen Bağlantısı'ndan da bağlantıyı kesiniz.")
			return nil
		default:
			return nil
		}
	}
	return setup(ctx, store, in, out)
}

func setup(ctx context.Context, store Store, in *bufio.Scanner, out io.Writer) error {
	if err := pairAndSave(ctx, store, in, out); err != nil {
		return err
	}
	return install(store)
}

func pairAndSave(ctx context.Context, store Store, in *bufio.Scanner, out io.Writer) error {
	server, err := parseServer(ask(in, out, "Sunucu adresi (ör. klinik.dentasphere.com): "))
	if err != nil {
		return err
	}
	// Pasting or dropping a folder into the window can add quotes around it.
	folder := strings.Trim(ask(in, out, "Röntgen programının filmleri aktardığı klasör (bu pencereye sürükleyebilirsiniz): "), `"' `)
	if info, err := os.Stat(folder); err != nil || !info.IsDir() || !filepath.IsAbs(folder) {
		return errors.New("bu klasör bulunamadı")
	}
	code := ask(in, out, "Bağlantı kodu (DentaSphere > Ayarlar > Röntgen Bağlantısı): ")

	computer, _ := os.Hostname()
	paired, err := newClient(server, "").pair(ctx, code, computer)
	if err != nil {
		return err
	}
	key, err := protect([]byte(paired.Key))
	if err != nil {
		return err
	}
	if err := store.clear(); err != nil {
		return err
	}
	id := newID()
	existing, err := markExisting(store, id, folder)
	if err != nil {
		return err
	}
	if err := store.saveConfig(Config{ID: id, Server: server, Clinic: paired.Clinic, Folder: folder, Key: key}); err != nil {
		return err
	}
	fmt.Fprintf(out, "\n%s kliniğine bağlandı. Bu klasöre bundan sonra düşen filmler gönderilir.\n", paired.Clinic)
	if existing > 0 {
		fmt.Fprintf(out, "Klasörde önceden bulunan %d film gönderilmeyecek.\n", existing)
	}
	return nil
}

func ask(in *bufio.Scanner, out io.Writer, question string) string {
	fmt.Fprint(out, question)
	in.Scan()
	return strings.TrimSpace(in.Text())
}
