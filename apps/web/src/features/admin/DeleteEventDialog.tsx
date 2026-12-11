import type { EventDto } from '@event-booking/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { eventsApi } from '@/api/events';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { eventsKeys } from '@/features/events/useEvents';

export function DeleteEventDialog({ event, onClose }: { event: EventDto; onClose: () => void }) {
  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: () => eventsApi.remove(event.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: eventsKeys.all });
      onClose();
      toast.success('Event deleted');
    },
  });
  const blocked = remove.error?.code === 'EVENT_HAS_BOOKINGS';

  return (
    <Dialog
      open
      onClose={remove.isPending ? () => {} : onClose}
      eyebrow={
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-danger-tint text-danger">
          <Trash2 className="h-6 w-6" aria-hidden="true" />
        </span>
      }
      title="Delete this event?"
      description={`${event.name} will be removed permanently.`}
    >
      {blocked ? (
        <Alert tone="warning" title="This event has confirmed bookings and can't be deleted.">
          Cancel its bookings first, or keep the event.
        </Alert>
      ) : (
        remove.error && <Alert title={remove.error.message} />
      )}
      <footer className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {blocked ? (
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose} disabled={remove.isPending}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={remove.isPending}
              loadingText="Deleting…"
              onClick={() => remove.mutate()}
            >
              Delete event
            </Button>
          </>
        )}
      </footer>
    </Dialog>
  );
}
