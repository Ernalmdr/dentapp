import type { ReactNode } from "react";
import { ALLERGY_KINDS, DISEASES } from "@/lib/anamnesis";
import type { HealthFormAnswers } from "@/lib/health-form";
import { Chips, Options, Rows, bigInput } from "@/legacy-phone/components/health-form/controls";

type Update = (patch: Partial<HealthFormAnswers>) => void;

export interface Screen {
  /** Topic shown above the progress bar; screens of one topic share a step. */
  topic: string;
  title: string;
  hint?: string;
  /** Hidden while false, e.g. details of an answer that is not yes. */
  isShown?: (a: HealthFormAnswers) => boolean;
  isAnswered: (a: HealthFormAnswers) => boolean;
  render: (a: HealthFormAnswers, update: Update) => ReactNode;
}

const UNSURE = { key: "unsure", label: "Bilmiyorum", hint: "Hekimimle konuşmak istiyorum" } as const;
const yesNoUnsure = (yes: string, no: string) => [{ key: "yes", label: "Evet", hint: yes } as const, { key: "no", label: "Hayır", hint: no } as const, UNSURE];

const YES = { key: "yes", label: "Evet" } as const;
const NO = { key: "no", label: "Hayır" } as const;

/** Allergy names in everyday words. */
export const PATIENT_ALLERGY_LABELS: Record<(typeof ALLERGY_KINDS)[number]["key"], string> = {
  penicillin: "Penisilin",
  antibiotic: "Diğer antibiyotik",
  painkiller: "Aspirin / ağrı kesici",
  anesthetic: "Uyuşturma iğnesi",
  latex: "Lateks",
  food: "Besin",
  other: "Diğer",
};

export const PATIENT_DISEASE_LABELS: Record<(typeof DISEASES)[number]["key"], string> = {
  diabetes: "Şeker hastalığı",
  hypertension: "Yüksek tansiyon",
  heartDisease: "Kalp hastalığı",
  bleedingDisorder: "Kanama bozukluğu",
  asthma: "Astım / solunum hastalığı",
  hepatitis: "Hepatit / karaciğer hastalığı",
  epilepsy: "Epilepsi / sinir sistemi hastalığı",
  chronic: "Diğer sürekli hastalık",
};

export const PATIENT_SEVERITY = [
  { key: "mild", label: "Hafif", hint: "Kaşıntı, hafif kızarıklık" },
  { key: "moderate", label: "Orta", hint: "Yaygın döküntü, şişlik" },
  { key: "severe", label: "Ağır", hint: "Nefes darlığı, acil servise gitme" },
] as const;

export const PATIENT_HABITS = [
  { key: "no", label: "Kullanmıyorum" },
  { key: "occasional", label: "Ara sıra" },
  { key: "weekly", label: "Haftada birkaç kez" },
  { key: "daily", label: "Her gün" },
] as const;

const labelled = <K extends string>(labels: Record<K, string>) => (Object.entries(labels) as [K, string][]).map(([key, label]) => ({ key, label }));

const needsAllergyName = (a: HealthFormAnswers) => a.allergyKinds.includes("food") || a.allergyKinds.includes("other");

export const WOMEN_TOPIC = "Kadın Hastaya Özel";

export const SCREENS: Screen[] = [
  {
    topic: "Alerjiler",
    title: "Herhangi bir ilaca, besine veya maddeye alerjiniz var mı?",
    hint: "Örneğin antibiyotik, ağrı kesici, lateks eldiven veya uyuşturma iğnesi.",
    isAnswered: (a) => a.allergy !== null,
    render: (a, update) => <Options label="Alerji" options={yesNoUnsure("Alerjim var", "Bildiğim bir alerjim yok")} value={a.allergy} onChange={(allergy) => update({ allergy })} />,
  },
  {
    topic: "Alerjiler",
    title: "Neye alerjiniz var?",
    hint: "Birden fazla seçebilirsiniz.",
    isShown: (a) => a.allergy === "yes",
    isAnswered: (a) => a.allergyKinds.length > 0,
    render: (a, update) => (
      <>
        <Chips label="Alerjiler" options={labelled(PATIENT_ALLERGY_LABELS)} values={a.allergyKinds} onChange={(allergyKinds) => update({ allergyKinds })} />
        {needsAllergyName(a) && (
          <input
            value={a.allergyName}
            onChange={(e) => update({ allergyName: e.target.value })}
            maxLength={200}
            placeholder="Neye alerjiniz olduğunu yazın"
            aria-label="Neye alerjiniz olduğunu yazın"
            className={bigInput}
          />
        )}
        <h2 className="pt-3 text-xl font-semibold text-text-primary">Tepkiniz ne kadar ciddiydi?</h2>
        <Options label="Tepkinin ciddiyeti" options={PATIENT_SEVERITY} value={a.allergySeverity} onChange={(allergySeverity) => update({ allergySeverity })} />
      </>
    ),
  },
  {
    topic: "Kullandığınız İlaçlar",
    title: "Düzenli kullandığınız bir ilaç var mı?",
    hint: "Örneğin tansiyon, şeker veya tiroid ilacı.",
    isAnswered: (a) => a.medication !== null,
    render: (a, update) => <Options label="Düzenli ilaç" options={yesNoUnsure("İlaç kullanıyorum", "İlaç kullanmıyorum")} value={a.medication} onChange={(medication) => update({ medication })} />,
  },
  {
    topic: "Kullandığınız İlaçlar",
    title: "Hangi ilaçları kullanıyorsunuz?",
    hint: "Adını hatırlamıyorsanız boş bırakın, hekiminize söyleyin.",
    isShown: (a) => a.medication === "yes",
    isAnswered: () => true,
    render: (a, update) => (
      <Rows rows={a.medicationNames} emptyRow="" max={20} addLabel="Bir İlaç Daha Ekle" onChange={(medicationNames) => update({ medicationNames })}>
        {(name, set, i) => <input value={name} onChange={(e) => set(e.target.value)} maxLength={200} placeholder="İlacın adı" aria-label={`${i + 1}. ilacın adı`} className={bigInput} />}
      </Rows>
    ),
  },
  {
    topic: "Kullandığınız İlaçlar",
    title: "Kan sulandırıcı ilaç kullanıyor musunuz?",
    hint: "Örneğin Coumadin, Eliquis, Xarelto, Plavix veya her gün aspirin.",
    isAnswered: (a) => a.bloodThinner !== null,
    render: (a, update) => <Options label="Kan sulandırıcı" options={yesNoUnsure("Kan sulandırıcı kullanıyorum", "Kullanmıyorum")} value={a.bloodThinner} onChange={(bloodThinner) => update({ bloodThinner })} />,
  },
  {
    topic: "Hastalıklar",
    title: "Doktorunuzun söylediği bir hastalığınız var mı?",
    hint: "Örneğin şeker, tansiyon, kalp hastalığı, astım veya hepatit.",
    isAnswered: (a) => a.disease !== null,
    render: (a, update) => <Options label="Hastalık" options={yesNoUnsure("Hastalığım var", "Bildiğim bir hastalığım yok")} value={a.disease} onChange={(disease) => update({ disease })} />,
  },
  {
    topic: "Hastalıklar",
    title: "Hangi hastalıklarınız var?",
    hint: "Birden fazla seçebilirsiniz.",
    isShown: (a) => a.disease === "yes",
    isAnswered: (a) => a.diseases.length > 0,
    render: (a, update) => <Chips label="Hastalıklar" options={labelled(PATIENT_DISEASE_LABELS)} values={a.diseases} onChange={(diseases) => update({ diseases })} />,
  },
  {
    topic: "Ameliyatlar",
    title: "Daha önce ameliyat oldunuz mu?",
    isAnswered: (a) => a.surgery !== null,
    render: (a, update) => <Options label="Ameliyat" options={yesNoUnsure("Ameliyat oldum", "Ameliyat olmadım")} value={a.surgery} onChange={(surgery) => update({ surgery })} />,
  },
  {
    topic: "Ameliyatlar",
    title: "Hangi ameliyatları oldunuz?",
    hint: "Yılını hatırlamıyorsanız boş bırakabilirsiniz.",
    isShown: (a) => a.surgery === "yes",
    isAnswered: () => true,
    render: (a, update) => (
      <Rows rows={a.surgeries} emptyRow={{ name: "", date: "" }} max={10} addLabel="Bir Ameliyat Daha Ekle" onChange={(surgeries) => update({ surgeries })}>
        {(row, set, i) => (
          <>
            <input value={row.name} onChange={(e) => set({ ...row, name: e.target.value })} maxLength={200} placeholder="Örneğin apandisit" aria-label={`${i + 1}. ameliyat`} className={bigInput} />
            <input
              value={row.date}
              onChange={(e) => set({ ...row, date: e.target.value })}
              maxLength={4}
              inputMode="numeric"
              placeholder="Yıl"
              aria-label={`${i + 1}. ameliyatın yılı`}
              className={`${bigInput} max-w-28`}
            />
          </>
        )}
      </Rows>
    ),
  },
  {
    topic: "Alışkanlıklar",
    title: "Sigara kullanıyor musunuz?",
    isAnswered: (a) => a.smoking !== null,
    render: (a, update) => <Options label="Sigara" options={PATIENT_HABITS} value={a.smoking} onChange={(smoking) => update({ smoking })} />,
  },
  {
    topic: "Alışkanlıklar",
    title: "Alkol kullanıyor musunuz?",
    isAnswered: (a) => a.alcohol !== null,
    render: (a, update) => <Options label="Alkol" options={PATIENT_HABITS} value={a.alcohol} onChange={(alcohol) => update({ alcohol })} />,
  },
  {
    topic: WOMEN_TOPIC,
    title: "Şu anda hamile misiniz?",
    hint: "Bu bilgi röntgen ve ilaç seçimi için önemlidir.",
    isAnswered: (a) => a.pregnant !== null && a.breastfeeding !== null,
    render: (a, update) => (
      <>
        <Options inline label="Hamilelik" options={[YES, NO, { key: "unsure", label: "Emin Değilim" }]} value={a.pregnant} onChange={(pregnant) => update({ pregnant })} />
        <h2 className="pt-4 font-serif text-2xl text-text-primary">Bebeğinizi emziriyor musunuz?</h2>
        <Options inline label="Emzirme" options={[YES, NO]} value={a.breastfeeding} onChange={(breastfeeding) => update({ breastfeeding })} />
      </>
    ),
  },
];
