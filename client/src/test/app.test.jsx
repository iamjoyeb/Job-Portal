import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import App from '../App.jsx';
import { ToastProvider } from '../context/ToastProvider.jsx';

function renderApp(initialEntry = '/') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <ToastProvider>
        <App />
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('application routes and shell', () => {
  it('renders the Home scaffold with landmarks, branding, and an honest disabled search preview', () => {
    renderApp('/');

    const main = screen.getByRole('main');
    expect(main).toHaveAttribute('id', 'main-content');
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'A clearer path from first search to first day.',
      }),
    ).toBeInTheDocument();

    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute(
      'href',
      '#main-content',
    );
    expect(screen.getAllByRole('link', { name: 'JobConnect home' }).length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: /One shared process/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Keep momentum/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Publish with care/ })).toBeInTheDocument();

    const searchButton = screen.getByRole('button', { name: 'Search jobs' });
    expect(searchButton).toBeDisabled();
    expect(searchButton).toHaveAccessibleDescription(/Preview only/i);
    expect(screen.getByLabelText('Role or keyword')).toBeDisabled();
    expect(screen.getByLabelText('Location')).toBeDisabled();

    expect(
      screen.getByText(/JobConnect is a BCA internship project\. Demo listings are sample data\./),
    ).toBeInTheDocument();
    expect(document.title).toBe('JobConnect — Smart Job Portal');
  });

  it('renders Forbidden at /forbidden', () => {
    renderApp('/forbidden');

    expect(
      screen.getByRole('heading', { level: 1, name: 'You don’t have access to that page.' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/');
    expect(document.title).toBe('Access restricted — JobConnect');
  });

  it('renders Not Found at /not-found and for unknown routes', () => {
    const { unmount } = renderApp('/not-found');
    expect(
      screen.getByRole('heading', { level: 1, name: 'We couldn’t find that page.' }),
    ).toBeInTheDocument();
    unmount();

    renderApp('/this-route-does-not-exist');
    expect(
      screen.getByRole('heading', { level: 1, name: 'We couldn’t find that page.' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/');
    expect(document.title).toBe('Page not found — JobConnect');
  });

  it('navigates from Not Found back to the Home page', async () => {
    const user = userEvent.setup();
    renderApp('/missing-page');

    await user.click(screen.getByRole('link', { name: 'Back to home' }));

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'A clearer path from first search to first day.',
      }),
    ).toBeInTheDocument();
    expect(document.title).toBe('JobConnect — Smart Job Portal');
  });

  it('moves focus to main when the skip link is used', async () => {
    const user = userEvent.setup();
    renderApp('/');

    await user.click(screen.getByRole('link', { name: 'Skip to main content' }));

    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('follows hash navigation to a Home section', async () => {
    const user = userEvent.setup();
    const scrollSpy = vi.spyOn(Element.prototype, 'scrollIntoView');
    scrollSpy.mockClear();

    render(
      <MemoryRouter initialEntries={['/']}>
        <ToastProvider>
          <App />
        </ToastProvider>
      </MemoryRouter>,
    );

    const primaryNav = screen.getByRole('navigation', { name: 'Primary' });
    await user.click(within(primaryNav).getByRole('link', { name: 'Job Seekers' }));

    await waitFor(() => {
      expect(scrollSpy).toHaveBeenCalledWith(
        expect.objectContaining({ block: 'start', behavior: 'smooth' }),
      );
    });
    scrollSpy.mockRestore();
  });
});
