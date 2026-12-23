import React from "react";
import { connection } from "next/server";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { SignupClosed } from "@/components/auth/SignupClosed";
import { isSignupOpen } from "@/lib/server/auth";

type Props = { searchParams: Promise<{ invitation?: string | string[] }> };

/** Sign-up. Without an invitation it is normally closed: the operator opens clinics (npm run db:create-clinic). */
export default function RegisterPage(props: Props) {
  return (
    <React.Suspense fallback={null}>
      <Register {...props} />
    </React.Suspense>
  );
}

async function Register({ searchParams }: Props) {
  const { invitation } = await searchParams;
  if (typeof invitation === "string" && invitation) return <RegisterForm invitationId={invitation} />;
  await connection();
  return (await isSignupOpen()) ? <RegisterForm /> : <SignupClosed />;
}
