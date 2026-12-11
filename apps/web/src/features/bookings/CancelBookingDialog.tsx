import type { BookingDto } from '@event-booking/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { bookingsApi, bookingsKeys } from '@/api/bookings';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { eventsKeys } from '@/features/events/useEvents';

export interface CancelBookingDialogProps {
  booking: BookingDto;
  onClose: () => void;
}

export function CancelBookingDialog({ booking, onClose }: CancelBookingDialogProps) {
  const queryClient = useQueryClient();
  const seats = `${booking.tickets} ticket${booking.tickets === 1 ? '' : 's'}`;
  const cancel = useMutation({
    mutationFn: () => bookingsApi.cancel(booking.id),
    onSuccess: () => {
      onClose();
      toast.success('Booking cancelled', {
        description: `${booking.tickets} seat${booking.tickets === 1 ? '' : 's'} released`,
      });
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: bookingsKeys.all }),
        queryClient.invalidateQueries({ queryKey: eventsKeys.all }),
      ]),
  });

  return (
    <Dialog
      open
      onClose={cancel.isPending ? () => {} : onClose}
      title="Cancel this booking?"
      description={
        <>
          You&apos;ll release {seats} for {booking.event?.name ?? 'this event'}. This can&apos;t be
          undone.
        </>
      }
    >
      {cancel.error && <Alert title={cancel.error.message} />}
      <footer className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose} disabled={cancel.isPending}>
          Keep booking
        </Button>
        <Button
          variant="danger"
          loading={cancel.isPending}
          loadingText="Cancelling…"
          disabled={Boolean(cancel.error)}
          onClick={() => cancel.mutate()}
        >
          Cancel booking
        </Button>
      </footer>
    </Dialog>
  );
}
