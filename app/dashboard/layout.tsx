import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { UserButton } from '@clerk/nextjs';
import Link from 'next/link';
import { Hexagon } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';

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
        <div className="container flex h-16 items-center px-4 sm:px-6 lg:px-8">
          <div className="flex items-center">
            <Link 
              href="/dashboard" 
              className="flex items-center space-x-2 hover:opacity-80 transition-opacity group"
            >
              <div className="relative">
                <Hexagon className="h-7 w-7 text-primary fill-primary/10 group-hover:fill-primary/20 transition-colors" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="h-2 w-2 rounded-full bg-primary" />
                </div>
              </div>
              <span className="font-bold text-xl bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">
                Nexus
              </span>
            </Link>
          </div>
          <div className="flex flex-1 items-center justify-end gap-3">
            <ThemeToggle />
            <UserButton 
              afterSignOutUrl="/"
              appearance={{
                elements: {
                  avatarBox: "h-9 w-9"
                }
              }}
            />
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}