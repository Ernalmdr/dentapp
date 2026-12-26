package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"net/textproto"
	"time"
)

var (
	// errRevoked: the clinic removed this computer in Ayarlar.
	errRevoked = errors.New("bu bilgisayarın bağlantısı kaldırılmış")
	// errRejected: sending the same film again would not help.
	errRejected = errors.New("sunucu filmi kabul etmedi")
)

// Client talks to the DentaSphere server (src/app/api/agent).
type Client struct {
	server, key string
	http        *http.Client
}

func newClient(server, key string) *Client {
	return &Client{server, key, &http.Client{
		Timeout: 2 * time.Minute,
		// Films and the key go only to the address that was typed in.
		CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse },
	}}
}

type pairing struct {
	Key    string `json:"key"`
	Clinic string `json:"clinicName"`
}

// pair exchanges the one-time code for this computer's own key.
func (c *Client) pair(ctx context.Context, code, computer string) (pairing, error) {
	var p pairing
	body, err := json.Marshal(map[string]string{"code": code, "name": computer})
	if err != nil {
		return p, err
	}
	data, err := c.send(ctx, "POST", "/api/agent/pair", "application/json", bytes.NewReader(body))
	if err != nil {
		return p, err
	}
	if json.Unmarshal(data, &p) != nil || p.Key == "" {
		return p, errors.New("bu adreste DentaSphere bulunamadı")
	}
	return p, nil
}

// ping shows the clinic that this computer is on.
func (c *Client) ping(ctx context.Context) error {
	_, err := c.send(ctx, "GET", "/api/agent", "", nil)
	return err
}

func (c *Client) upload(ctx context.Context, name string, takenAt time.Time, film []byte) error {
	var body bytes.Buffer
	form := multipart.NewWriter(&body)
	// Writing to a bytes.Buffer cannot fail.
	form.WriteField("fileName", name)
	form.WriteField("takenAt", takenAt.Local().Format(time.DateOnly))
	part, _ := form.CreatePart(textproto.MIMEHeader{
		"Content-Disposition": {`form-data; name="file"; filename="film"`},
		"Content-Type":        {http.DetectContentType(film)},
	})
	part.Write(film)
	form.Close()
	_, err := c.send(ctx, "POST", "/api/agent/images", form.FormDataContentType(), &body)
	return err
}

func (c *Client) send(ctx context.Context, method, path, contentType string, body io.Reader) ([]byte, error) {
	req, err := http.NewRequestWithContext(ctx, method, c.server+path, body)
	if err != nil {
		return nil, err
	}
	if contentType != "" {
		req.Header.Set("Content-Type", contentType)
	}
	if c.key != "" {
		req.Header.Set("Authorization", "Bearer "+c.key)
	}
	res, err := c.http.Do(req)
	if err != nil {
		return nil, fmt.Errorf("sunucuya ulaşılamadı: %w", err)
	}
	defer res.Body.Close()
	data, err := io.ReadAll(io.LimitReader(res.Body, 1<<20))
	if err != nil {
		return nil, err
	}
	if res.StatusCode >= 200 && res.StatusCode < 300 {
		return data, nil
	}

	var answer struct {
		Error string `json:"error"`
	}
	json.Unmarshal(data, &answer)
	if answer.Error == "" {
		answer.Error = fmt.Sprintf("sunucu %d yanıtı verdi", res.StatusCode)
	}
	switch res.StatusCode {
	case http.StatusUnauthorized:
		return nil, fmt.Errorf("%w: %s", errRevoked, answer.Error)
	case http.StatusBadRequest, http.StatusRequestEntityTooLarge, http.StatusUnsupportedMediaType:
		return nil, fmt.Errorf("%w: %s", errRejected, answer.Error)
	}
	return nil, errors.New(answer.Error)
}
