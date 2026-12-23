"use client";

import { useRouter } from "next/navigation";
import { CalendarPlus, FileEdit, UploadCloud, UserPlus, type LucideIcon } from "lucide-react";
import { useModal } from "@/components/modals/ModalContext";

export interface QuickAction {
  title: string;
  desc: string;
  icon: LucideIcon;
  run: () => void;
}

/** The daily tasks offered on the dashboard and in the top bar's shortcuts. */
export function useQuickActions(): QuickAction[] {
  const router = useRouter();
  const { openAppointmentModal, openCommandPalette } = useModal();
  return [
    { title: "Yeni Hasta", desc: "Hasta kartı aç", icon: UserPlus, run: () => router.push("/hastalar?yeni=1") },
    { title: "Randevu Oluştur", desc: "Takvime randevu ekle", icon: CalendarPlus, run: () => openAppointmentModal() },
    { title: "Görüntü Yükle", desc: "Röntgen veya fotoğraf", icon: UploadCloud, run: () => router.push("/goruntuler?yeni=1") },
    { title: "Reçete Yaz", desc: "Önce hasta seçilir", icon: FileEdit, run: () => openCommandPalette({ title: "Reçete yazılacak hastayı seçin", page: "recete" }) },
  ];
}
