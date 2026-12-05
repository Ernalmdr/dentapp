import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { notFound } from "@/lib/server/api";
import { getInvitationPreview } from "@/lib/server/team";

// Public: the invitation page is opened before the invitee has an account.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const preview = await getInvitationPreview((await params).id);
    return preview ? NextResponse.json(preview) : notFound();
  } catch (err) {
    unstable_rethrow(err);
    console.error(err);
    return NextResponse.json({ error: "Sunucu hatası." }, { status: 500 });
  }
}
