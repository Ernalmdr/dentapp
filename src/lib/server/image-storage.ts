import "server-only";
import { del, get, put } from "@vercel/blob";

// Thin wrapper over the private Vercel Blob store, so the rest of the app
// does not depend on the SDK. On Vercel the SDK authenticates with OIDC
// (BLOB_STORE_ID is added when the store is connected); elsewhere it reads
// BLOB_READ_WRITE_TOKEN.

export async function saveFile(pathname: string, body: Blob | Buffer, contentType: string): Promise<void> {
  await put(pathname, body, { access: "private", contentType, addRandomSuffix: false });
}

/** Streams a stored file; `null` when it is missing. `notModified` answers a matching If-None-Match. */
export async function readFile(pathname: string, ifNoneMatch?: string) {
  const result = await get(pathname, { access: "private", ifNoneMatch });
  if (!result) return null;
  if (result.statusCode === 304) return { notModified: true as const, etag: result.blob.etag };
  return { notModified: false as const, etag: result.blob.etag, contentType: result.blob.contentType, stream: result.stream };
}

/** Deletes files; a failure is logged, not thrown, because the database row is already gone. */
export async function deleteFiles(pathnames: string[]): Promise<void> {
  if (pathnames.length === 0) return;
  await del(pathnames).catch((err) => console.error("Blob silinemedi:", pathnames, err));
}
