"use client";

import React, { useState } from "react";
import { Check, Link2, Trash2, UserPlus } from "lucide-react";
import type { UserMember } from "@/lib/settings-types";
import { useModal } from "@/components/modals/ModalContext";
import { useAuth } from "@/lib/auth-context";
import { AREA_LABELS, CLINIC_AREAS, ROLE_LABELS, canAccess, isClinicRole, type ClinicRole } from "@/lib/permissions";
import { useTeam } from "@/lib/team-client";
import { invitationPath } from "@/lib/team";
import { toTrDate } from "@/lib/account-client";
import {
  SettingsCard,
  SettingsField,
  settingsInputClass,
  settingsSelectClass,
} from "@/components/settings/SettingsUI";
import { cn } from "@/lib/utils";

const ROLES = Object.keys(ROLE_LABELS) as ClinicRole[];
const INVITABLE_ROLES = ROLES.filter((r): r is Exclude<ClinicRole, "owner"> => r !== "owner");
const roleLabel = (role: string) => (isClinicRole(role) ? ROLE_LABELS[role] : role);

/** One row of the users table: a member, or an invitation that is not accepted yet. */
interface Row {
  id: string;
  kind: "member" | "invitation";
  initials: string;
  name: string;
  title: string;
  role: string;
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
    "bg-[#E7F4EC] text-[#1F5E34] dark:bg-[#1E3A2A] dark:text-[#7CD99A]",
  Bekliyor:
    "bg-[#FEF3C7] text-[#92400E] dark:bg-[#3B2E14] dark:text-[#FCD34D]",
  Pasif:
    "bg-[#ECE8E1] text-[#5F665F] dark:bg-[#243B2F] dark:text-[#A2B5A8]",
};

export default function KullanicilarTab() {
  const { showToast } = useModal();
  const { user } = useAuth();
  const { team, invite, changeRole, remove, cancelInvite } = useTeam();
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

  // No e-mail service yet: the inviter copies the link and sends it themselves.
  const copyInviteLink = async (invitationId: string) => {
    const link = `${window.location.origin}${invitationPath(invitationId)}`;
    try {
      await navigator.clipboard.writeText(link);
      showToast("Davet bağlantısı kopyalandı. Davet ettiğiniz kişiye gönderin.", "success");
    } catch {
      showToast(`Davet bağlantısı: ${link}`, "info");
    }
  };

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = inviteIdentity.trim();
    if (!email.includes("@")) {
      showToast("Lütfen geçerli bir e-posta adresi girin.", "error");
      return;
    }
    try {
      const created = await invite(email, inviteRole);
      setInviteIdentity("");
      setInviteOpen(false);
      await copyInviteLink((created as { id: string }).id);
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

  const handleDeleteUser = async (row: Row) => {
    try {
      if (row.kind === "member") await remove(row.id);
      else await cancelInvite(row.id);
      showToast(row.kind === "member" ? `${row.name} klinikten çıkarıldı.` : "Davet iptal edildi.", "info");
    } catch (err) {
      fail(err);
    }
  };

  return (
    <div className="space-y-6">
      <SettingsCard
        title="Kullanıcılar"
        description="Klinik ekibini yönetin ve yeni kullanıcı davet edin."
        action={
          <button
            type="button"
            onClick={() => setInviteOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#1F3327] dark:bg-[#3F8F55] text-white text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer"
          >
            <UserPlus className="h-3.5 w-3.5" />
            + Kullanıcı Davet Et
          </button>
        }
      >
        {inviteOpen && (
          <form
            onSubmit={handleInviteSubmit}
            className="mb-5 p-4 rounded-xl border border-[#E6E1D8] dark:border-[#243B2F] bg-white dark:bg-[#1A2C23] space-y-3"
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
                className="h-9 px-3.5 rounded-xl border border-[#E6E1D8] dark:border-[#243B2F] text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8] hover:bg-[#F3EFE8] dark:hover:bg-[#243B2F] transition-colors cursor-pointer"
              >
                İptal
              </button>
              <button
                type="submit"
                disabled={!inviteIdentity.trim()}
                className="h-9 px-4 rounded-xl bg-[#1F3327] dark:bg-[#3F8F55] text-white text-xs font-medium hover:opacity-90 disabled:opacity-40 disabled:pointer-events-none transition-opacity cursor-pointer"
              >
                Davet Oluştur
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto -mx-5 sm:-mx-6 px-5 sm:px-6">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-[#E6E1D8] dark:border-[#243B2F] text-[11px] font-semibold uppercase tracking-wider text-[#5F665F] dark:text-[#A2B5A8]">
                <th className="py-2.5 pr-4">Kullanıcı</th>
                <th className="py-2.5 px-3">Rol</th>
                <th className="py-2.5 px-3">Durum</th>
                <th className="py-2.5 px-3">Son Giriş</th>
                <th className="py-2.5 pl-3 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE8E1] dark:divide-[#243B2F]">
              {rows.map((user) => (
                <tr key={user.id} className="group">
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-full bg-[#ECE8E1] dark:bg-[#243B2F] text-[#1F3327] dark:text-[#ECF3EE] text-xs font-semibold flex items-center justify-center shrink-0">
                        {user.initials}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium text-[#1C211E] dark:text-[#ECF3EE] truncate">
                          {user.name}
                        </p>
                        <p className="text-xs text-[#5F665F] dark:text-[#A2B5A8] truncate">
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
                      className="h-8 rounded-lg border border-[#E6E1D8] dark:border-[#243B2F] bg-white dark:bg-[#1A2C23] px-2.5 text-xs text-[#1C211E] dark:text-[#ECF3EE] outline-none focus:border-[#1F3327] dark:focus:border-[#3F8F55] cursor-pointer"
                    >
                      {(user.role === "owner" ? ROLES : INVITABLE_ROLES).map((role) => (
                        <option key={role} value={role}>
                          {ROLE_LABELS[role]}
                        </option>
                      ))}
                    </select>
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

                  <td className="py-3 px-3 text-xs text-[#5F665F] dark:text-[#A2B5A8]">
                    {user.lastLogin}
                  </td>

                  <td className="py-3 pl-3 text-right whitespace-nowrap">
                    {user.kind === "invitation" && (
                      <button
                        type="button"
                        onClick={() => copyInviteLink(user.id)}
                        aria-label={`${user.name} davet bağlantısını kopyala`}
                        title="Davet Bağlantısını Kopyala"
                        className="inline-flex items-center justify-center h-8 w-8 rounded-lg text-[#5F665F] dark:text-[#A2B5A8] hover:text-[#1C211E] dark:hover:text-[#ECF3EE] hover:bg-[#EEEBE4] dark:hover:bg-[#1A2C23] transition-colors cursor-pointer"
                      >
                        <Link2 className="h-4 w-4" />
                      </button>
                    )}
                    {user.role !== "owner" && (
                    <button
                      type="button"
                      onClick={() => handleDeleteUser(user)}
                      aria-label={`${user.name} kullanıcısını sil`}
                      className="inline-flex items-center justify-center h-8 w-8 rounded-lg text-[#5F665F] dark:text-[#A2B5A8] hover:text-[#B3261E] dark:hover:text-[#F28B82] hover:bg-[#B3261E]/10 transition-colors cursor-pointer"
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
                    className="py-6 text-center text-xs text-[#5F665F] dark:text-[#A2B5A8]"
                  >
                    Henüz kayıtlı kullanıcı bulunmuyor.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </SettingsCard>

      <SettingsCard
        title="Roller ve Yetkiler"
        description="Her rolün erişebildiği bölümler. Roller şimdilik sabittir, kullanıcının rolünü yukarıdan değiştirebilirsiniz."
      >
        <div className="overflow-x-auto -mx-5 sm:-mx-6 px-5 sm:px-6">
          <table className="w-full text-left border-collapse min-w-[520px]">
            <thead>
              <tr className="border-b border-[#E6E1D8] dark:border-[#243B2F] text-[11px] font-semibold uppercase tracking-wider text-[#5F665F] dark:text-[#A2B5A8]">
                <th className="py-2.5 pr-4">Yetki</th>
                {ROLES.map((role) => (
                  <th key={role} className="py-2.5 px-3 text-center">
                    {ROLE_LABELS[role]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE8E1] dark:divide-[#243B2F]">
              {CLINIC_AREAS.map((area) => (
                <tr key={area}>
                  <td className="py-3 pr-4 text-[13px] font-medium text-[#1C211E] dark:text-[#ECF3EE]">
                    {AREA_LABELS[area]}
                  </td>
                  {ROLES.map((role) => {
                    const checked = canAccess(role, area);
                    return (
                      <td key={role} className="py-3 px-3 text-center">
                        <span
                          role="img"
                          aria-label={`${AREA_LABELS[area]} - ${ROLE_LABELS[role]}: ${checked ? "var" : "yok"}`}
                          className={cn(
                            "inline-flex items-center justify-center h-5 w-5 rounded-md border",
                            checked
                              ? "bg-[#1F3327] dark:bg-[#3F8F55] border-[#1F3327] dark:border-[#3F8F55] text-white"
                              : "bg-white dark:bg-[#1A2C23] border-[#D5D0C5] dark:border-[#2A3F33]"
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
      </SettingsCard>
    </div>
  );
}
