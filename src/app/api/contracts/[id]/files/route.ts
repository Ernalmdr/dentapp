import { signedFileUpload } from "@/lib/server/signed-files";

export const POST = signedFileUpload("contract");
