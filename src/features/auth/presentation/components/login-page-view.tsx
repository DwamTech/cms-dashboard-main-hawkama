"use client";
import { displayDigits } from "@/shared/lib/arabic-format";

import type { LoginFormProps } from "./login-form";
import { LoginForm } from "./login-form";
import { AuthShell } from "@/shared/components/layout/auth-shell";

export function LoginPageView({ onSubmit }: LoginFormProps) {
  return (
    <AuthShell
      title="أهلًا بعودتك"
      description="سجّل الدخول للمتابعة إلى لوحة التحكم"
      version={displayDigits("الإصدار ١.٠")}
    >
      <LoginForm onSubmit={onSubmit} />
    </AuthShell>
  );
}
