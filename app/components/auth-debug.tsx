"use client";

import { useAuthStore } from "@/store/auth-store";
import { useUser } from "@clerk/nextjs";
import { useEffect, useState } from "react";

export function AuthDebug() {
  const { user } = useUser();
  const backendUser = useAuthStore((s) => s.backendUser);
  const token = useAuthStore((s) => s.token);
  const loading = useAuthStore((s) => s.loading);
  const [apiUrl, setApiUrl] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setApiUrl(process.env.NEXT_PUBLIC_API_URL || "NOT SET");
  }, []);

  if (!user) return null;

  return (
    <div className="fixed bottom-4 right-4 bg-black text-white p-4 rounded-lg shadow-lg max-w-md text-xs">
      <h3 className="font-bold mb-2">🔍 Auth Debug</h3>
      <div className="space-y-1">
        <p>✅ Clerk User: {user.id}</p>
        <p>🔑 Token: {token ? "✅ Present" : "❌ Missing"}</p>
        <p>🗄️ Backend User: {backendUser ? `✅ ${backendUser.id}` : "❌ Missing"}</p>
        <p>⏳ Loading: {loading ? "Yes" : "No"}</p>
        <p>🌐 API URL: {apiUrl}</p>
      </div>
    </div>
  );
}
