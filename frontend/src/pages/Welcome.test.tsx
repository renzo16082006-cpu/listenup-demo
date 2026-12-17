import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import Welcome from './Welcome';

describe('Welcome', () => {
  it('explains each part in Spanish, switches to English and goes on to next', () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={['/welcome?next=/exams']}>
          <Welcome />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(screen.getByText(/Escenas cortas del día a día/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Let’s start/ })).toHaveAttribute('href', '/exams');

    // El de la página; el de la cabecera hace lo mismo.
    fireEvent.click(screen.getAllByRole('button', { name: 'Show explanations in English' })[0]);
    expect(screen.getByText(/Short everyday scenes read aloud/)).toBeInTheDocument();
  });
});
