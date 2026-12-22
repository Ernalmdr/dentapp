"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowRight, Ban, Check, Clock, Link2Off, LogOut, ShieldCheck, UserPlus, UserX, Users } from "lucide-react";
import { toTrDate } from "@/lib/calendar-week";
import { authClient } from "@/lib/auth-client";
import { useAuth } from "@/lib/auth-context";
import { TWO_FACTOR_SETUP_PATH, needsTwoFactorSetup } from "@/lib/two-factor";
import { invitationPath } from "@/lib/team";
import { useInvitation } from "@/lib/use-invitation";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthDetails, AuthHeading, AuthNotice, authPrimaryButton, authSecondaryButton } from "@/components/auth/AuthUI";
import { InvitationCard, roleLabel } from "@/components/auth/InvitationCard";
import { TEAM_PANEL } from "@/components/auth/panels";
import { SkeletonLines } from "@/components/ui/Skeleton";

/** Invitation link (Ayarlar > Kullanıcılar): join the clinic, signing up or in first if needed. */
export default function InvitationPage() {
  return (
    <React.Suspense fallback={null}>
      <AuthLayout panel={TEAM_PANEL}>
        <Invitation />
      </AuthLayout>
    </React.Suspense>
  );
}

const backToLogin = (
  <Link href="/login" className={authSecondaryButton}>
    Girişe Dön
  </Link>
);

function Invitation() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, isAuthenticated, isPending, logout } = useAuth();
  const { data: session } = authClient.useSession();
  const invite = useInvitation(id);
  const [joining, setJoining] = useState(false);
  const [joined, setJoined] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (invite === undefined || (isPending && !session)) return <SkeletonLines />;

  if (!invite) {
    return (
      <>
        <AuthHeading title="Davet Bulunamadı" icon={Link2Off} tone="warning">
          Bu davet bağlantısı geçersiz. Bağlantının tamamını açtığınızdan emin olun ya da klinik yöneticinizden yeni bir davet isteyin.
        </AuthHeading>
        {backToLogin}
      </>
    );
  }

  const accept = async () => {
    setJoining(true);
    setError(null);
    const { error } = await authClient.organization.acceptInvitation({ invitationId: id });
    setJoining(false);
    if (error) setError(error.message || "Davet kabul edilemedi.");
    else setJoined(true);
  };

  const goToPanel = () => {
    router.push("/");
    router.refresh();
  };

  const sameAccount = isAuthenticated && user.email.toLowerCase() === invite.email.toLowerCase();
  const loginLink = `/login?email=${encodeURIComponent(invite.email)}&next=${encodeURIComponent(invitationPath(id))}`;

  if (joined) {
    const mustSetUp = Boolean(session && needsTwoFactorSetup(session.user));
    return (
      <>
        <AuthHeading title="Ekibe Hoş Geldiniz" icon={Check} tone="success">
          {invite.clinicName} ekibine <strong className="font-semibold text-text-primary">{roleLabel(invite.role)}</strong> olarak katıldınız.
        </AuthHeading>
        <div className="space-y-5">
          <InvitationCard invite={invite} />
          {mustSetUp ? (
            <>
              <AuthNotice tone="info" icon={ShieldCheck} title="Son bir adım kaldı.">
                Hasta verilerini korumak için iki adımlı doğrulama tüm ekip üyeleri için zorunlu. Kurulum birkaç dakika sürer.
              </AuthNotice>
              <Link href={TWO_FACTOR_SETUP_PATH} className={authPrimaryButton}>
                <ArrowRight className="h-4 w-4" /> İki Adımlı Doğrulamayı Kur
              </Link>
            </>
          ) : (
            <button type="button" onClick={goToPanel} className={authPrimaryButton}>
              <ArrowRight className="h-4 w-4" /> Panele Git
            </button>
          )}
        </div>
      </>
    );
  }

  if (invite.status === "accepted") {
    return (
      <>
        <AuthHeading title={sameAccount ? "Zaten Bu Kliniğin Üyesisiniz" : "Davet Kabul Edilmiş"} icon={Users} tone="info">
          {sameAccount ? (
            <>
              <strong className="font-semibold text-text-primary">{invite.email}</strong> hesabı {invite.clinicName} ekibinde zaten kayıtlı. Bu
              davete gerek yok.
            </>
          ) : (
            "Bu davet daha önce kullanılmış. Kliniğe davet edilen hesapla giriş yapabilirsiniz."
          )}
        </AuthHeading>
        <div className="space-y-5">
          <InvitationCard invite={invite} />
          {sameAccount ? (
            <button type="button" onClick={goToPanel} className={authPrimaryButton}>
              <ArrowRight className="h-4 w-4" /> Panele Git
            </button>
          ) : (
            backToLogin
          )}
        </div>
      </>
    );
  }

  if (invite.status === "expired") {
    return (
      <>
        <AuthHeading title="Davetin Süresi Dolmuş" icon={Clock} tone="warning">
          Bu davet <strong className="font-semibold text-text-primary">{toTrDate(invite.expiresAt)}</strong> tarihinde geçerliliğini yitirdi.
          Yeni bir davet için klinik yöneticinize başvurun.
        </AuthHeading>
        <div className="space-y-5">
          <InvitationCard invite={invite} muted />
          <AuthNotice tone="info">Yönetici, Ayarlar &gt; Kullanıcılar ve Yetkiler bölümünden yeni davet gönderebilir.</AuthNotice>
          {backToLogin}
        </div>
      </>
    );
  }

  if (invite.status === "cancelled") {
    return (
      <>
        <AuthHeading title="Davet İptal Edilmiş" icon={Ban} tone="danger">
          Bu davet iptal edildi ve artık kullanılamaz. Bir hata olduğunu düşünüyorsanız klinik yöneticinizle iletişime geçin.
        </AuthHeading>
        <div className="space-y-5">
          <InvitationCard invite={invite} muted />
          {backToLogin}
        </div>
      </>
    );
  }

  if (isAuthenticated && !sameAccount) {
    return (
      <>
        <AuthHeading title="Farklı Bir Hesapla Giriş Yapılmış" icon={UserX} tone="warning">
          Bu davet başka bir e-posta adresine gönderildi. Daveti kabul etmek için doğru hesaba geçin.
        </AuthHeading>
        <div className="space-y-5">
          <AuthDetails rows={[["Giriş Yapılan Hesap", user.email]]} />
          <AuthNotice tone="warning" title="Davet bu adrese gönderildi:">
            <strong className="break-words">{invite.email}</strong>
          </AuthNotice>
          <InvitationCard invite={invite} muted />
          <div className="space-y-3">
            <button
              type="button"
              onClick={async () => {
                await logout();
                router.push(loginLink);
              }}
              className={authPrimaryButton}
            >
              <LogOut className="h-4 w-4" /> Çıkış Yap ve Hesap Değiştir
            </button>
            <Link href="/" className={authSecondaryButton}>
              Panele Dön
            </Link>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <AuthHeading title="Klinik Davetiniz Var" icon={UserPlus}>
        <strong className="font-semibold text-text-primary">{invite.clinicName}</strong> sizi DentaSphere üzerindeki ekibine davet ediyor.
      </AuthHeading>
      <InvitationCard invite={invite}>
        <AuthDetails
          bare
          rows={[
            ["Davet Edilen", invite.email],
            ["Rol", roleLabel(invite.role)],
            ["Davet Eden", invite.inviterName],
            ["Son Geçerlilik", toTrDate(invite.expiresAt)],
          ]}
        />
      </InvitationCard>
      <div className="mt-5 space-y-3">
        {error && <AuthNotice tone="danger">{error}</AuthNotice>}
        {sameAccount ? (
          <button type="button" onClick={accept} disabled={joining} className={authPrimaryButton}>
            <ArrowRight className="h-4 w-4" /> {joining ? "Katılınıyor..." : "Daveti Kabul Et"}
          </button>
        ) : (
          <>
            <Link href={`/register?invitation=${id}`} className={authPrimaryButton}>
              <ArrowRight className="h-4 w-4" /> Hesap Oluştur ve Katıl
            </Link>
            <Link href={loginLink} className={authSecondaryButton}>
              Hesabım Var, Giriş Yap
            </Link>
          </>
        )}
      </div>
      <p className="mt-6 text-center text-xs leading-5 text-text-secondary">
        Bu daveti beklemiyorsanız e-postayı görmezden gelebilirsiniz; hesabınızda bir değişiklik olmaz.
      </p>
    </>
  );
}
