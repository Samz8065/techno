"use client";

import { useAuthSync } from "@/hooks/useAuthSync";

export function AuthSyncProvider() {
  useAuthSync();
  return null;
}
