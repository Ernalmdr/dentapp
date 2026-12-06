import type { Metadata, Viewport } from "next";
import { Inter, DM_Serif_Display } from "next/font/google";
import "./globals.css";
import AppShell from "@/components/layout/AppShell";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { ModalProvider } from "@/components/modals/ModalContext";
import { AuthProvider } from "@/lib/auth-context";
import { AppointmentModal } from "@/components/modals/AppointmentModal";
import { CommandPalette } from "@/components/modals/CommandPalette";
import { ImageLightboxModal } from "@/components/modals/ImageLightboxModal";
import { ToastContainer } from "@/components/modals/ToastContainer";
import { SmsModal } from "@/components/modals/SmsModal";
import { AnamnesisModal } from "@/components/modals/AnamnesisModal";
import { MedicalReportModal } from "@/components/modals/MedicalReportModal";
import { PrintPreviewModal } from "@/components/modals/PrintPreviewModal";
import { StockOrderModal } from "@/components/modals/StockOrderModal";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const dmSerifDisplay = DM_Serif_Display({
  weight: "400",
  variable: "--font-dm-serif",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F3F0EA" },
    { media: "(prefers-color-scheme: dark)", color: "#0E1511" },
  ],
};

export const metadata: Metadata = {
  title: "DentaSphere — Klinik Yönetim Platformu",
  description: "Diş kliniği yönetim sistemi",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="tr"
      suppressHydrationWarning
      className={`${inter.variable} ${dmSerifDisplay.variable} h-full antialiased`}
    >
      <body className="flex h-full min-h-screen transition-colors duration-150 font-sans overflow-x-hidden">
        <ThemeProvider>
          {/* Auth wraps the global modals too: they pick the clinic's staff and the signed-in dentist. */}
          <AuthProvider>
            <ModalProvider>
              {/* AppShell handles auth pages vs dashboard layout */}
              <AppShell>{children}</AppShell>

              {/* Global Modals & Notifications */}
              <AppointmentModal />
              <CommandPalette />
              <ImageLightboxModal />
              <SmsModal />
              <AnamnesisModal />
              <MedicalReportModal />
              <PrintPreviewModal />
              <StockOrderModal />
              <ToastContainer />
            </ModalProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
