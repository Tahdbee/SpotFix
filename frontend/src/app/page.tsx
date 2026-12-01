import { Suspense } from "react";
import { getSession, roleDestinations } from "@/lib/auth";
import { AuthShell } from "@/components/auth-shell";
import { LoginCard } from "@/components/login-card";
import { redirect } from "next/navigation";

export default function Home() {
  return (
    <Suspense fallback={<LoginView />}>
      <AuthenticatedHome />
    </Suspense>
  );
}

async function AuthenticatedHome() {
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
