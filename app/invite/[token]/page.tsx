/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@clerk/nextjs';
import { useWorkspaceInvites } from '@/hooks/use-workspace';
import { WorkspaceInvite } from '@/types/workspace';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Loader2, Users, FolderKanban, Check } from 'lucide-react';

export default function InvitePage() {
  const params = useParams();
  const router = useRouter();
  const { isSignedIn, isLoaded } = useAuth();
  const token = params.token as string;
  
  const { getInvite, acceptInvite } = useWorkspaceInvites();
  
  const [invite, setInvite] = useState<WorkspaceInvite | null>(null);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchInvite = async () => {
      try {
        setLoading(true);
        const data = await getInvite(token);
        setInvite(data);
      } catch (error: any) {
        setError(error.response?.data?.error || 'Invalid or expired invite');
      } finally {
        setLoading(false);
      }
    };

    fetchInvite();
  }, [token]);

  const handleAccept = async () => {
    if (!isSignedIn) {
      router.push(`/sign-in?redirect_url=/invite/${token}`);
      return;
    }

    setAccepting(true);
    try {
      await acceptInvite(token);
      router.push(`/dashboard/${invite?.workspace?.id}`);
    } catch (error) {
      // Error handled by hook
      setAccepting(false);
    }
  };

  if (!isLoaded || loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !invite) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-destructive">Invalid Invite</CardTitle>
            <CardDescription>
              {error || 'This invitation link is invalid or has expired.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => router.push('/dashboard')} className="w-full">
              Go to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-background p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <Avatar className="h-20 w-20">
              <AvatarImage src={invite.workspace?.logoUrl || undefined} />
              <AvatarFallback className="bg-primary text-primary-foreground text-2xl">
                {getInitials(invite.workspace?.name || 'W')}
              </AvatarFallback>
            </Avatar>
          </div>
          <CardTitle className="text-2xl">
            You&apos;ve been invited to join {invite.workspace?.name}
          </CardTitle>
          <CardDescription>
            {invite.workspace?.owner?.name} has invited you to collaborate in their workspace
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {invite.workspace?.description && (
            <div className="text-center">
              <p className="text-muted-foreground">{invite.workspace.description}</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col items-center p-4 rounded-lg border">
              <Users className="h-8 w-8 text-muted-foreground mb-2" />
              <p className="text-2xl font-bold">
                {invite.workspace?._count?.members || 0}
              </p>
              <p className="text-sm text-muted-foreground">Members</p>
            </div>
            <div className="flex flex-col items-center p-4 rounded-lg border">
              <FolderKanban className="h-8 w-8 text-muted-foreground mb-2" />
              <p className="text-2xl font-bold">
                {invite.workspace?._count?.projects || 0}
              </p>
              <p className="text-sm text-muted-foreground">Projects</p>
            </div>
          </div>

          <div className="bg-muted rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Your role</p>
                <p className="text-sm text-muted-foreground">
                  You&apos;ll join as a <Badge variant="secondary">{invite.role}</Badge>
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {isSignedIn ? (
              <Button 
                onClick={handleAccept} 
                disabled={accepting}
                className="w-full"
                size="lg"
              >
                {accepting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Accepting...
                  </>
                ) : (
                  <>
                    <Check className="mr-2 h-4 w-4" />
                    Accept Invitation
                  </>
                )}
              </Button>
            ) : (
              <Button
                onClick={() => router.push(`/sign-in?redirect_url=/invite/${token}`)}
                className="w-full"
                size="lg"
              >
                Sign in to Accept
              </Button>
            )}
            <Button 
              variant="outline" 
              onClick={() => router.push('/')}
              className="w-full"
            >
              Decline
            </Button>
          </div>

          <p className="text-xs text-center text-muted-foreground">
            This invitation was sent to{' '}
            <span className="font-medium">{invite.email}</span>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}