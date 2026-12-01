import type { Metadata } from "next";
import { AuthShell } from "@/components/auth-shell";
import { RegisterForm } from "@/components/register-form";

export const metadata: Metadata = {
  title: "Register | SpotFix",
  description: "Create a SpotFix campus facilities account.",
};

export default function RegisterPage() {
  return (
    <AuthShell labelledBy="register-title">
      <RegisterForm />
    </AuthShell>
  );
}
