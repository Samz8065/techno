'use client';

import { useParams, useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useProject, useProjects } from '@/hooks/use-projects';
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
import { Badge } from '@/components/ui/badge';
import { Loader2, Archive, Trash2 } from 'lucide-react';

const formSchema = z.object({
  name: z.string().min(3, 'Name must be at least 3 characters').max(50),
  description: z.string().max(500).optional(),
  color: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

export default function ProjectSettingsPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.projectId as string;
  const workspaceId = params.workspaceId as string;
  
  const { project } = useProject(projectId);
  const { updateProject, archiveProject, restoreProject, deleteProject, loading } = useProjects(workspaceId);

  const colors = [
    '#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b',
    '#10b981', '#06b6d4', '#f97316', '#6366f1',
  ];

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    values: {
      name: project?.name || '',
      description: project?.description || '',
      color: project?.color || colors[0],
    },
  });

  if (!project) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const onSubmit = async (data: FormData) => {
    try {
      await updateProject(projectId, data);
    } catch (error) {
      // Error handled by hook
    }
  };

  const handleArchive = async () => {
    if (confirm('Are you sure you want to archive this project?')) {
      try {
        await archiveProject(projectId);
      } catch (error) {
        // Error handled
      }
    }
  };

  const handleRestore = async () => {
    try {
      await restoreProject(projectId);
    } catch (error) {
      // Error handled
    }
  };

  const handleDelete = async () => {
    if (confirm('Are you sure you want to delete this project? This action cannot be undone.')) {
      try {
        await deleteProject(projectId);
        router.push(`/dashboard/${workspaceId}/projects`);
      } catch (error) {
        // Error handled
      }
    }
  };

  const isArchived = project.status === 'archived';

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b">
        <div className="container mx-auto px-4 py-4 sm:py-6">
          <h1 className="text-2xl sm:text-3xl font-bold">Project Settings</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">
            Manage your project settings and preferences
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6 sm:py-8 max-w-4xl space-y-4 sm:space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg sm:text-xl">General Settings</CardTitle>
            <CardDescription className="text-sm">
              Update your project name, description, and appearance
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 sm:space-y-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6">
                  <div
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg sm:rounded-xl flex items-center justify-center text-white font-bold text-xl sm:text-2xl flex-shrink-0"
                    style={{ backgroundColor: form.watch('color') || project.color || '#3b82f6' }}
                  >
                    {project.key}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium mb-2">Project Key</p>
                    <Badge variant="secondary" className="text-xs sm:text-sm">
                      {project.key}
                    </Badge>
                    <p className="text-xs text-muted-foreground mt-1">
                      The project key cannot be changed after creation
                    </p>
                  </div>
                </div>

                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Project Name</FormLabel>
                      <FormControl>
                        <Input placeholder="My Awesome Project" {...field} />
                      </FormControl>
                      <FormDescription className="text-xs">
                        This is your project&apos;s visible name.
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
                          placeholder="A brief description of your project..."
                          className="resize-none"
                          rows={4}
                          {...field}
                        />
                      </FormControl>
                      <FormDescription className="text-xs">
                        Help your team understand what this project is about.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="color"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Project Color</FormLabel>
                      <FormControl>
                        <div className="flex gap-1.5 sm:gap-2 flex-wrap">
                          {colors.map((color) => (
                            <button
                              key={color}
                              type="button"
                              className={`w-8 h-8 sm:w-10 sm:h-10 rounded-md transition-all ${
                                field.value === color
                                  ? 'ring-2 ring-offset-2 ring-primary scale-110'
                                  : 'hover:scale-105'
                              }`}
                              style={{ backgroundColor: color }}
                              onClick={() => field.onChange(color)}
                            />
                          ))}
                        </div>
                      </FormControl>
                      <FormDescription className="text-xs">
                        Choose a color to help identify your project
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end pt-4 border-t">
                  <Button type="submit" disabled={loading} size="sm" className="w-full sm:w-auto">
                    {loading ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>

        <Card className="border-orange-500">
          <CardHeader>
            <CardTitle className="text-orange-600 text-lg sm:text-xl">Project Actions</CardTitle>
            <CardDescription className="text-sm">
              Archive or delete this project
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {isArchived ? (
              <div>
                <h3 className="text-sm font-semibold mb-2">Restore Project</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Restore this project to make it active again.
                </p>
                <Button onClick={handleRestore} disabled={loading} size="sm" className="w-full sm:w-auto">
                  <Archive className="h-4 w-4 mr-2" />
                  Restore Project
                </Button>
              </div>
            ) : (
              <div>
                <h3 className="text-sm font-semibold mb-2">Archive Project</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Archive this project to hide it from active projects. You can restore it later.
                </p>
                <Button variant="outline" onClick={handleArchive} disabled={loading} size="sm" className="w-full sm:w-auto">
                  <Archive className="h-4 w-4 mr-2" />
                  Archive Project
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="text-destructive text-lg sm:text-xl">Danger Zone</CardTitle>
            <CardDescription className="text-sm">
              Permanently delete this project
            </CardDescription>
          </CardHeader>
          <CardContent>
            <h3 className="text-sm font-semibold mb-2">Delete Project</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Once you delete a project, there is no going back. Please be certain.
            </p>
            <Button variant="destructive" onClick={handleDelete} disabled={loading} size="sm" className="w-full sm:w-auto">
              <Trash2 className="h-4 w-4 mr-2" />
              Delete Project
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}