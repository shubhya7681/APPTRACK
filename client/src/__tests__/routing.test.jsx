import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';

vi.mock('../api/auth.js', () => ({
  authApi: { me: vi.fn(), login: vi.fn(), register: vi.fn() },
}));
vi.mock('../api/applications.js', () => ({
  applicationsApi: {
    stats: vi.fn(),
    list: vi.fn(),
  },
}));

const { authApi } = await import('../api/auth.js');
const { applicationsApi } = await import('../api/applications.js');
const { AuthProvider } = await import('../context/AuthContext.jsx');
const { default: App } = await import('../App.jsx');

const renderAt = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>
  );

const emptyStats = {
  total: 0,
  active: 0,
  responseRate: 0,
  byStatus: { wishlist: 0, applied: 0, oa: 0, interview: 0, offer: 0, rejected: 0, withdrawn: 0 },
  upcomingDeadlines: [],
  recent: [],
};

beforeEach(() => vi.clearAllMocks());

describe('routing and auth', () => {
  it('sends logged-out users to the login page', async () => {
    renderAt('/applications');
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });

  it('logs in and lands on the dashboard', async () => {
    authApi.login.mockResolvedValue({ user: { id: '1', name: 'Shubham Ghanwat' }, token: 'tok' });
    applicationsApi.stats.mockResolvedValue(emptyStats);
    renderAt('/login');

    await userEvent.type(screen.getByLabelText('Email'), 'me@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText(/Hi Shubham, let's track your first application/)).toBeInTheDocument();
    expect(localStorage.getItem('apptrack_token')).toBe('tok');
  });

  it('shows the server message when login fails', async () => {
    authApi.login.mockRejectedValue({ status: 401, message: 'Invalid email or password' });
    renderAt('/login');

    await userEvent.type(screen.getByLabelText('Email'), 'me@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });

  it('restores a saved session and drops an invalid one', async () => {
    localStorage.setItem('apptrack_token', 'old');
    authApi.me.mockRejectedValue({ status: 401, message: 'expired' });
    renderAt('/');
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(localStorage.getItem('apptrack_token')).toBeNull();
  });

  it('shows an error with retry when the dashboard fails to load', async () => {
    localStorage.setItem('apptrack_token', 'tok');
    authApi.me.mockResolvedValue({ id: '1', name: 'Shubham' });
    applicationsApi.stats.mockRejectedValueOnce({ message: 'Cannot reach the server.' }).mockResolvedValueOnce(emptyStats);
    renderAt('/');

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server.');
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText(/let's track your first application/)).toBeInTheDocument();
  });
});
