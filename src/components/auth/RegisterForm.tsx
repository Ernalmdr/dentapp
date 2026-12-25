"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, FileText, Link2Off, Lock, Mail, Phone, TriangleAlert, User, UserPlus } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { checkInboxPath } from "@/lib/email-verification";
import { MIN_PASSWORD_LENGTH } from "@/lib/password";
import { invitationPath, type InvitationPreview } from "@/lib/team";
import { useInvitation } from "@/lib/use-invitation";
import { AuthLayout, type AuthStage } from "@/components/auth/AuthLayout";
import { AuthField, AuthHeading, AuthNotice, AuthSubmit, PasswordStrengthLabel, authLink, authPrimaryButton } from "@/components/auth/AuthUI";
import { InvitationCard } from "@/components/auth/InvitationCard";
import { Letterhead, TeamCard } from "@/components/auth/stage-objects";
import { roleLabel } from "@/lib/permissions";
import { CLINIC_PANEL, TEAM_PANEL } from "@/components/auth/panels";
import { SkeletonLines } from "@/components/ui/Skeleton";

type Values = { clinicName: string; name: string; phone: string; email: string; password: string; confirm: string; terms: boolean };
type Errors = Partial<Record<keyof Values, string>>;

const EMPTY: Values = { clinicName: "", name: "", phone: "", email: "", password: "", confirm: "", terms: false };
const REQUIRED = "Bu alan zorunludur.";

function validate(values: Values, invited: boolean): Errors {
  const errors: Errors = {};
  if (!values.name.trim()) errors.name = REQUIRED;
  if (values.password.length < MIN_PASSWORD_LENGTH) errors.password = `Şifre en az ${MIN_PASSWORD_LENGTH} karakter olmalı.`;
  if (!values.terms) errors.terms = "Devam etmek için onaylamanız gerekiyor.";
  if (invited) {
    if (values.confirm !== values.password) errors.confirm = "Şifreler eşleşmiyor.";
  } else {
    if (!values.clinicName.trim()) errors.clinicName = REQUIRED;
    if (!/^\S+@\S+\.\S+$/.test(values.email.trim())) errors.email = "Geçerli bir e-posta adresi girin.";
  }
  return errors;
}

/** Dentists keep the default title; other invited staff start with their role as title (editable in the profile). */
const titleFor = (invite: InvitationPreview | null) =>
  invite && invite.role !== "hekim" && invite.role !== "owner" ? roleLabel(invite.role) : "Diş Hekimi";

/** Opens an account: joins the clinic of `invitationId`, or opens a new clinic when there is none. */
export function RegisterForm({ invitationId }: { invitationId?: string }) {
  const router = useRouter();
  const { register } = useAuth();
  const invite = useInvitation(invitationId);
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const panel = invitationId ? TEAM_PANEL : CLINIC_PANEL;

  if (invite === undefined) {
    return (
      <AuthLayout panel={panel}>
        <SkeletonLines />
      </AuthLayout>
    );
  }
  if (invitationId && invite?.status !== "pending") {
    return (
      <AuthLayout panel={panel}>
        <AuthHeading title="Davet Geçersiz" icon={Link2Off} tone="warning">
          Bu davet bulunamadı ya da artık kullanılamıyor. Klinik yöneticinizden yeni bir davet isteyin.
        </AuthHeading>
        <Link href="/login" className={authPrimaryButton}>
          Girişe Dön
        </Link>
      </AuthLayout>
    );
  }

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };
  const text = (key: Exclude<keyof Values, "terms">) => ({
    value: values[key],
    error: errors[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(key, e.target.value),
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFailure(null);
    const found = validate(values, Boolean(invite));
    setErrors(found);
    if (Object.keys(found).length) return;

    const email = (invite?.email ?? values.email).trim().toLowerCase();
    setBusy(true);
    const result = await register({
      name: values.name.trim(),
      title: titleFor(invite),
      clinicName: values.clinicName.trim(),
      email,
      phone: values.phone.trim(),
      password: values.password,
      invitationId,
    });
    setBusy(false);
    if (!result.ok) return setFailure(result.error);
    router.push(checkInboxPath(email, invitationId ? invitationPath(invitationId) : "/"));
  };

  const errorCount = Object.values(errors).filter(Boolean).length;

  // The stage follows the form: the staff card of an invited member, or the new clinic's letterhead.
  const stage: AuthStage = invite
    ? { chip: "Adınızı yazdıkça kartınız dolar", icon: UserPlus, object: <TeamCard invite={invite} name={values.name} state="Hazırlanıyor" tone="info" /> }
    : { chip: "Belgeleriniz bu başlıkla çıkacak", icon: FileText, object: <Letterhead clinicName={values.clinicName} phone={values.phone} owner={values.name} /> };

  return (
    <AuthLayout panel={panel} stage={stage} back={invite ? { href: invitationPath(invitationId!), label: "Davete Dön" } : undefined}>
      {invite && <InvitationCard invite={invite} className="mb-6 md:hidden" />}
      <AuthHeading title={invite ? "Hesabınızı Oluşturun" : "Klinik Hesabı Oluşturun"}>
        {invite
          ? "Ekibe katılmak için adınızı girin ve bir şifre belirleyin."
          : "Kliniğinizi DentaSphere'e ekleyin. Hesabı oluşturan kişi klinik sahibi olur ve ekibini daha sonra davet edebilir."}
      </AuthHeading>
      <form onSubmit={submit} noValidate className="space-y-5">
        {failure && <AuthNotice tone="danger">{failure}</AuthNotice>}
        {errorCount > 0 && (
          <AuthNotice tone="danger" title={`Formda ${errorCount} alanı kontrol edin.`}>
            Hatalı alanlar aşağıda işaretlendi; yazdıklarınız korundu.
          </AuthNotice>
        )}
        {!invite && <AuthField label="Klinik Adı" icon={Building2} required autoComplete="organization" placeholder="Örn. Açıkalın Diş Kliniği" {...text("clinicName")} />}
        <div className={invite ? undefined : "grid gap-5 sm:grid-cols-2 sm:gap-4"}>
          <AuthField label="Ad Soyad" icon={User} required autoComplete="name" placeholder="Adınız ve soyadınız" {...text("name")} />
          {!invite && <AuthField label="Telefon Numarası" icon={Phone} type="tel" autoComplete="tel" placeholder="+90 5__ ___ __ __" {...text("phone")} />}
        </div>
        {invite ? (
          <AuthField label="E-posta" icon={Mail} type="email" readOnly value={invite.email} hint="Davet bu adrese gönderildiği için değiştirilemez." />
        ) : (
          <AuthField label="E-posta" icon={Mail} type="email" required autoComplete="email" placeholder="ornek@klinik.com" hint="Giriş ve bildirimler için kullanılır." {...text("email")} />
        )}
        <AuthField label="Şifre" icon={Lock} type="password" required autoComplete="new-password" placeholder={`En az ${MIN_PASSWORD_LENGTH} karakter`} labelAside={<PasswordStrengthLabel password={values.password} />} {...text("password")} />
        {invite && <AuthField label="Şifre Tekrarı" icon={Lock} type="password" required autoComplete="new-password" placeholder="Şifreyi tekrar girin" {...text("confirm")} />}

        <div className="text-xs leading-5 text-text-body md:text-[13px]">
          <label className="flex cursor-pointer items-start gap-2.5">
            <input
              type="checkbox"
              checked={values.terms}
              onChange={(e) => set("terms", e.target.checked)}
              aria-invalid={errors.terms ? true : undefined}
              className="h-4.5 w-4.5 shrink-0 accent-green-400"
            />
            <span>
              <Link href="/kullanim-kosullari" target="_blank" className={authLink}>
                Kullanım Koşulları
              </Link>
              &apos;nı okudum, kabul ediyorum.
            </span>
          </label>
          {errors.terms && (
            <p className="mt-1.5 flex items-center gap-1.5 pl-7 text-status-danger-text">
              <TriangleAlert className="h-3.5 w-3.5" /> {errors.terms}
            </p>
          )}
          <p className="mt-2 pl-7 text-text-secondary">
            Hesap bilgileriniz{" "}
            <Link href="/gizlilik" target="_blank" className={authLink}>
              Gizlilik Politikası
            </Link>{" "}
            kapsamında işlenir.
          </p>
        </div>
        <AuthSubmit busy={busy} busyLabel="Hesap oluşturuluyor...">
          {invite ? "Hesabı Oluştur ve Katıl" : "Hesap Oluştur"}
        </AuthSubmit>
      </form>
      <p className="mt-6 text-center text-xs text-text-secondary md:text-left md:text-[13px]">
        {invite ? (
          "Sonraki adımda e-postanızı doğrulayıp iki adımlı doğrulamayı kuracaksınız."
        ) : (
          <>
            Zaten hesabınız var mı?{" "}
            <Link href="/login" className={authLink}>
              Giriş Yap
            </Link>
          </>
        )}
      </p>
    </AuthLayout>
  );
}
