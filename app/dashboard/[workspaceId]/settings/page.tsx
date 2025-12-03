/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useWorkspace, useWorkspaceMembers } from '@/hooks/use-workspace';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, ArrowLeft } from 'lucide-react';
import { WorkspaceGeneralSettings } from '@/app/components/workspace/workspace-general-settings';
import { WorkspaceMembersSettings } from '@/app/components/workspace/workspace-members-settings';

export default function SettingsPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const workspaceId = params.workspaceId as string;
  const activeTab = searchParams.get('tab') || 'general';
  
  const { workspace, fetchWorkspace } = useWorkspace(workspaceId);
  const { members, fetchMembers } = useWorkspaceMembers(workspaceId);

  useEffect(() => {
    fetchWorkspace();
    fetchMembers();
  }, [workspaceId]);

  const handleTabChange = (value: string) => {
    router.push(`/dashboard/${workspaceId}/settings?tab=${value}`);
  };

  if (!workspace) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6 sm:py-8">
      <div className="flex items-center gap-3 sm:gap-4 mb-6 sm:mb-8">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => router.push(`/dashboard/${workspaceId}`)}
          className="flex-shrink-0"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold truncate">Workspace Settings</h1>
          <p className="text-sm sm:text-base text-muted-foreground truncate">
            Manage your workspace settings and members
          </p>
        </div>
      </div>

      {/* Mobile view with tabs */}
      <div className="sm:hidden">
        <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="members">Members</TabsTrigger>
          </TabsList>

          <TabsContent value="general">
            <WorkspaceGeneralSettings workspace={workspace} />
          </TabsContent>

          <TabsContent value="members">
            <WorkspaceMembersSettings workspace={workspace} members={members} />
          </TabsContent>
        </Tabs>
      </div>

      {/* Desktop view - stacked, no tabs */}
      <div className="hidden sm:block space-y-6">
        <WorkspaceGeneralSettings workspace={workspace} />
        <WorkspaceMembersSettings workspace={workspace} members={members} />
      </div>
    </div>
  );
}