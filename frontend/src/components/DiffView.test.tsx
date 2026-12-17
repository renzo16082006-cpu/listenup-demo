import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { CheckToken } from '../types/clip';
import DiffView from './DiffView';

function correctionText() {
  return screen.getByLabelText('Correction').textContent;
}

describe('DiffView', () => {
  it('shows a gap for a missing word while the answer is not known', () => {
    const tokens: CheckToken[] = [
      { text: 'i', status: 'CORRECT' },
      { status: 'MISSING' },
      { text: 'apples', status: 'CORRECT' },
    ];

    render(<DiffView tokens={tokens} />);

    expect(correctionText()).toContain('____');
    expect(correctionText()).toContain('(Missing word)');
  });

  it('shows the missing word itself once the clip is passed', () => {
    render(<DiffView tokens={[{ expected: 'green', status: 'MISSING' }]} />);

    expect(correctionText()).toContain('green');
    expect(correctionText()).not.toContain('____');
  });

  it('shows the correct word next to a misspelled or wrong one', () => {
    const tokens: CheckToken[] = [
      { text: 'hause', expected: 'house', status: 'MISSPELLED' },
      { text: 'dog', expected: 'cat', status: 'WRONG' },
    ];

    render(<DiffView tokens={tokens} />);

    expect(correctionText()).toContain('hause≈ (Almost right) should be house');
    expect(correctionText()).toContain('dog✕ (Wrong word) should be cat');
  });

  it('does not show any correction while the clip is not passed', () => {
    render(<DiffView tokens={[{ text: 'dog', status: 'WRONG' }]} />);

    expect(correctionText()).not.toContain('should be');
  });

  it('marks every status with text, not only with color', () => {
    const tokens: CheckToken[] = [
      { text: 'a', status: 'CORRECT' },
      { text: 'b', status: 'MISSPELLED' },
      { text: 'c', status: 'WRONG' },
      { status: 'MISSING' },
      { text: 'e', status: 'EXTRA' },
    ];

    render(<DiffView tokens={tokens} />);

    const legend = within(screen.getByLabelText('Legend'));
    for (const label of ['Correct', 'Almost right', 'Wrong word', 'Missing word', 'Extra word']) {
      expect(legend.getByText(new RegExp(label))).toBeInTheDocument();
    }
  });

  it('only explains in the legend the statuses that appear', () => {
    render(<DiffView tokens={[{ text: 'a', status: 'CORRECT' }]} />);

    const legend = within(screen.getByLabelText('Legend'));
    expect(legend.getAllByRole('listitem')).toHaveLength(1);
  });
});
