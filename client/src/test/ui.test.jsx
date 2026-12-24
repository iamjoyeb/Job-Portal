import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../components/ui/Button.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Input } from '../components/ui/Input.jsx';
import { ToastProvider } from '../context/ToastProvider.jsx';
import { useToast } from '../hooks/useToast.js';

function TestIcon() {
  return <svg aria-hidden="true" />;
}

function ToastHarness() {
  const { addToast } = useToast();

  return (
    <>
      <button
        type="button"
        onClick={() => addToast({ title: 'Changes saved', variant: 'success' })}
      >
        Show success
      </button>
      <button
        type="button"
        onClick={() =>
          addToast({
            title: 'Could not save changes',
            description: 'Check your connection and try again.',
            variant: 'error',
          })
        }
      >
        Show error
      </button>
    </>
  );
}

describe('Button', () => {
  it('defaults to type="button" and supports variants and sizes', () => {
    render(
      <Button variant="secondary" size="lg">
        Save changes
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Save changes' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button.className).toContain('bg-surface');
    expect(button.className).toContain('min-h-12');
  });

  it('shows a pending state while keeping its label and blocking repeat clicks', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { rerender } = render(<Button onClick={onClick}>Publish job</Button>);

    await user.click(screen.getByRole('button', { name: 'Publish job' }));
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Button onClick={onClick} loading>
        Publish job
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Publish job' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('Input', () => {
  it('connects its visible label, hint, and error message to the input', () => {
    render(
      <Input
        id="email"
        label="Email address"
        type="email"
        hint="Use the address you check most often."
        error="Enter a valid email address."
        required
      />,
    );

    const input = screen.getByLabelText(/Email address/);
    expect(input).toHaveAttribute('id', 'email');
    expect(input).toHaveAttribute('type', 'email');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toBeRequired();
    expect(input).toHaveAccessibleDescription(
      'Use the address you check most often. Enter a valid email address.',
    );
    expect(screen.getByText('(required)')).toBeInTheDocument();
  });

  it('does not mark a valid field as invalid', () => {
    render(<Input label="Location" placeholder="City or remote" />);

    const input = screen.getByLabelText('Location');
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(input).not.toHaveAttribute('aria-describedby');
  });
});

describe('EmptyState', () => {
  it('renders an accessible heading and action links', () => {
    render(
      <EmptyState
        icon={TestIcon}
        eyebrow="Nothing here yet"
        title="No saved jobs yet."
        description="Save roles you want to revisit and they will appear here."
        titleAs="h1"
        action={<a href="/jobs">Browse jobs</a>}
      />,
    );

    expect(
      screen.getByRole('heading', { level: 1, name: 'No saved jobs yet.' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse jobs' })).toBeInTheDocument();
  });
});

describe('Toast foundation', () => {
  it('announces success and error toasts and lets the user dismiss them', async () => {
    const user = userEvent.setup();

    render(
      <ToastProvider>
        <ToastHarness />
      </ToastProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Show success' }));
    expect(screen.getByRole('status')).toHaveTextContent('Changes saved');

    await user.click(screen.getByRole('button', { name: 'Show error' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Could not save changes');
    expect(screen.getByRole('alert')).toHaveTextContent('Check your connection and try again.');

    const dismissButtons = screen.getAllByRole('button', { name: 'Dismiss notification' });
    expect(dismissButtons).toHaveLength(2);

    await user.click(dismissButtons[0]);
    await waitFor(() => {
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });
});
