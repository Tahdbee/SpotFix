import { AuthShell } from "@/components/auth-shell";
import { LoginCard } from "@/components/login-card";

export default function Home() {
  return (
    <AuthShell labelledBy="signin-title">
      <LoginCard />
    </AuthShell>
  );
}
