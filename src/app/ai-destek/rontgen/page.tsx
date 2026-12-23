import type { Metadata } from "next";
import { notFound } from "next/navigation";
import XrayAnalysis from "@/components/ai/XrayAnalysis";
import { SHOW_SIMULATIONS } from "@/lib/app-mode";

export const metadata: Metadata = { title: "Röntgen Analizi | DentaSphere" };

export default function XrayAnalysisPage() {
  if (!SHOW_SIMULATIONS) notFound();
  return <XrayAnalysis />;
}
