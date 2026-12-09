"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowRight, Building2, MailCheck } from "lucide-react";
import { api } from "@/lib/api-client";
import { authClient } from "@/lib/auth-client";
import { useAuth } from "@/lib/auth-context";
import { useModal } from "@/components/modals/ModalContext";
import { ROLE_LABELS, isClinicRole } from "@/lib/permissions";
import { invitationPath, type InvitationPreview } from "@/lib/team";
import { AuthCard, authPrimaryButton, authSecondaryButton } from "@/components/auth/AuthCard";

const roleLabel = (role: string) => (isClinicRole(role) ? ROLE_LABELS[role] : role);

/** Invitation link (Ayarlar > Kullanıcılar): join the clinic, signing up or in first if needed. */
export default function InvitationPage() {
  return (
    <React.Suspense fallback={null}>
      <Invitation />
    </React.Suspense>
  );
}

function Invitation() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { showToast } = useModal();
  const { user, isAuthenticated, isPending, logout } = useAuth();
  const [invite, setInvite] = useState<InvitationPreview | null | undefined>(undefined);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    api<InvitationPreview>(`/api/invitations/${id}`)
      .then(setInvite)
      .catch(() => setInvite(null));
  }, [id]);

  const accept = async () => {
    setJoining(true);
    const { error } = await authClient.organization.acceptInvitation({ invitationId: id });
    setJoining(false);
    if (error) {
      showToast(error.message || "Davet kabul edilemedi.", "error");
      return;
    }
    showToast(`✓ ${invite?.clinicName} kliniğine katıldınız.`, "success");
    router.push("/");
    router.refresh();
  };

  const next = encodeURIComponent(invitationPath(id));
  const sameAccount = invite && user.email.toLowerCase() === invite.email.toLowerCase();

  return (
    <AuthCard title="Klinik Daveti">
    {invite === undefined || isPending ? (
      <p className="text-sm text-text-secondary">Davet yükleniyor...</p>
    ) : !invite || !invite.valid ? (
      <div className="space-y-4">
        <p className="text-sm text-text-primary">
          Bu davet bağlantısı geçersiz ya da süresi dolmuş. Klinik yöneticinizden yeni bir davet isteyin.
        </p>
        <Link href="/login" className={authSecondaryButton}>
          Girişe Dön
        </Link>
      </div>
    ) : (
      <div className="space-y-5">
        <div className="rounded-xl border border-neutral-border bg-neutral-white p-4 space-y-2">
          <p className="flex items-center gap-2 text-sm font-semibold text-text-primary">
            <Building2 className="h-4 w-4 text-green-500 dark:text-status-success-text" />
            {invite.clinicName}
          </p>
          <p className="flex items-center gap-2 text-xs text-text-secondary">
            <MailCheck className="h-4 w-4" />
            {invite.email} · {roleLabel(invite.role)}
          </p>
        </div>

        {!isAuthenticated ? (
          <>
            <p className="text-sm text-text-body">
              Kliniğe katılmak için bu e-posta ile hesap oluşturun ya da hesabınız varsa giriş yapın.
            </p>
            <Link
              href={`/register?invitation=${id}&email=${encodeURIComponent(invite.email)}&clinic=${encodeURIComponent(invite.clinicName)}`}
              className={authPrimaryButton}
            >
              Hesap Oluştur ve Katıl <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href={`/login?email=${encodeURIComponent(invite.email)}&next=${next}`} className={authSecondaryButton}>
              Giriş Yap
            </Link>
          </>
        ) : sameAccount ? (
          <button type="button" onClick={accept} disabled={joining} className={authPrimaryButton}>
            {joining ? "Katılınıyor..." : "Daveti Kabul Et"} {!joining && <ArrowRight className="h-4 w-4" />}
          </button>
        ) : (
          <>
            <p className="text-sm text-text-body">
              Bu davet {invite.email} içindir. Şu an {user.email} ile giriş yaptınız. Çıkış yapıp davetli e-posta ile giriş yapın.
            </p>
            <button
              type="button"
              onClick={async () => {
                await logout();
                router.push(`/login?email=${encodeURIComponent(invite.email)}&next=${next}`);
              }}
              className={authSecondaryButton}
            >
              Çıkış Yap ve Davetli Hesapla Gir
            </button>
          </>
        )}
      </div>
    )}
    </AuthCard>
  );
}
