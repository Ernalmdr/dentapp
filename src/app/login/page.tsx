"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FileText, Lock, Mail, Stethoscope, UserCheck } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useModal } from "@/components/modals/ModalContext";
import { IS_LIVE } from "@/lib/app-mode";
import { DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/demo";
import { TWO_FACTOR_VERIFY_PATH } from "@/lib/two-factor";
import { safeNext } from "@/lib/public-routes";
import { invitationIdOf } from "@/lib/team";
import { useInvitation } from "@/lib/use-invitation";
import { checkInboxPath } from "@/lib/email-verification";
import { AuthLayout, type AuthPanel, type AuthStage } from "@/components/auth/AuthLayout";
import { AuthField, AuthHeading, AuthNotice, AuthSubmit, authLink, authSecondaryButton } from "@/components/auth/AuthUI";
import { Letterhead, LockedList, TeamCard } from "@/components/auth/stage-objects";
import { InvitationCard } from "@/components/auth/InvitationCard";
import { CLINIC_PANEL, SESSION_PANEL, TEAM_PANEL } from "@/components/auth/panels";

/** Why the user landed here signed out (`?reason=`), shown above the form. */
const SIGN_OUT_NOTICES: Partial<Record<string, { title: string; text: string }>> = {
  idle: {
    title: "Güvenliğiniz için oturumunuz kapatıldı.",
    text: "Uzun süre işlem yapılmadı. Kaldığınız sayfaya dönmek için tekrar giriş yapın.",
  },
  expired: {
    title: "Oturumunuzun süresi doldu.",
    text: "Tekrar giriş yaptığınızda kaldığınız sayfaya döneceksiniz.",
  },
};

export default function LoginPage() {
  return (
    <React.Suspense fallback={null}>
      <LoginForm />
    </React.Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const { showToast } = useModal();

  const reason = searchParams.get("reason") ?? "";
  const notice = Object.hasOwn(SIGN_OUT_NOTICES, reason) ? SIGN_OUT_NOTICES[reason] : undefined;
  const next = safeNext(searchParams.get("next"));
  // Opened from an invitation: only the invited address can accept it, so the e-mail is fixed.
  const invite = useInvitation(invitationIdOf(next));

  const [typedEmail, setTypedEmail] = useState(searchParams.get("email") ?? "");
  const email = invite?.email ?? typedEmail;
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signIn = async (loginEmail: string, loginPassword: string) => {
    setLoading(true);
    setError(null);
    const result = await login(loginEmail, loginPassword, rememberMe, next);
    setLoading(false);
    if (!result.ok) {
      if (result.unverified) router.push(checkInboxPath(loginEmail.trim().toLowerCase(), next));
      else setError(result.error);
      return;
    }
    if (result.twoFactor) {
      router.push(`${TWO_FACTOR_VERIFY_PATH}?next=${encodeURIComponent(next)}${result.twoFactor.email ? "&yontem=eposta" : ""}`);
      return;
    }
    showToast("Giriş başarılı. DentaSphere'e hoş geldiniz!", "success");
    router.push(next);
    router.refresh();
  };

  const panel: AuthPanel = invite ? TEAM_PANEL : notice ? SESSION_PANEL : CLINIC_PANEL;
  const stage: AuthStage = invite
    ? { chip: "Davet hesabınıza eklenecek", icon: UserCheck, object: <TeamCard invite={invite} state="Kabul bekliyor" tone="warning" /> }
    : notice
      ? { chip: "Ekrandaki bilgiler gizlendi", icon: Lock, object: <LockedList /> }
      : { chip: "Belgeleriniz kendi başlığınızla çıkar", icon: FileText, object: <Letterhead /> };

  return (
    <AuthLayout panel={panel} stage={stage} back={invite ? { href: next, label: "Davete Dön" } : null}>
      {invite && <InvitationCard invite={invite} className="mb-6 md:hidden" />}
      <AuthHeading title={invite ? "Katılmak İçin Giriş Yapın" : "Giriş Yap"}>
        {invite ? "Giriş yaptıktan sonra daveti kabul edip ekibe katılabilirsiniz." : "DentaSphere hesabınızla devam edin."}
      </AuthHeading>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void signIn(email, password);
        }}
        className="space-y-5"
      >
        {notice && (
          <AuthNotice tone="info" icon={Lock} title={notice.title}>
            {notice.text}
          </AuthNotice>
        )}
        {error && <AuthNotice tone="danger">{error}</AuthNotice>}
        <AuthField
          label="E-posta"
          icon={Mail}
          type="email"
          required
          autoComplete="email"
          placeholder="ornek@klinik.com"
          value={email}
          onChange={(e) => setTypedEmail(e.target.value)}
          readOnly={Boolean(invite)}
          hint={invite ? "Davet bu adrese gönderildiği için değiştirilemez." : undefined}
        />
        <AuthField
          label="Şifre"
          icon={Lock}
          type="password"
          required
          autoComplete="current-password"
          placeholder="Şifrenizi girin"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          labelAside={
            <Link href={email ? `/sifremi-unuttum?email=${encodeURIComponent(email)}` : "/sifremi-unuttum"} className={`${authLink} text-xs`}>
              Şifremi Unuttum
            </Link>
          }
        />
        <label className="flex cursor-pointer select-none items-center gap-2.5 text-sm text-text-primary">
          <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} className="h-4.5 w-4.5 accent-green-400" />
          Beni hatırla
        </label>
        <AuthSubmit busy={loading} busyLabel="Giriş yapılıyor...">
          {invite ? "Giriş Yap ve Devam Et" : "Giriş Yap"}
        </AuthSubmit>
        {!IS_LIVE && !invite && (
          <button type="button" disabled={loading} onClick={() => signIn(DEMO_EMAIL, DEMO_PASSWORD)} className={authSecondaryButton}>
            <Stethoscope className="h-4 w-4" /> Demo Hesabıyla Giriş Yap
          </button>
        )}
      </form>
    </AuthLayout>
  );
}
