import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AiChat from "@/components/ai/AiChat";
import { SHOW_SIMULATIONS } from "@/lib/app-mode";

export const metadata: Metadata = { title: "AI Destek | DentaSphere" };

export default function AiSupportPage() {
  if (!SHOW_SIMULATIONS) notFound();
  return <AiChat />;
}
