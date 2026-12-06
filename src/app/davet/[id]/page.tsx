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

const roleLabel = (role: string) => (isClinicRole(role) ? ROLE_LABELS[role] : role);

const primaryButton =
  "w-full flex items-center justify-center gap-2 rounded-xl bg-green-600 py-3 text-sm font-semibold text-white hover:bg-sidebar-img-wave transition-colors shadow-md disabled:opacity-60 cursor-pointer";
const secondaryButton =
  "w-full flex items-center justify-center gap-2 rounded-xl bg-neutral-track px-4 py-2.5 text-sm font-medium text-text-primary transition-colors hover:bg-neutral-border cursor-pointer";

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
    <div className="min-h-screen flex items-center justify-center p-6 bg-neutral-bg">
      <div className="w-full max-w-md rounded-2xl border border-neutral-border bg-neutral-surface p-8 shadow-xs space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-600 text-white">
            <span className="font-serif text-2xl font-bold">D</span>
          </div>
          <div>
            <h1 className="font-serif text-lg font-bold text-text-primary">Klinik Daveti</h1>
            <p className="text-xs text-text-secondary">DentaSphere Klinik Yönetim Sistemi</p>
          </div>
        </div>

        {invite === undefined || isPending ? (
          <p className="text-sm text-text-secondary">Davet yükleniyor...</p>
        ) : !invite || !invite.valid ? (
          <div className="space-y-4">
            <p className="text-sm text-text-primary">
              Bu davet bağlantısı geçersiz ya da süresi dolmuş. Klinik yöneticinizden yeni bir davet isteyin.
            </p>
            <Link href="/login" className={secondaryButton}>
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
                  className={primaryButton}
                >
                  Hesap Oluştur ve Katıl <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href={`/login?email=${encodeURIComponent(invite.email)}&next=${next}`} className={secondaryButton}>
                  Giriş Yap
                </Link>
              </>
            ) : sameAccount ? (
              <button type="button" onClick={accept} disabled={joining} className={primaryButton}>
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
                  className={secondaryButton}
                >
                  Çıkış Yap ve Davetli Hesapla Gir
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
