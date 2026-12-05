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
  "w-full flex items-center justify-center gap-2 rounded-xl bg-[#2D4A3E] py-3 text-sm font-semibold text-white hover:bg-[#3A5F50] transition-colors shadow-md disabled:opacity-60 cursor-pointer";
const secondaryButton =
  "w-full flex items-center justify-center gap-2 rounded-xl bg-[#EEEBE4] px-4 py-2.5 text-sm font-medium text-[#1C211E] transition-colors hover:bg-[#E6E1D8] dark:bg-[#1A2C23] dark:text-[#ECF3EE] dark:hover:bg-[#243B2F] cursor-pointer";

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
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#F5F0EB] dark:bg-[#0B130F]">
      <div className="w-full max-w-md rounded-2xl border border-[#E6E1D8] bg-[#FBFAF7] p-8 shadow-xs space-y-6 dark:bg-[#15221B] dark:border-[#243B2F]">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#2D4A3E] text-white">
            <span className="font-serif text-2xl font-bold">D</span>
          </div>
          <div>
            <h1 className="font-serif text-lg font-bold text-[#1C211E] dark:text-[#ECF3EE]">Klinik Daveti</h1>
            <p className="text-xs text-[#5F665F] dark:text-[#A2B5A8]">DentaSphere Klinik Yönetim Sistemi</p>
          </div>
        </div>

        {invite === undefined || isPending ? (
          <p className="text-sm text-[#5F665F] dark:text-[#A2B5A8]">Davet yükleniyor...</p>
        ) : !invite || !invite.valid ? (
          <div className="space-y-4">
            <p className="text-sm text-[#1C211E] dark:text-[#ECF3EE]">
              Bu davet bağlantısı geçersiz ya da süresi dolmuş. Klinik yöneticinizden yeni bir davet isteyin.
            </p>
            <Link href="/login" className={secondaryButton}>
              Girişe Dön
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="rounded-xl border border-[#E6E1D8] bg-white p-4 space-y-2 dark:bg-[#1A2C23] dark:border-[#243B2F]">
              <p className="flex items-center gap-2 text-sm font-semibold text-[#1C211E] dark:text-[#ECF3EE]">
                <Building2 className="h-4 w-4 text-[#2F5A3D] dark:text-[#7CC9A6]" />
                {invite.clinicName}
              </p>
              <p className="flex items-center gap-2 text-xs text-[#5F665F] dark:text-[#A2B5A8]">
                <MailCheck className="h-4 w-4" />
                {invite.email} · {roleLabel(invite.role)}
              </p>
            </div>

            {!isAuthenticated ? (
              <>
                <p className="text-sm text-[#3F4540] dark:text-[#C5D4CB]">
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
                <p className="text-sm text-[#3F4540] dark:text-[#C5D4CB]">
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
