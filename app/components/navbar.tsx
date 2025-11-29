// app/components/Navbar.tsx
"use client";

import { UserButton } from "@clerk/nextjs";

export function Navbar() {
  return (
    <header className="w-full border-b px-4 py-3 flex items-center justify-between">
      <div className="font-semibold text-lg">Nexus</div>
      <div>
        <UserButton/>
      </div>
    </header>
  );
}
