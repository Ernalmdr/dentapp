package main

import (
	"bytes"
	"errors"
	"fmt"
	"image"
	"image/draw"
	"image/jpeg"
	"image/png"
	"path/filepath"
	"strings"

	"golang.org/x/image/bmp"
	"golang.org/x/image/tiff"
)

const (
	// maxUpload is the server's file limit (MAX_IMAGE_BYTES in src/lib/images.ts).
	maxUpload = 4 << 20
	// maxSource and maxPixels keep a broken or hostile file from filling the memory.
	maxSource = 100 << 20
	maxPixels = 100_000_000
)

var errUnsupported = errors.New("desteklenmeyen dosya")

func isFilm(path string) bool {
	switch strings.ToLower(filepath.Ext(path)) {
	case ".jpg", ".jpeg", ".png", ".bmp", ".tif", ".tiff":
		return true
	}
	return false
}

type codec struct {
	config func([]byte) (image.Config, error)
	decode func([]byte) (image.Image, error)
}

func codecOf(data []byte) (c codec, webReady bool, err error) {
	switch {
	case bytes.HasPrefix(data, []byte("\xff\xd8\xff")):
		return codec{
			func(b []byte) (image.Config, error) { return jpeg.DecodeConfig(bytes.NewReader(b)) },
			func(b []byte) (image.Image, error) { return jpeg.Decode(bytes.NewReader(b)) },
		}, true, nil
	case bytes.HasPrefix(data, []byte("\x89PNG\r\n\x1a\n")):
		return codec{
			func(b []byte) (image.Config, error) { return png.DecodeConfig(bytes.NewReader(b)) },
			func(b []byte) (image.Image, error) { return png.Decode(bytes.NewReader(b)) },
		}, true, nil
	case bytes.HasPrefix(data, []byte("BM")):
		return codec{
			func(b []byte) (image.Config, error) { return bmp.DecodeConfig(bytes.NewReader(b)) },
			func(b []byte) (image.Image, error) { return bmp.Decode(bytes.NewReader(b)) },
		}, false, nil
	case bytes.HasPrefix(data, []byte("II*\x00")), bytes.HasPrefix(data, []byte("MM\x00*")):
		return codec{
			func(b []byte) (image.Config, error) { return tiff.DecodeConfig(bytes.NewReader(b)) },
			func(b []byte) (image.Image, error) { return tiff.Decode(bytes.NewReader(b)) },
		}, false, nil
	}
	return codec{}, false, errUnsupported
}

// forUpload returns the film in a format the browser shows and the server accepts.
// JPEG and PNG go as they are, BMP and TIFF as PNG without loss. Only a film over
// maxUpload is compressed, as JPEG at the best quality that fits.
func forUpload(data []byte) ([]byte, error) {
	c, webReady, err := codecOf(data)
	if err != nil {
		return nil, err
	}
	if webReady && len(data) <= maxUpload {
		return data, nil
	}
	cfg, err := c.config(data)
	if err != nil {
		return nil, fmt.Errorf("%w: %v", errUnsupported, err)
	}
	if cfg.Width <= 0 || cfg.Height <= 0 || cfg.Width > maxPixels/cfg.Height {
		return nil, fmt.Errorf("%w: görüntü çok büyük", errUnsupported)
	}
	img, err := c.decode(data)
	if err != nil {
		return nil, fmt.Errorf("%w: %v", errUnsupported, err)
	}
	if !webReady {
		var out bytes.Buffer
		if err := png.Encode(&out, img); err != nil {
			return nil, err
		}
		if out.Len() <= maxUpload {
			return out.Bytes(), nil
		}
	}
	return compress(img)
}

func compress(img image.Image) ([]byte, error) {
	// JPEG has no 16-bit or see-through pixels. Films are mostly gray, which also packs smaller.
	var flat draw.Image = image.NewRGBA(img.Bounds())
	if _, gray := img.(*image.Gray16); gray {
		flat = image.NewGray(img.Bounds())
	}
	if _, gray := img.(*image.Gray); !gray {
		draw.Draw(flat, flat.Bounds(), image.White, image.Point{}, draw.Src)
		draw.Draw(flat, flat.Bounds(), img, img.Bounds().Min, draw.Over)
		img = flat
	}
	for quality := 95; quality >= 75; quality -= 5 {
		var out bytes.Buffer
		if err := jpeg.Encode(&out, img, &jpeg.Options{Quality: quality}); err != nil {
			return nil, err
		}
		if out.Len() <= maxUpload {
			return out.Bytes(), nil
		}
	}
	return nil, fmt.Errorf("%w: 4 MB'a sığmıyor", errUnsupported)
}
