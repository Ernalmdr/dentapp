"use client";

import Link from "next/link";
import { FileText, MailPlus } from "lucide-react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthHeading, authPrimaryButton } from "@/components/auth/AuthUI";
import { Letterhead } from "@/components/auth/stage-objects";
import { CLINIC_PANEL } from "@/components/auth/panels";

/** /register without an invitation while the operator opens the clinics. */
export function SignupClosed() {
  return (
    <AuthLayout panel={CLINIC_PANEL} stage={{ chip: "Belgeleriniz bu başlıkla çıkacak", icon: FileText, object: <Letterhead /> }}>
      <AuthHeading title="Kayıt Davetle Açılıyor" icon={MailPlus}>
        Yeni hesaplar yalnızca davet bağlantısıyla oluşturulur. Bir klinikte çalışıyorsanız klinik yöneticinizden davet isteyin; davet
        e-postanıza gelir.
      </AuthHeading>
      <Link href="/login" className={authPrimaryButton}>
        Girişe Dön
      </Link>
    </AuthLayout>
  );
}
