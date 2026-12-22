import React from "react";
import Link from "next/link";
import { connection } from "next/server";
import { MailPlus } from "lucide-react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthHeading, authPrimaryButton } from "@/components/auth/AuthUI";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { CLINIC_PANEL } from "@/components/auth/panels";
import { isSignupOpen } from "@/lib/server/auth";

/** Sign-up. Without an invitation it is normally closed: the operator opens clinics (npm run db:create-clinic). */
export default function RegisterPage({ searchParams }: { searchParams: Promise<{ invitation?: string | string[] }> }) {
  return (
    <React.Suspense fallback={null}>
      <Register searchParams={searchParams} />
    </React.Suspense>
  );
}

async function Register({ searchParams }: { searchParams: Promise<{ invitation?: string | string[] }> }) {
  const { invitation } = await searchParams;
  if (typeof invitation === "string" && invitation) return <RegisterForm invitationId={invitation} />;
  await connection();
  if (await isSignupOpen()) return <RegisterForm />;
  return (
    <AuthLayout panel={CLINIC_PANEL}>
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
