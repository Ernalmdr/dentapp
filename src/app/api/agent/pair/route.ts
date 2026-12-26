import { NextResponse } from "next/server";
import { withErrors } from "@/lib/server/api";
import { pairAgent, pairInput } from "@/lib/server/xray-agents";

// Public: the one-time code (about 49 random bits, valid for minutes) is the only key.
export const POST = withErrors(async (req) => {
  const paired = await pairAgent(pairInput.parse(await req.json().catch(() => null)));
  return paired
    ? NextResponse.json(paired, { status: 201 })
    : NextResponse.json({ error: "Kod geçersiz ya da süresi dolmuş. Ayarlar'dan yeni kod alınız." }, { status: 404 });
});
