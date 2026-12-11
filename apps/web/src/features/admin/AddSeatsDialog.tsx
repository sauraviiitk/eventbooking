import type { EventDto } from '@event-booking/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { toast } from 'sonner';
import { eventsApi } from '@/api/events';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { TextField } from '@/components/ui/TextField';
import { eventsKeys } from '@/features/events/useEvents';
import { cn } from '@/lib/cn';

const QUICK_ADD = [10, 50, 100];
const INVALID = 'Seats to add must be a whole number of at least 1';

export function AddSeatsDialog({ event, onClose }: { event: EventDto; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string>();
  const seats = /^\d+$/.test(value) ? Number(value) : NaN;
  const valid = Number.isInteger(seats) && seats >= 1;

  const addSeats = useMutation({
    mutationFn: () => eventsApi.addSeats(event.id, { seats }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: eventsKeys.all });
      onClose();
      toast.success(`Added ${seats} seat${seats === 1 ? '' : 's'} to ${event.name}`);
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return setError(INVALID);
    addSeats.mutate();
  };

  return (
    <Dialog
      open
      onClose={addSeats.isPending ? () => {} : onClose}
      title="Add seats"
      description={
        <>
          {event.name} · <span className="font-mono">{event.code}</span>
        </>
      }
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        <p className="rounded-lg border border-border bg-background p-3 text-label-lg tabular-nums">
          {event.seatsAvailable} seats left
        </p>
        {addSeats.error && <Alert title={addSeats.error.message} />}
        <TextField
          label="Seats to add"
          inputMode="numeric"
          autoFocus
          value={value}
          error={error}
          onChange={(e) => {
            setValue(e.target.value.trim());
            setError(undefined);
          }}
        />
        <div className="flex gap-2" aria-label="Quick add">
          {QUICK_ADD.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={seats === n}
              onClick={() => {
                setValue(String(n));
                setError(undefined);
              }}
              className={cn(
                'rounded-full border px-3 py-1 text-label-md',
                seats === n
                  ? 'border-primary bg-primary-tint text-primary'
                  : 'border-border bg-surface hover:bg-background',
              )}
            >
              +{n}
            </button>
          ))}
        </div>
        {valid && (
          <p className="text-label-lg tabular-nums" aria-live="polite">
            New total: {event.seatsAvailable + seats} seats left
          </p>
        )}
        <footer className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={addSeats.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={addSeats.isPending} loadingText="Adding…">
            Add seats
          </Button>
        </footer>
      </form>
    </Dialog>
  );
}
