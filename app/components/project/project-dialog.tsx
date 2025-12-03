/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { useProjects } from '@/hooks/use-projects';
import { CreateProjectDto } from '@/types/project';
import { cn } from '@/lib/utils';

export function CreateProjectDialog() {
  const { createProject, loading } = useProjects(null);

  const [open, setOpen] = useState(false);

  const [form, setForm] = useState<CreateProjectDto>({
    name: '',
    description: '',
    startDate: undefined,
    endDate: undefined,
    color: undefined,
  });

  const handleSubmit = async () => {
    if (!form.name.trim()) return;

    await createProject(form);
    setOpen(false);

    setForm({
      name: '',
      description: '',
      startDate: undefined,
      endDate: undefined,
      color: undefined,
      iconUrl: undefined,
    });
  };

  const handleChange = (field: keyof CreateProjectDto, value: any) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="w-full sm:w-auto">+ New Project</Button>
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create New Project</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">

          {/* NAME */}
          <div>
            <label className="text-sm font-medium">Project Name</label>
            <Input
              placeholder="e.g., Marketing Dashboard"
              value={form.name}
              onChange={(e) => handleChange('name', e.target.value)}
            />
          </div>

          {/* DESCRIPTION */}
          <div>
            <label className="text-sm font-medium">Description</label>
            <Textarea
              placeholder="Optional project summary..."
              value={form.description}
              onChange={(e) => handleChange('description', e.target.value)}
            />
          </div>

          {/* DATE RANGE */}
          <div className="grid grid-cols-2 gap-3">

            {/* START */}
            <div>
              <label className="text-sm font-medium">Start Date</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      'w-full justify-start text-left font-normal',
                      !form.startDate && 'text-muted-foreground'
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {form.startDate ? format(new Date(form.startDate), 'PPP') : 'Pick a date'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent>
                  <Calendar
                    mode="single"
                    selected={form.startDate ? new Date(form.startDate) : undefined}
                    onSelect={(d) => handleChange('startDate', d?.toISOString())}
                  />
                </PopoverContent>
              </Popover>
            </div>

            {/* END */}
            <div>
              <label className="text-sm font-medium">End Date</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      'w-full justify-start text-left font-normal',
                      !form.endDate && 'text-muted-foreground'
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {form.endDate ? format(new Date(form.endDate), 'PPP') : 'Pick a date'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent>
                  <Calendar
                    mode="single"
                    selected={form.endDate ? new Date(form.endDate) : undefined}
                    onSelect={(d) => handleChange('endDate', d?.toISOString())}
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {/* COLOR PICKER */}
          <div>
            <label className="text-sm font-medium">Color (Optional)</label>
            <Input
              type="color"
              value={form.color || '#6366f1'}
              onChange={(e) => handleChange('color', e.target.value)}
              className="h-10 cursor-pointer"
            />
          </div>

          {/* ACTIONS */}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button disabled={loading} onClick={handleSubmit}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Create'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
