"use client";

import { FormEvent, Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { apiFetch, ApiError } from "@/lib/api-client";
import { Field, PasswordInput } from "@/components/form";
import { FormError } from "@/components/form-error";
import { SubmitButton } from "@/components/submit-button";
import { useLocale } from "@/lib/i18n/locale-context";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useLocale();
  const token = searchParams.get("token") ?? "";
  const [newPassword, setNewPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus("submitting");
    setError(null);
    try {
      await apiFetch("/auth/reset-password", { method: "POST", body: JSON.stringify({ token, newPassword }) });
      setStatus("done");
      setTimeout(() => router.push("/login"), 2000);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("misc.resetPassword.failed"));
      setStatus("error");
    }
  }

  if (!token) {
    return (
      <p className="text-sm text-red-400">
        {t("misc.resetPassword.invalidLink")}{" "}
        <Link href="/forgot-password" className="text-gold-400 hover:underline">
          {t("misc.resetPassword.requestNewLink")}
        </Link>
      </p>
    );
  }

  if (status === "done") {
    return <p className="text-sm text-green-400">{t("misc.resetPassword.success")}</p>;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Field label={t("misc.resetPassword.newPasswordLabel")}>
        <PasswordInput required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
      </Field>
      <FormError error={error} />
      <SubmitButton
        isSubmitting={status === "submitting"}
        idleLabel={t("misc.resetPassword.submit")}
        busyLabel={t("misc.resetPassword.saving")}
      />
    </form>
  );
}

export default function ResetPasswordPage() {
  const { t } = useLocale();
  return (
    <div className="mx-auto max-w-sm">
      <h1 className="mb-6 text-2xl font-semibold text-silver-300">{t("misc.resetPassword.heading")}</h1>
      <Suspense fallback={<p className="text-silver-500">{t("common.loading")}</p>}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}