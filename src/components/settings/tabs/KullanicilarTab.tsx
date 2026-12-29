"use client";

import React, { useState } from "react";
import { Check, Link2, Trash2, UserPlus } from "lucide-react";
import type { UserMember } from "@/lib/settings-types";
import { useModal } from "@/components/modals/ModalContext";
import { useAuth } from "@/lib/auth-context";
import { AREA_LABELS, CLINIC_AREAS, ROLE_LABELS, canAccess, isClinicRole, roleLabel, type ClinicRole } from "@/lib/permissions";
import { useTeam } from "@/lib/team-client";
import { invitationPath } from "@/lib/team";
import { toTrDate } from "@/lib/account-client";
import type { AccessSettings } from "@/lib/settings-types";
import {
  SettingsSection,
  SettingsField,
  SettingsToggleRow,
  settingsInputClass,
  settingsSelectClass,
} from "@/components/settings/SettingsUI";
import { cn } from "@/lib/utils";
import LoadState from "@/components/ui/LoadState";

const ROLES = Object.keys(ROLE_LABELS) as ClinicRole[];
const INVITABLE_ROLES = ROLES.filter((r): r is Exclude<ClinicRole, "owner"> => r !== "owner");

/** One row of the users table: a member, or an invitation that is not accepted yet. */
interface Row {
  id: string;
  kind: "member" | "invitation";
  initials: string;
  name: string;
  title: string;
  role: string;
  /** Members only: listed in dentist pickers. */
  isDentist?: boolean;
  status: UserMember["status"];
  lastLogin: string;
}

function getInitials(input: string): string {
  const cleaned = input.trim();
  if (!cleaned) return "??";
  if (cleaned.includes("@")) {
    const localPart = cleaned.split("@")[0].replace(/[^a-zA-ZğüşıöçĞÜŞİÖÇ]/g, "");
    return (localPart.slice(0, 2) || "KL").toUpperCase();
  }
  const parts = cleaned
    .split(/\s+/)
    .filter((p) => p.length > 0 && !p.endsWith("."));
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

const STATUS_BADGE_MAP: Record<UserMember["status"], string> = {
  Aktif:
    "bg-neutral-soft text-green-500 dark:text-status-success-text",
  Bekliyor:
    "bg-event-yellow-bg text-status-warning-text",
  Pasif:
    "bg-neutral-grid text-text-secondary",
};

interface KullanicilarTabProps {
  access: AccessSettings;
  onAccessChange: (access: AccessSettings) => void;
}

export default function KullanicilarTab({ access, onAccessChange }: KullanicilarTabProps) {
  const { showToast, confirm } = useModal();
  const { user, reloadStaff } = useAuth();
  const { team, status, invite, changeRole, setDentist, remove, cancelInvite } = useTeam();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteIdentity, setInviteIdentity] = useState("");
  const [inviteRole, setInviteRole] = useState<Exclude<ClinicRole, "owner">>("hekim");

  const rows: Row[] = [
    ...team.members.map((m) => ({
      id: m.memberId,
      kind: "member" as const,
      initials: getInitials(m.name),
      name: m.userId === user.id ? `${m.name} (Siz)` : m.name,
      title: `${m.title} · ${m.email}`,
      role: m.role,
      isDentist: m.isDentist,
      status: "Aktif" as const,
      lastLogin: m.lastLogin ? toTrDate(m.lastLogin) : "-",
    })),
    ...team.invitations.map((i) => ({
      id: i.id,
      kind: "invitation" as const,
      initials: getInitials(i.email),
      name: i.email,
      title: `Davet bekliyor · ${toTrDate(i.expiresAt)} tarihine kadar`,
      role: i.role,
      status: "Bekliyor" as const,
      lastLogin: "-",
    })),
  ];

  const fail = (err: unknown) => showToast(err instanceof Error ? err.message : "İşlem başarısız.", "error");

  // The server e-mails the link when an e-mail service is set up; copying it always works too.
  const copyInviteLink = async (invitationId: string, created = false) => {
    const link = `${window.location.origin}${invitationPath(invitationId)}`;
    try {
      await navigator.clipboard.writeText(link);
      showToast(
        created
          ? "Davet oluşturuldu ve bağlantı kopyalandı. E-posta servisi açıksa davet e-postası da gönderildi."
          : "Davet bağlantısı kopyalandı. Davet ettiğiniz kişiye gönderin.",
        "success",
      );
    } catch {
      showToast(`Davet bağlantısı: ${link}`, "info");
    }
  };

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = inviteIdentity.trim();
    if (!email.includes("@")) {
      showToast("Lütfen geçerli bir e-posta adresi girin.", "warning");
      return;
    }
    try {
      const created = await invite(email, inviteRole);
      setInviteIdentity("");
      setInviteOpen(false);
      await copyInviteLink((created as { id: string }).id, true);
    } catch (err) {
      fail(err);
    }
  };

  const handleUserRoleChange = async (row: Row, role: string) => {
    if (row.kind !== "member" || !isClinicRole(role)) return;
    try {
      await changeRole(row.id, role);
      showToast(`${row.name} rolü ${roleLabel(role)} olarak güncellendi.`, "success");
    } catch (err) {
      fail(err);
    }
  };

  const handleDentistChange = async (row: Row, isDentist: boolean) => {
    try {
      await setDentist(row.id, isDentist);
      await reloadStaff();
      showToast(
        isDentist ? `${row.name} hekim listelerine eklendi.` : `${row.name} hekim listelerinden çıkarıldı.`,
        "success",
      );
    } catch (err) {
      fail(err);
    }
  };

  const handleDeleteUser = async (row: Row) => {
    const isMember = row.kind === "member";
    const ok = await confirm({
      title: isMember ? "Kullanıcı Çıkarılsın mı?" : "Davet İptal Edilsin mi?",
      description: isMember
        ? `${row.name} kliniğin verilerine artık erişemez. Girdiği kayıtlar silinmez.`
        : `${row.name} adresine gönderilen davet bağlantısı çalışmaz olur.`,
      confirmLabel: isMember ? "Klinikten Çıkar" : "Daveti İptal Et",
    });
    if (!ok) return;
    try {
      if (row.kind === "member") await remove(row.id);
      else await cancelInvite(row.id);
      showToast(row.kind === "member" ? `${row.name} klinikten çıkarıldı.` : "Davet iptal edildi.", "info");
    } catch (err) {
      fail(err);
    }
  };

  return (
    <div className="space-y-10">
      <SettingsSection
        title="Kullanıcılar"
        description="Klinik ekibini yönetin ve yeni kullanıcı davet edin."
        action={
          <button
            type="button"
            onClick={() => setInviteOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-green-800 dark:bg-green-400 text-white text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Kullanıcı Davet Et
          </button>
        }
      >
        {inviteOpen && (
          <form
            onSubmit={handleInviteSubmit}
            className="mb-5 p-4 rounded-xl border border-neutral-border bg-neutral-white space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <SettingsField label="E-posta">
                <input
                  type="email"
                  value={inviteIdentity}
                  onChange={(e) => setInviteIdentity(e.target.value)}
                  placeholder="ornek@klinik.com"
                  className={settingsInputClass}
                  autoFocus
                />
              </SettingsField>

              <SettingsField label="Rol">
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as Exclude<ClinicRole, "owner">)}
                  className={settingsSelectClass}
                >
                  {INVITABLE_ROLES.map((role) => (
                    <option key={role} value={role}>
                      {ROLE_LABELS[role]}
                    </option>
                  ))}
                </select>
              </SettingsField>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setInviteOpen(false);
                  setInviteIdentity("");
                }}
                className="h-9 px-3.5 rounded-xl border border-neutral-border text-xs font-medium text-text-secondary hover:bg-neutral-bg transition-colors cursor-pointer"
              >
                İptal
              </button>
              <button
                type="submit"
                disabled={!inviteIdentity.trim()}
                className="h-9 px-4 rounded-xl bg-green-800 dark:bg-green-400 text-white text-xs font-medium hover:opacity-90 disabled:opacity-40 disabled:pointer-events-none transition-opacity cursor-pointer"
              >
                Davet Oluştur
              </button>
            </div>
          </form>
        )}

        {!status.ready ? (
          <LoadState {...status} title="Kullanıcılar Yüklenemedi" />
        ) : (
        <div className="relative overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-neutral-border text-xs font-semibold text-text-secondary">
                <th className="py-2.5 pr-4">Kullanıcı</th>
                <th className="py-2.5 px-3">Rol</th>
                <th className="py-2.5 px-3" title="Randevu, tedavi ve tahsilattaki hekim listelerinde görünür">
                  Hekim
                </th>
                <th className="py-2.5 px-3">Durum</th>
                <th className="py-2.5 px-3">Son Giriş</th>
                <th className="py-2.5 pl-3 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-grid">
              {rows.map((user) => (
                <tr key={user.id} className="group">
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-full bg-neutral-grid text-green-800 dark:text-text-primary text-xs font-semibold flex items-center justify-center shrink-0">
                        {user.initials}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium text-text-primary truncate">
                          {user.name}
                        </p>
                        <p className="text-xs text-text-secondary truncate">
                          {user.title}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="py-3 px-3">
                    <select
                      value={user.role}
                      disabled={user.kind === "invitation" || user.role === "owner"}
                      onChange={(e) => handleUserRoleChange(user, e.target.value)}
                      aria-label={`${user.name} rolü`}
                      className="h-8 rounded-lg border border-neutral-border bg-neutral-white px-2.5 text-xs text-text-primary outline-none focus:border-green-800 dark:focus:border-green-400 cursor-pointer"
                    >
                      {(user.role === "owner" ? ROLES : INVITABLE_ROLES).map((role) => (
                        <option key={role} value={role}>
                          {ROLE_LABELS[role]}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td className="py-3 px-3">
                    {user.kind === "member" && (
                      <input
                        type="checkbox"
                        checked={user.isDentist ?? false}
                        onChange={(e) => handleDentistChange(user, e.target.checked)}
                        aria-label={`${user.name} hekim`}
                        className="h-4 w-4 rounded border-neutral-border accent-green-800 cursor-pointer"
                      />
                    )}
                  </td>

                  <td className="py-3 px-3">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                        STATUS_BADGE_MAP[user.status]
                      )}
                    >
                      {user.status}
                    </span>
                  </td>

                  <td className="py-3 px-3 text-xs text-text-secondary">
                    {user.lastLogin}
                  </td>

                  <td className="py-3 pl-3 text-right whitespace-nowrap">
                    {user.kind === "invitation" && (
                      <button
                        type="button"
                        onClick={() => copyInviteLink(user.id)}
                        aria-label={`${user.name} davet bağlantısını kopyala`}
                        title="Davet Bağlantısını Kopyala"
                        className="inline-flex items-center justify-center h-8 w-8 rounded-lg text-text-secondary hover:text-text-primary hover:bg-neutral-track transition-colors cursor-pointer"
                      >
                        <Link2 className="h-4 w-4" />
                      </button>
                    )}
                    {user.role !== "owner" && (
                    <button
                      type="button"
                      onClick={() => handleDeleteUser(user)}
                      aria-label={`${user.name} kullanıcısını sil`}
                      className="inline-flex items-center justify-center h-8 w-8 rounded-lg text-text-secondary hover:text-status-danger-text hover:bg-status-danger-text/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    )}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="py-6 text-center text-xs text-text-secondary"
                  >
                    Henüz kayıtlı kullanıcı bulunmuyor.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        )}
      </SettingsSection>

      <SettingsSection
        title="Roller ve Yetkiler"
        description="Her rolün erişebildiği bölümler. Roller şimdilik sabittir, kullanıcının rolünü yukarıdan değiştirebilirsiniz."
      >
        <div className="relative overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[520px]">
            <thead>
              <tr className="border-b border-neutral-border text-xs font-semibold text-text-secondary">
                <th className="py-2.5 pr-4">Yetki</th>
                {ROLES.map((role) => (
                  <th key={role} className="py-2.5 px-3 text-center">
                    {ROLE_LABELS[role]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-grid">
              {CLINIC_AREAS.map((area) => (
                <tr key={area}>
                  <td className="py-3 pr-4 text-[13px] font-medium text-text-primary">
                    {AREA_LABELS[area]}
                  </td>
                  {ROLES.map((role) => {
                    const checked = canAccess(role, area, access);
                    return (
                      <td key={role} className="py-3 px-3 text-center">
                        <span
                          role="img"
                          aria-label={`${AREA_LABELS[area]} - ${ROLE_LABELS[role]}: ${checked ? "var" : "yok"}`}
                          className={cn(
                            "inline-flex items-center justify-center h-5 w-5 rounded-md border",
                            checked
                              ? "bg-green-800 dark:bg-green-400 border-green-800 dark:border-green-400 text-white"
                              : "bg-neutral-white border-neutral-border-strong dark:border-neutral-border"
                          )}
                        >
                          {checked && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-2 border-t border-neutral-grid">
          <SettingsToggleRow
            title="Hekimler Raporları Görsün"
            description="Kapalıyken Raporlar sayfasını yalnızca klinik sahibi ve yöneticiler açabilir. Açıkken hekimler tüm kliniğin raporunu görür."
            checked={access.dentistReports}
            onChange={(dentistReports) => onAccessChange({ ...access, dentistReports })}
          />
          <SettingsToggleRow
            title="Sekreter Onam Fotoğrafı Eklesin"
            description="Açıkken sekreter, hastanın imzaladığı onam formunun fotoğrafını hasta kartındaki Belgeler sekmesinden ekler. Formun içeriğini, eklenen fotoğrafları ve tedavi kayıtlarını göremez."
            checked={access.secretaryConsentPhotos}
            onChange={(secretaryConsentPhotos) => onAccessChange({ ...access, secretaryConsentPhotos })}
          />
        </div>
      </SettingsSection>
    </div>
  );
}
