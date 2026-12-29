import { LoginExperience } from "@/components/auth/LoginExperience";
import { DEMO_ACCOUNTS } from "@/lib/demo-credentials";

export default function LoginPage() {
  return <LoginExperience demoAccounts={DEMO_ACCOUNTS} />;
}
