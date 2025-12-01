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
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center gap-4 mb-8">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => router.push(`/dashboard/${workspaceId}`)}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Workspace Settings</h1>
          <p className="text-muted-foreground">
            Manage your workspace settings and members
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
        <TabsList>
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
  );
}