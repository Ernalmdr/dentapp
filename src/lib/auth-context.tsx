"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { authClient } from "./auth-client";
import { api } from "./api-client";
import { AuthUser, GUEST_USER, UserRecord, toAuthUser } from "./auth-data";

export type { AuthUser } from "./auth-data";

type Result = { ok: true } | { ok: false; error: string };

export interface RegisterInput extends Partial<AuthUser> {
  email: string;
  password: string;
  name: string;
}

interface AuthContextType {
  user: AuthUser;
  /** Clinic staff (all accounts), for the profile modal and sidebar. */
  registeredUsers: AuthUser[];
  isAuthenticated: boolean;
  isPending: boolean;
  isProfileModalOpen: boolean;
  openProfileModal: () => void;
  closeProfileModal: () => void;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<Result>;
  /** Signs out and sends the user to /login with the other doctor's email filled in. */
  switchUser: (targetUser: AuthUser) => Promise<void>;
  register: (data: RegisterInput) => Promise<Result>;
  updateDoctorProfile: (updated: Partial<AuthUser>) => Promise<Result>;
  logout: () => Promise<void>;
}

// Better Auth returns English messages; show Turkish ones for the common cases.
const ERROR_MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "E-posta veya şifre hatalı.",
  USER_ALREADY_EXISTS: "Bu e-posta ile kayıtlı bir hesap zaten var.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Bu e-posta ile kayıtlı bir hesap zaten var.",
  PASSWORD_TOO_SHORT: "Şifre en az 8 karakter olmalıdır.",
  INVALID_EMAIL: "Geçerli bir e-posta adresi girin.",
};
const errorText = (e: { code?: string; message?: string }, fallback: string) =>
  (e.code && ERROR_MESSAGES[e.code]) || e.message || fallback;

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { data: session, isPending, refetch } = authClient.useSession();
  const [registeredUsers, setRegisteredUsers] = useState<AuthUser[]>([]);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  const user = useMemo(() => (session ? toAuthUser(session.user as UserRecord) : GUEST_USER), [session]);
  const isAuthenticated = Boolean(session);

  useEffect(() => {
    if (!isAuthenticated) return;
    api<UserRecord[]>("/api/staff")
      .then((rows) => setRegisteredUsers(rows.map(toAuthUser)))
      .catch(() => setRegisteredUsers([]));
  }, [isAuthenticated, user.id]);

  const login: AuthContextType["login"] = async (email, password, rememberMe = true) => {
    const { error } = await authClient.signIn.email({
      email: email.trim().toLowerCase(),
      password,
      rememberMe,
    });
    if (error) return { ok: false, error: errorText(error, "E-posta veya şifre hatalı.") };
    await refetch();
    return { ok: true };
  };

  const register: AuthContextType["register"] = async (data) => {
    const { error } = await authClient.signUp.email({
      email: data.email.trim().toLowerCase(),
      password: data.password,
      name: data.name.trim(),
      title: data.title?.trim() || "Diş Hekimi",
      clinicRole: data.role?.trim() || "Hekim",
      specialty: data.specialty?.trim() || undefined,
      phone: data.phone?.trim() || undefined,
      clinicName: data.clinicName?.trim() || undefined,
    });
    if (error) return { ok: false, error: errorText(error, "Kayıt oluşturulamadı.") };
    await refetch();
    return { ok: true };
  };

  const updateDoctorProfile: AuthContextType["updateDoctorProfile"] = async (updated) => {
    // Email changes need verification, so only profile fields are editable here.
    const { error } = await authClient.updateUser({
      name: updated.name?.trim(),
      title: updated.title,
      clinicRole: updated.role,
      specialty: updated.specialty,
      phone: updated.phone,
      clinicName: updated.clinicName,
    });
    if (error) return { ok: false, error: errorText(error, "Profil güncellenemedi.") };
    await refetch();
    return { ok: true };
  };

  const logout = async () => {
    await authClient.signOut();
    setRegisteredUsers([]);
  };

  const switchUser = async (target: AuthUser) => {
    if (target.id === user.id) return;
    await authClient.signOut();
    window.location.href = `/login?email=${encodeURIComponent(target.email)}`;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        registeredUsers,
        isAuthenticated,
        isPending,
        isProfileModalOpen,
        openProfileModal: () => setIsProfileModalOpen(true),
        closeProfileModal: () => setIsProfileModalOpen(false),
        login,
        switchUser,
        register,
        updateDoctorProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
