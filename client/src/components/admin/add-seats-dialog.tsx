import { useState } from 'react';
import { Armchair, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { asApiError } from '@/lib/api';
import { useAddSeats } from '@/lib/queries';
import type { EventItem } from '@/types';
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

interface AddSeatsDialogProps {
  event: EventItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddSeatsDialog({ event, open, onOpenChange }: AddSeatsDialogProps) {
  const addSeats = useAddSeats();
  const [seats, setSeats] = useState('10');
  const [error, setError] = useState<string | null>(null);

  const amount = Number.parseInt(seats, 10);
  const valid = Number.isInteger(amount) && amount >= 1 && amount <= 50_000;

  async function handleAdd() {
    if (!valid) return;
    setError(null);
    try {
      const updated = await addSeats.mutateAsync({ eventId: event.id, seats: amount });
      toast.success(
        `${amount} ${amount === 1 ? 'seat' : 'seats'} added. ${updated.seatsAvailable} now available.`,
      );
      onOpenChange(false);
    } catch (cause) {
      setError(asApiError(cause).message);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <p className="label-caps text-accent-deep">Capacity</p>
          <DialogTitle>Add more seats</DialogTitle>
          <DialogDescription>
            {event.name} currently has {event.seatsTotal} seats, with {event.seatsAvailable}{' '}
            available. Added seats become bookable right away.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-4 rounded-[4px] border border-ink/15 bg-paper px-4 py-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] border border-ink/15 bg-paper-2 text-moss">
            <Armchair className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="label-caps text-muted">Current capacity</p>
            <p className="mt-0.5 font-display text-2xl font-semibold leading-none text-ink">
              {event.seatsTotal}
            </p>
          </div>
          <span className="mx-1 font-mono text-lg text-muted" aria-hidden="true">
            +
          </span>
          <div>
            <Label htmlFor="seats" className="mb-1">
              New seats
            </Label>
            <Input
              id="seats"
              type="number"
              min={1}
              max={50000}
              step={1}
              inputMode="numeric"
              value={seats}
              onChange={(changeEvent) => setSeats(changeEvent.target.value)}
              className="h-10 w-24 bg-paper-2"
            />
          </div>
          <div>
            <p className="label-caps text-muted">New total</p>
            <p className="mt-0.5 font-display text-2xl font-semibold leading-none text-ink">
              {valid ? event.seatsTotal + amount : '—'}
            </p>
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-[4px] border border-danger/35 bg-danger/5 px-4 py-2.5 text-sm text-danger-deep"
          >
            {error}
          </p>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => void handleAdd()}
            disabled={!valid || addSeats.isPending}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {addSeats.isPending ? 'Adding…' : `Add ${valid ? amount : ''} seats`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
