"use client";

import { useState } from "react";
import Link from "next/link";
import { History, Settings } from "lucide-react";
import BannerHeader from "@/components/layout/BannerHeader";
import { softButton } from "@/components/ui/button-styles";
import { SAMPLE_CONVERSATIONS, startConversation, type ChatMessage } from "@/lib/ai-demo";
import { useClinicAssistant } from "@/lib/clinic-assistant";
import { usePatients } from "@/lib/patients-client";
import { cn } from "@/lib/utils";
import Composer from "./Composer";
import ContextPanel from "./ContextPanel";
import ConversationList from "./ConversationList";
import MessageList from "./MessageList";
import Welcome from "./Welcome";

/** AI Destek: the conversation list, the open conversation and its context. Nothing is saved. */
export default function AiChat() {
  const { patients } = usePatients();
  const [conversations, setConversations] = useState(SAMPLE_CONVERSATIONS);
  const [activeId, setActiveId] = useState<string | null>(null);
  /** The patient picked before the first message of a new conversation. */
  const [draftHsNo, setDraftHsNo] = useState<string>();
  /** On narrow screens the list opens with the "Geçmiş" button. */
  const [listOpen, setListOpen] = useState(false);

  /** The conversation whose answer is being worked out. */
  const [waitingId, setWaitingId] = useState<string | null>(null);
  const answer = useClinicAssistant(patients);

  const active = conversations.find((c) => c.id === activeId);
  const hsNo = active ? active.hsNo : draftHsNo;
  const patient = hsNo ? patients.find((p) => p.hsNo === hsNo) : undefined;

  const open = (id: string | null) => {
    setActiveId(id);
    setDraftHsNo(undefined);
    setListOpen(false);
  };

  const addMessage = (id: string, message: ChatMessage) =>
    setConversations((list) => list.map((c) => (c.id === id ? { ...c, messages: [...c.messages, message] } : c)));

  const pickPatient = (patientId: string) => {
    const picked = patients.find((p) => p.id === patientId)?.hsNo;
    if (active) setConversations((list) => list.map((c) => (c.id === active.id ? { ...c, hsNo: picked } : c)));
    else setDraftHsNo(picked);
  };

  const send = async (text: string) => {
    let id = active?.id;
    if (id) addMessage(id, { role: "user", text });
    else {
      const created = startConversation(crypto.randomUUID(), text, draftHsNo);
      id = created.id;
      setConversations((list) => [created, ...list]);
      open(id);
    }
    setWaitingId(id);
    const blocks = await answer(text, patient?.id);
    addMessage(id, { role: "assistant", blocks, live: true });
    setWaitingId(null);
  };

  const composer = (
    <Composer
      key={activeId}
      placeholder={active ? "Devam edin..." : "Bir soru sorun veya bir görev verin..."}
      patientId={patient?.id ?? ""}
      onPatientChange={pickPatient}
      onSend={send}
      disabled={waitingId !== null}
    />
  );

  return (
    <div>
      <BannerHeader
        title="AI Destek"
        description="Randevu, alacak, stok ve hasta sorularınızı yazın, yanıtı kliniğinizin kayıtlarından alın. Hazır sohbetler ve röntgen analizi örnektir."
        breadcrumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "AI Destek" }]}
        actions={
          <>
            <button type="button" onClick={() => setListOpen((v) => !v)} aria-expanded={listOpen} className={cn(softButton, "lg:hidden")}>
              <History className="h-4 w-4" />
              Geçmiş
            </button>
            <Link href="/ayarlar?tab=ai" className={softButton}>
              <Settings className="h-4 w-4" />
              AI Ayarları
            </Link>
          </>
        }
      />

      <div
        className={cn(
          "grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[260px_minmax(0,1fr)]",
          active && "xl:grid-cols-[260px_minmax(0,1fr)_270px]"
        )}
      >
        <ConversationList
          conversations={conversations}
          activeId={activeId}
          onSelect={open}
          onNew={() => open(null)}
          className={cn(!listOpen && "max-lg:hidden")}
        />

        <section className="rounded-2xl border border-neutral-border bg-neutral-surface p-4 shadow-2xs md:p-5">
          {active ? (
            <>
              <h2 className="border-b border-neutral-border pb-4 font-serif text-xl text-text-primary">{active.title}</h2>
              <div className="py-5">
                <MessageList messages={active.messages} patient={patient} waiting={waitingId === active.id} />
              </div>
            </>
          ) : (
            <Welcome onOpen={open} onAsk={send} />
          )}
          {composer}
        </section>

        {active && (
          <div className="lg:col-start-2 xl:col-start-auto">
            <ContextPanel patient={patient} sources={active.sources} onOpen={open} />
          </div>
        )}
      </div>
    </div>
  );
}
