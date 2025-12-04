'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Workspace } from '@/types/workspace';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { useWorkspaces } from '@/hooks/use-workspace';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Upload, Trash2 } from 'lucide-react';
import { DeleteWorkspaceDialog } from './delete-workspace-dialog';

const formSchema = z.object({
  name: z.string().min(3, 'Name must be at least 3 characters').max(50),
  description: z.string().max(500).optional(),
  logoUrl: z.string().url('Must be a valid URL').optional().or(z.literal('')),
});

type FormData = z.infer<typeof formSchema>;

interface WorkspaceGeneralSettingsProps {
  workspace: Workspace;
}

export function WorkspaceGeneralSettings({ workspace }: WorkspaceGeneralSettingsProps) {
  const { updateWorkspace, loading } = useWorkspaces();

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: workspace.name,
      description: workspace.description || '',
      logoUrl: workspace.logoUrl || '',
    },
  });

  const onSubmit = async (data: FormData) => {
    try {
      await updateWorkspace(workspace.id, {
        ...data,
        logoUrl: data.logoUrl || undefined,
      });
    } catch (error) {
      // Error handled by hook
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-lg sm:text-xl">General Settings</CardTitle>
          <CardDescription className="text-sm">
            Update your workspace name, description, and logo
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 sm:space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6">
                <Avatar className="h-16 w-16 sm:h-20 sm:w-20 flex-shrink-0">
                  <AvatarImage src={form.watch('logoUrl') || workspace.logoUrl || undefined} />
                  <AvatarFallback className="bg-primary text-primary-foreground text-xl sm:text-2xl">
                    {getInitials(form.watch('name'))}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 w-full">
                  <FormField
                    control={form.control}
                    name="logoUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Workspace Logo</FormLabel>
                        <FormControl>
                          <div className="flex gap-2">
                            <Input placeholder="https://example.com/logo.png" {...field} />
                            <Button type="button" variant="outline" size="icon" className="flex-shrink-0">
                              <Upload className="h-4 w-4" />
                            </Button>
                          </div>
                        </FormControl>
                        <FormDescription className="text-xs">
                          Enter a URL or upload an image (upload feature coming soon)
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Workspace Name</FormLabel>
                    <FormControl>
                      <Input placeholder="My Awesome Workspace" {...field} />
                    </FormControl>
                    <FormDescription className="text-xs">
                      This is your workspace&apos;s visible name within Nexus.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="A brief description of your workspace..."
                        className="resize-none"
                        rows={4}
                        {...field}
                      />
                    </FormControl>
                    <FormDescription className="text-xs">
                      Help your team understand what this workspace is for.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex flex-col gap-3 pt-4 border-t sm:flex-row sm:justify-between sm:items-center">
                <p className="text-xs sm:text-sm text-muted-foreground order-2 sm:order-1">
                  Workspace ID: <code className="bg-muted px-2 py-1 rounded text-xs break-all">{workspace.id}</code>
                </p>
                <Button type="submit" disabled={loading} size="sm" className="w-full sm:w-auto order-1 sm:order-2">
                  {loading ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      <Card className="border-destructive">
        <CardHeader>
          <CardTitle className="text-destructive text-lg sm:text-xl">Danger Zone</CardTitle>
          <CardDescription className="text-sm">
            Permanently delete this workspace
          </CardDescription>
        </CardHeader>
        <CardContent>
          <h3 className="text-sm font-semibold mb-2">Delete Workspace</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Once you delete a workspace, there is no going back. This will permanently delete all projects, boards, and associated data. Please be certain.
          </p>
          <DeleteWorkspaceDialog workspace={workspace}>
            <Button variant="destructive" size="sm" className="w-full sm:w-auto">
              <Trash2 className="h-4 w-4 mr-2" />
              Delete Workspace
            </Button>
          </DeleteWorkspaceDialog>
        </CardContent>
      </Card>
    </>
  );
}