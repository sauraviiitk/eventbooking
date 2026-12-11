import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Alert } from './Alert';
import { Button } from './Button';
import { Dialog } from './Dialog';
import { PasswordField, TextField } from './TextField';

describe('Button', () => {
  it('shows the loading text and blocks clicks while loading', async () => {
    const onClick = vi.fn();
    render(
      <Button loading loadingText="Booking…" onClick={onClick}>
        Confirm
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Booking…' });
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('TextField', () => {
  it('labels the input and announces its error and hint', () => {
    render(
      <TextField label="Email" error="Enter a valid email address" hint="We never share it" />,
    );

    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Enter a valid email address We never share it');
  });

  it('is not marked invalid without an error', () => {
    render(<TextField label="Venue" />);

    expect(screen.getByLabelText('Venue')).not.toHaveAttribute('aria-invalid');
  });
});

describe('PasswordField', () => {
  it('toggles between hidden and visible text', async () => {
    render(<PasswordField label="Password" />);
    const input = screen.getByLabelText('Password');
    expect(input).toHaveAttribute('type', 'password');

    await userEvent.click(screen.getByRole('button', { name: 'Show password' }));

    expect(input).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Hide password' })).toBeInTheDocument();
  });
});

describe('Alert', () => {
  it('announces danger alerts', () => {
    render(<Alert title="Invalid email or password" />);

    expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password');
  });
});

describe('Dialog', () => {
  it('renders a titled modal that closes from its close button', async () => {
    const onClose = vi.fn();
    render(
      <Dialog open onClose={onClose} title="Book tickets">
        <p>Body</p>
      </Dialog>,
    );

    expect(screen.getByRole('dialog', { name: 'Book tickets' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Close dialog' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('renders nothing when closed', () => {
    render(
      <Dialog open={false} onClose={() => {}} title="Hidden">
        <p>Body</p>
      </Dialog>,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
