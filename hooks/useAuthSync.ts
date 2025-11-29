"use client";

import { useEffect } from "react";
import { useAuth, useUser } from "@clerk/nextjs";
import { useAuthStore } from "../store/auth-store";

export function useAuthSync() {
  const { user } = useUser();
  const { getToken } = useAuth();

  const setClerkUser = useAuthStore((s) => s.setClerkUser);
  const setToken = useAuthStore((s) => s.setToken);
  const syncUser = useAuthStore((s) => s.syncUser);

  useEffect(() => {
    async function run() {
      setClerkUser(user ?? null);

      if (user) {
        const token = await getToken();
        setToken(token ?? null);

        await syncUser();
      }
    }

    run();
  }, [user, getToken, setClerkUser, setToken, syncUser]);
}
