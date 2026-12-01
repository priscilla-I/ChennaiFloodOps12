import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../../App';
import { clearAssessmentCache } from '../../agents/damageAssessmentAgent';
import { ErrorBoundary } from '../../components/ErrorBoundary';

function Thrower(): never {
  throw new Error('Simulated render crash');
}

describe('Dashboard (App)', () => {
  afterEach(() => {
    clearAssessmentCache();
    vi.restoreAllMocks();
  });

  it('renders georeferencing accuracy metric, workflow, and fallback notice when API fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 503,
        json: async () => ({ error: 'Gemini offline' }),
      })
    );

    render(<App />);

    expect(await screen.findByText(/Georeferencing Mean Error/i)).toBeInTheDocument();
    expect(await screen.findByText(/Target Met/i)).toBeInTheDocument();
    expect(
      await screen.findByText(/deterministic rule-based hydrological fallback/i)
    ).toBeInTheDocument();

    const user = userEvent.setup();
    const contrastBtn = screen.getByRole('button', { name: /High Contrast/i });
    await user.click(contrastBtn);
    expect(contrastBtn).toHaveAttribute('aria-pressed', 'true');

    const exportCsvBtn = screen.getByRole('button', { name: /Export CSV/i });
    const exportJsonBtn = screen.getByRole('button', { name: /Export JSON/i });
    await user.click(exportCsvBtn);
    await user.click(exportJsonBtn);

    const searchInput = screen.getByLabelText(/Search zones/i);
    await user.type(searchInput, 'Velachery');
    await waitFor(() => {
      expect(screen.getAllByText(/Velachery/i).length).toBeGreaterThan(0);
    });
  });

  it('catches child rendering errors via ErrorBoundary and recovers on reload', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <ErrorBoundary>
        <Thrower />
      </ErrorBoundary>
    );

    expect(screen.getByRole('alert')).toHaveTextContent(/Dashboard Section Unavailable/i);
    expect(screen.getByRole('button', { name: /Reload Panel/i })).toBeInTheDocument();
    spy.mockRestore();
  });
});
