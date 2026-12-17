import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import ThemeToggle from './ThemeToggle';

describe('ThemeToggle', () => {
  afterEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  it('switches to dark mode and remembers it', () => {
    localStorage.setItem('theme', 'light');
    render(<ThemeToggle />);

    fireEvent.click(screen.getByRole('button', { name: /switch to dark mode/i }));

    expect(document.documentElement).toHaveClass('dark');
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(screen.getByRole('button', { name: /switch to light mode/i })).toBeInTheDocument();
  });

  it('starts from the saved theme', () => {
    localStorage.setItem('theme', 'dark');

    render(<ThemeToggle />);

    expect(screen.getByRole('button', { name: /switch to light mode/i })).toBeInTheDocument();
  });
});
