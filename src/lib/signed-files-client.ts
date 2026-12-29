"use client";

import { api, json } from "./api-client";
import type { SignableType } from "./documents";
import { preparePhoto } from "./photo";

/** A consent form or contract, by its own id. */
export interface SignableRef {
  type: SignableType;
  id: string;
}

const documentUrl = ({ type, id }: SignableRef) => `/api/${type === "consent" ? "consent-forms" : "contracts"}/${id}`;

/** Same-origin address that streams a photo after an access check. */
export const signedFileSrc = (doc: SignableRef, fileId: string) => `${documentUrl(doc)}/files/${fileId}`;

/** Adds a photo of the signed paper; the document becomes signed if it was waiting for a signature. */
export async function uploadSignedFile(doc: SignableRef, photo: File) {
  const form = new FormData();
  form.set("file", await preparePhoto(photo));
  return api<{ id: string }>(`${documentUrl(doc)}/files`, { method: "POST", body: form });
}

export const removeSignedFile = (doc: SignableRef, fileId: string) => api<void>(signedFileSrc(doc, fileId), json("DELETE"));

/** Records a paper signature without a photo. */
export const markDocumentSigned = (doc: SignableRef) =>
  api<unknown>(
    documentUrl(doc),
    json("PATCH", doc.type === "consent" ? { status: "İmzalandı" } : { status: "Yürürlükte", isSignedDigitally: true }),
  );
