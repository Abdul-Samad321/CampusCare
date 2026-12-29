import { LoginExperience } from "@/components/auth/LoginExperience";
import { DEMO_ACCOUNTS } from "@/lib/demo-credentials";

export default function LoginPage() {
  const demoAccounts =
    process.env.NODE_ENV === "production" ? [] : DEMO_ACCOUNTS;

  return <LoginExperience demoAccounts={demoAccounts} />;
}
