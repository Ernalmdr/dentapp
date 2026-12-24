import Link from "next/link";
import { Sparkles } from "lucide-react";
import { softButtonSmall } from "@/components/ui/button-styles";
import { QUICK_TASKS } from "@/lib/ai-demo";
import { EXAMPLE_QUESTIONS } from "@/lib/clinic-questions";

const card =
  "flex items-start gap-3.5 rounded-2xl border border-neutral-border bg-neutral-white p-4 text-left shadow-2xs transition-colors hover:border-green-500 cursor-pointer";

interface Props {
  onOpen: (conversationId: string) => void;
  onAsk: (question: string) => void;
}

export default function Welcome({ onOpen, onAsk }: Props) {
  return (
    <div className="mx-auto max-w-3xl py-6 md:py-10">
      <div className="text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-green-800 text-white">
          <Sparkles className="h-6 w-6" />
        </span>
        <h2 className="mt-5 font-serif text-2xl text-text-primary md:text-3xl">Bugün size nasıl yardımcı olabilirim?</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-text-secondary">
          Randevu, alacak, stok ve hasta sorularının yanıtı kliniğinizin kayıtlarından gelir. Aşağıdaki kartlar örnek yanıt gösterir.
        </p>
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {EXAMPLE_QUESTIONS.map((question) => (
          <button key={question} type="button" onClick={() => onAsk(question)} className={softButtonSmall}>
            {question}
          </button>
        ))}
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {QUICK_TASKS.map(({ title, description, icon: Icon, target }) => {
          const content = (
            <>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-status-success-bg text-status-success-text">
                <Icon className="h-4.5 w-4.5" />
              </span>
              <span>
                <span className="block text-sm font-semibold text-text-primary">{title}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-text-secondary">{description}</span>
              </span>
            </>
          );
          return "href" in target ? (
            <Link key={title} href={target.href} className={card}>
              {content}
            </Link>
          ) : (
            <button key={title} type="button" onClick={() => onOpen(target.conversationId)} className={card}>
              {content}
            </button>
          );
        })}
      </div>
    </div>
  );
}
