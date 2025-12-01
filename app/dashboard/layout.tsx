import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { UserButton } from '@clerk/nextjs';
import Link from 'next/link';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { userId } =await auth();

  if (!userId) {
    redirect('/sign-in');
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 items-center">
          <div className="mr-4 flex">
            <Link href="/dashboard" className="mr-6 flex items-center space-x-2">
              <span className="font-bold text-xl">Nexus</span>
            </Link>
          </div>
          <div className="flex flex-1 items-center justify-end space-x-4">
            <UserButton afterSignOutUrl="/" />
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}