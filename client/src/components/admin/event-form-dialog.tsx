import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type Resolver } from 'react-hook-form';
import { z } from 'zod';
import { CalendarPlus, Save } from 'lucide-react';
import { toast } from 'sonner';
import { asApiError, isValidationError } from '@/lib/api';
import { fromDateTimeLocal, toDateTimeLocal } from '@/lib/format';
import { useCreateEvent, useUpdateEvent, type EventPayload } from '@/lib/queries';
import { CATEGORIES, CATEGORY_LABELS, type EventItem } from '@/types';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { FieldError } from '@/components/field-error';

const eventSchema = z.object({
  eventCode: z
    .string()
    .trim()
    .min(4, 'Use at least 4 characters.')
    .max(24, 'Keep it under 24 characters.')
    .regex(/^[A-Z0-9-]+$/, 'Letters, numbers, and dashes only.'),
  name: z.string().trim().min(3, 'Give the event a name.').max(160, 'That name is a little long.'),
  description: z.string().max(2000, 'Keep the description under 2000 characters.'),
  venue: z
    .string()
    .trim()
    .min(2, 'Where is it happening?')
    .max(160, 'That venue name is too long.'),
  category: z.enum(CATEGORIES),
  startAt: z.string().min(1, 'Pick a date and time.'),
  ticketPrice: z.coerce
    .number({ error: 'Enter a ticket price.' })
    .min(0, 'Price cannot be negative.')
    .max(1_000_000, 'That price is too high.')
    .refine((value) => Math.abs(Math.round(value * 100) - value * 100) < 1e-8, {
      message: 'Use at most two decimal places.',
    }),
  seatsTotal: z.coerce
    .number({ error: 'Enter a seat count.' })
    .int('Use a whole number.')
    .min(1, 'At least one seat.')
    .max(100_000, 'That many seats are not supported.'),
});

type EventFormValues = z.infer<typeof eventSchema>;

interface EventFormDialogProps {
  event: EventItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EventFormDialog({ event, open, onOpenChange }: EventFormDialogProps) {
  const createEvent = useCreateEvent();
  const updateEvent = useUpdateEvent();
  const [serverError, setServerError] = useState<string | null>(null);
  const editing = Boolean(event);

  const form = useForm<EventFormValues>({
    // z.coerce fields accept unknown input, so pin the resolver to the form shape.
    resolver: zodResolver(eventSchema) as Resolver<EventFormValues>,
    defaultValues: event
      ? {
          eventCode: event.eventCode,
          name: event.name,
          description: event.description,
          venue: event.venue,
          category: event.category,
          startAt: toDateTimeLocal(event.startAt),
          ticketPrice: event.ticketPrice,
          seatsTotal: event.seatsTotal,
        }
      : {
          eventCode: '',
          name: '',
          description: '',
          venue: '',
          category: 'concert',
          startAt: '',
          ticketPrice: 500,
          seatsTotal: 100,
        },
  });

  async function onSubmit(values: EventFormValues) {
    setServerError(null);
    const payload: EventPayload = {
      eventCode: values.eventCode.toUpperCase(),
      name: values.name,
      description: values.description,
      venue: values.venue,
      category: values.category,
      startAt: fromDateTimeLocal(values.startAt),
      ticketPrice: values.ticketPrice,
      seatsTotal: values.seatsTotal,
    };

    try {
      if (event) {
        const updatePayload: Partial<EventPayload> = {
          eventCode: payload.eventCode,
          name: payload.name,
          description: payload.description,
          venue: payload.venue,
          category: payload.category,
          startAt: payload.startAt,
          ticketPrice: payload.ticketPrice,
        };
        await updateEvent.mutateAsync({ id: event.id, payload: updatePayload });
        toast.success('Event updated.');
      } else {
        await createEvent.mutateAsync(payload);
        toast.success('Event added to the calendar.');
      }
      onOpenChange(false);
    } catch (cause) {
      const error = asApiError(cause);
      setServerError(error.message);
      if (isValidationError(error) && error.details?.fields) {
        for (const field of error.details.fields) {
          const key = field.path.split('.')[0] as keyof EventFormValues;
          if (key in eventSchema.shape) {
            form.setError(key, { message: field.message });
          }
        }
      }
    }
  }

  const pending = createEvent.isPending || updateEvent.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <p className="label-caps text-accent-deep">{editing ? 'Edit event' : 'New event'}</p>
          <DialogTitle>
            {editing ? 'Change the details' : 'Add a night to the calendar'}
          </DialogTitle>
          <DialogDescription>
            {editing
              ? 'Seat capacity is adjusted separately so existing bookings stay intact.'
              : 'Only admins can see this form. Fields with an asterisk are required.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="eventCode">Event code *</Label>
              <Input
                id="eventCode"
                placeholder="MER-101"
                autoComplete="off"
                className="font-mono uppercase"
                aria-invalid={Boolean(form.formState.errors.eventCode)}
                {...form.register('eventCode', {
                  onChange: (changeEvent) => {
                    changeEvent.target.value = changeEvent.target.value.toUpperCase();
                  },
                })}
              />
              <FieldError message={form.formState.errors.eventCode?.message} />
            </div>

            <div>
              <Label htmlFor="category">Category *</Label>
              <Select
                id="category"
                aria-invalid={Boolean(form.formState.errors.category)}
                {...form.register('category')}
              >
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {CATEGORY_LABELS[category]}
                  </option>
                ))}
              </Select>
              <FieldError message={form.formState.errors.category?.message} />
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="name">Event name *</Label>
              <Input
                id="name"
                placeholder="Midnight at the Meridian"
                aria-invalid={Boolean(form.formState.errors.name)}
                {...form.register('name')}
              />
              <FieldError message={form.formState.errors.name?.message} />
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="venue">Venue *</Label>
              <Input
                id="venue"
                placeholder="Meridian Hall"
                aria-invalid={Boolean(form.formState.errors.venue)}
                {...form.register('venue')}
              />
              <FieldError message={form.formState.errors.venue?.message} />
            </div>

            <div>
              <Label htmlFor="startAt">Start date &amp; time *</Label>
              <Input
                id="startAt"
                type="datetime-local"
                aria-invalid={Boolean(form.formState.errors.startAt)}
                {...form.register('startAt')}
              />
              <FieldError message={form.formState.errors.startAt?.message} />
            </div>

            <div>
              <Label htmlFor="ticketPrice">Ticket price (INR) *</Label>
              <Input
                id="ticketPrice"
                type="number"
                min={0}
                step="0.01"
                inputMode="decimal"
                aria-invalid={Boolean(form.formState.errors.ticketPrice)}
                {...form.register('ticketPrice', { valueAsNumber: true })}
              />
              <FieldError message={form.formState.errors.ticketPrice?.message} />
            </div>

            <div>
              <Label htmlFor="seatsTotal">Seat capacity *</Label>
              <Input
                id="seatsTotal"
                type="number"
                min={1}
                max={100000}
                step={1}
                inputMode="numeric"
                readOnly={editing}
                aria-invalid={Boolean(form.formState.errors.seatsTotal)}
                className={editing ? 'cursor-not-allowed bg-ink/5 text-muted' : undefined}
                {...form.register('seatsTotal', { valueAsNumber: true })}
              />
              <FieldError message={form.formState.errors.seatsTotal?.message} />
              {editing && (
                <p className="mt-1.5 text-[0.68rem] text-muted">
                  Use “Add seats” in the event menu to increase capacity.
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                rows={3}
                placeholder="A line or two about the night…"
                className="min-h-[6.4rem]"
                {...form.register('description')}
              />
              <FieldError message={form.formState.errors.description?.message} />
            </div>
          </div>

          {serverError && (
            <p
              role="alert"
              className="mt-4 rounded-[4px] border border-danger/35 bg-danger/5 px-4 py-2.5 text-sm text-danger-deep"
            >
              {serverError}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Leave it
            </Button>
            <Button type="submit" variant="primary" disabled={pending}>
              {editing ? (
                <Save className="h-4 w-4" aria-hidden="true" />
              ) : (
                <CalendarPlus className="h-4 w-4" aria-hidden="true" />
              )}
              {pending ? 'Saving…' : editing ? 'Save changes' : 'Add event'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
