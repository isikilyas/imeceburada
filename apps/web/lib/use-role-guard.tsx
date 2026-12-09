"use client";

import { ReactNode } from "react";
import { UserRole } from "@imeceburada/shared";
import { useAuth } from "@/lib/auth-context";
import { FormSkeleton } from "@/components/form-skeleton";

/**
 * Her rol-korumalı sayfanın başında tekrarlanan "yükleniyor / yetkisiz"
 * iskeletini tek yere toplar. Kullanım:
 *   const guard = useRoleGuard("COMPANY", t("dashboard.company.roleGuard"));
 *   if (guard) return guard;
 */
export function useRoleGuard(allowedRoles: UserRole | UserRole[], message: ReactNode): ReactNode | null {
  const { user, isLoading: authLoading } = useAuth();
  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
  if (authLoading) return <FormSkeleton rows={5} />;
  if (!user || !roles.includes(user.role)) return <p className="text-silver-500">{message}</p>;
  return null;
}
