import type { Metadata } from "next";
import { AuthShell } from "@/components/auth-shell";
import { LoginCard } from "@/components/login-card";

export const metadata: Metadata = {
  title: "Sign in | SpotFix",
  description: "Sign in to SpotFix to manage campus facility reports.",
};

export default function LoginPage() {
  return (
    <AuthShell labelledBy="signin-title">
      <LoginCard />
    </AuthShell>
  );
}
