/** Saves a blob as a file through the browser's download. */
export function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: fileName });
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Downloads an API file response under the name its Content-Disposition gives.
 * Returns null on success, or the failed response's status and error message.
 */
export async function downloadFromApi(path: string, fallbackName: string): Promise<{ status: number; error: string } | null> {
  const res = await fetch(path);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    return { status: res.status, error: body.error ?? "Dışa aktarılamadı." };
  }
  const name = /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") ?? "")?.[1] ?? fallbackName;
  saveBlob(await res.blob(), name);
  return null;
}
