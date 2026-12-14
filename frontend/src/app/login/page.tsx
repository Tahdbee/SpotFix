import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { LoginCard } from "@/components/login-card";
import { getSession, roleDestinations } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Sign in | SpotFix",
  description: "Sign in to SpotFix to manage campus facility reports.",
};

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginView />}>
      <AuthenticatedLoginPage />
    </Suspense>
  );
}

async function AuthenticatedLoginPage() {
  const session = await getSession();
  if (session) {
    redirect(roleDestinations[session.role]);
  }

  return <LoginView />;
}

function LoginView() {
  return (
    <AuthShell labelledBy="signin-title">
      <LoginCard />
    </AuthShell>
  );
}
