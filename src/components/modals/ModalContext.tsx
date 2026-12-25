"use client";

import React, { createContext, useContext, useState, useEffect, useRef } from "react";

export interface LightboxData {
  isOpen: boolean;
  imageSrc: string;
  title: string;
  patientName: string;
  date: string;
  type: string;
  /** A second image of the same patient, shown next to the first. */
  compareWith?: { imageSrc: string; date: string };
}

export interface ToastData {
  id: string;
  message: string;
  type: "success" | "info" | "warning" | "error";
}

export interface PrintDocumentData {
  isOpen: boolean;
  type: "prescription" | "invoice" | "receipt" | "patient_card" | "consent" | "report" | "kvkk" | "info";
  title: string;
  patientName: string;
  date: string;
  doctorName?: string;
  items?: Array<{ name: string; detail?: string; price?: number | string }>;
  total?: number | string;
  extraInfo?: Record<string, string>;
  /** Free text printed under the info grid, one paragraph each. */
  paragraphs?: string[];
}

/** A document with its own layout (src/components/documents), shown in the print preview. */
export interface PrintDocument {
  title: string;
  content: React.ReactNode;
}

export interface SmsData {
  isOpen: boolean;
  patientName: string;
  phone: string;
}

export interface ReportData {
  isOpen: boolean;
  patientId: string;
  patientName: string;
  tcNo?: string;
}

/** What the new appointment form opens filled in with. */
export interface AppointmentPreset {
  patient?: { id: string; name: string; phone?: string };
  /** YYYY-MM-DD, clinic time. */
  date?: string;
  /** HH:MM */
  time?: string;
  dentistId?: string;
}

/** Search opened to choose a patient, who is then shown on one page of their card. */
export interface PatientPick {
  title: string;
  /** Page under /hastalar/<id>/, e.g. "recete". */
  page: string;
}

export interface ConfirmRequest {
  title: string;
  /** The record the step is about, shown above the description. */
  record?: { name: string; detail?: string };
  description: string;
  /** Adds the line that says so. */
  irreversible?: boolean;
  /** Names the step itself, e.g. "Hastayı Sil". */
  confirmLabel: string;
  /** "primary" for a step that creates something rather than losing it. */
  tone?: "danger" | "primary";
}

interface ModalContextType {
  // Confirmation
  confirmRequest: ConfirmRequest | null;
  /** Asks before a step that cannot be undone; resolves to the person's answer. */
  confirm: (request: ConfirmRequest) => Promise<boolean>;
  answerConfirm: (ok: boolean) => void;

  // Appointment Modal
  isAppointmentModalOpen: boolean;
  appointmentPreset: AppointmentPreset;
  openAppointmentModal: (preset?: AppointmentPreset) => void;
  closeAppointmentModal: () => void;

  // Command Palette
  isCommandPaletteOpen: boolean;
  patientPick: PatientPick | null;
  openCommandPalette: (pick?: PatientPick) => void;
  closeCommandPalette: () => void;

  // Notifications
  isNotificationsOpen: boolean;
  toggleNotifications: () => void;
  closeNotifications: () => void;

  // Shortcuts App Grid
  isShortcutsOpen: boolean;
  toggleShortcuts: () => void;
  closeShortcuts: () => void;

  // Lightbox
  lightboxData: LightboxData;
  openLightbox: (data: Omit<LightboxData, "isOpen">) => void;
  closeLightbox: () => void;

  // SMS Modal
  smsData: SmsData;
  openSmsModal: (patientName: string, phone: string) => void;
  closeSmsModal: () => void;

  // Medical Report Modal
  reportData: ReportData;
  openReportModal: (patientId: string, patientName: string, tcNo?: string) => void;
  closeReportModal: () => void;

  // Print Preview Modal
  printData: PrintDocumentData;
  openPrintPreview: (data: Omit<PrintDocumentData, "isOpen">) => void;
  /** The designed document in the preview; null when it shows `printData`. */
  printDocument: PrintDocument | null;
  openPrintDocument: (document: PrintDocument) => void;
  closePrintPreview: () => void;


  // Toast
  toasts: ToastData[];
  showToast: (message: string, type?: ToastData["type"]) => void;
  removeToast: (id: string) => void;
}

const MAX_TOASTS = 3;

const ModalContext = createContext<ModalContextType | undefined>(undefined);

export function ModalProvider({ children }: { children: React.ReactNode }) {
  const [isAppointmentModalOpen, setIsAppointmentModalOpen] = useState(false);
  const [appointmentPreset, setAppointmentPreset] = useState<AppointmentPreset>({});

  const [confirmRequest, setConfirmRequest] = useState<ConfirmRequest | null>(null);
  const confirmResolver = useRef<((ok: boolean) => void) | null>(null);
  const answerConfirm = (ok: boolean) => {
    confirmResolver.current?.(ok);
    confirmResolver.current = null;
    setConfirmRequest(null);
  };
  const confirm = (request: ConfirmRequest) =>
    new Promise<boolean>((resolve) => {
      confirmResolver.current?.(false);
      confirmResolver.current = resolve;
      setConfirmRequest(request);
    });

  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [patientPick, setPatientPick] = useState<PatientPick | null>(null);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);

  const [lightboxData, setLightboxData] = useState<LightboxData>({
    isOpen: false,
    imageSrc: "",
    title: "",
    patientName: "",
    date: "",
    type: "",
  });

  const [printDocument, setPrintDocument] = useState<PrintDocument | null>(null);

  const [smsData, setSmsData] = useState<SmsData>({
    isOpen: false,
    patientName: "",
    phone: "",
  });

  const [reportData, setReportData] = useState<ReportData>({
    isOpen: false,
    patientId: "",
    patientName: "",
  });

  const [printData, setPrintData] = useState<PrintDocumentData>({
    isOpen: false,
    type: "prescription",
    title: "",
    patientName: "",
    date: "",
  });


  const [toasts, setToasts] = useState<ToastData[]>([]);

  // Keyboard shortcut Ctrl+K or Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setPatientPick(null);
        setIsCommandPaletteOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        // The confirmation is on top of whatever asked for it, so it closes alone.
        if (confirmResolver.current) {
          confirmResolver.current(false);
          confirmResolver.current = null;
          setConfirmRequest(null);
          return;
        }
        setIsCommandPaletteOpen(false);
        setIsAppointmentModalOpen(false);
        setIsNotificationsOpen(false);
        setIsShortcutsOpen(false);
        setLightboxData((prev) => ({ ...prev, isOpen: false }));
        setSmsData((prev) => ({ ...prev, isOpen: false }));
        setReportData((prev) => ({ ...prev, isOpen: false }));
        setPrintData((prev) => ({ ...prev, isOpen: false }));
        setPrintDocument(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const openAppointmentModal = (preset: AppointmentPreset = {}) => {
    setAppointmentPreset(preset);
    setIsAppointmentModalOpen(true);
    setIsNotificationsOpen(false);
    setIsShortcutsOpen(false);
  };
  const closeAppointmentModal = () => setIsAppointmentModalOpen(false);

  const openCommandPalette = (pick?: PatientPick) => {
    setPatientPick(pick ?? null);
    setIsCommandPaletteOpen(true);
  };
  const closeCommandPalette = () => setIsCommandPaletteOpen(false);

  const toggleNotifications = () => {
    setIsNotificationsOpen((prev) => !prev);
    setIsShortcutsOpen(false);
  };
  const closeNotifications = () => setIsNotificationsOpen(false);

  const toggleShortcuts = () => {
    setIsShortcutsOpen((prev) => !prev);
    setIsNotificationsOpen(false);
  };
  const closeShortcuts = () => setIsShortcutsOpen(false);

  const openLightbox = (data: Omit<LightboxData, "isOpen">) => {
    setLightboxData({ ...data, isOpen: true });
  };
  const closeLightbox = () => {
    setLightboxData((prev) => ({ ...prev, isOpen: false }));
  };

  const openSmsModal = (patientName: string, phone: string) => {
    setSmsData({ isOpen: true, patientName, phone });
  };
  const closeSmsModal = () => {
    setSmsData((prev) => ({ ...prev, isOpen: false }));
  };

  const openReportModal = (patientId: string, patientName: string, tcNo?: string) => {
    setReportData({ isOpen: true, patientId, patientName, tcNo });
  };
  const closeReportModal = () => {
    setReportData((prev) => ({ ...prev, isOpen: false }));
  };

  const openPrintPreview = (data: Omit<PrintDocumentData, "isOpen">) => {
    setPrintDocument(null);
    setPrintData({ ...data, isOpen: true });
  };
  const openPrintDocument = (document: PrintDocument) => setPrintDocument(document);
  const closePrintPreview = () => {
    setPrintDocument(null);
    setPrintData((prev) => ({ ...prev, isOpen: false }));
  };


  const showToast = (message: string, type: ToastData["type"] = "success") => {
    const id = Math.random().toString(36).substring(2, 9);
    // Newest first; ToastContainer removes each one when its time is up.
    setToasts((prev) => [{ id, message, type }, ...prev].slice(0, MAX_TOASTS));
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <ModalContext.Provider
      value={{
        confirmRequest,
        confirm,
        answerConfirm,
        isAppointmentModalOpen,
        appointmentPreset,
        openAppointmentModal,
        closeAppointmentModal,
        isCommandPaletteOpen,
        patientPick,
        openCommandPalette,
        closeCommandPalette,
        isNotificationsOpen,
        toggleNotifications,
        closeNotifications,
        isShortcutsOpen,
        toggleShortcuts,
        closeShortcuts,
        lightboxData,
        openLightbox,
        closeLightbox,
        smsData,
        openSmsModal,
        closeSmsModal,
        reportData,
        openReportModal,
        closeReportModal,
        printData,
        openPrintPreview,
        printDocument,
        openPrintDocument,
        closePrintPreview,
        toasts,
        showToast,
        removeToast,
      }}
    >
      {children}
    </ModalContext.Provider>
  );
}

export function useModal() {
  const context = useContext(ModalContext);
  if (!context) {
    throw new Error("useModal must be used within a ModalProvider");
  }
  return context;
}
