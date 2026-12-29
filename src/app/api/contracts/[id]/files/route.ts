import { signedFileUpload } from "@/lib/server/signed-file-routes";

export const POST = signedFileUpload("contract");
