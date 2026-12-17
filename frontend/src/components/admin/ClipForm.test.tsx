import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../api/client';
import type { AdminClip, Collection } from '../../types/clip';
import ClipForm from './ClipForm';

// El reproductor real necesita YouTube; aquí basta con saber qué fragmento recibe.
vi.mock('../YouTubeClipPlayer', () => ({
  default: (props: { videoId: string; startSeconds: number; endSeconds: number }) => (
    <div data-testid="player">
      {props.videoId} {props.startSeconds}-{props.endSeconds}
    </div>
  ),
}));

const COLLECTIONS: Collection[] = [
  {
    id: 1,
    name: 'Everyday phrases',
    description: '',
    sortOrder: 1,
    clipCount: 0,
  },
  { id: 2, name: 'TED talks', description: '', sortOrder: 2, clipCount: 0 },
];

// Identificador inventado, solo con el formato correcto.
const VIDEO_ID = 'aB3_dE-6789';

const EXISTING_CLIP: AdminClip = {
  id: 7,
  collectionId: 2,
  collectionName: 'TED talks',
  title: null,
  youtubeVideoId: VIDEO_ID,
  startSeconds: 12.5,
  endSeconds: 17,
  transcript: 'An old sentence.',
  level: 'B2',
  accent: 'UK',
  sourceName: 'Test channel',
  sourceUrl: 'https://www.youtube.com/watch?v=aB3_dE-6789',
  demo: true,
  timingReviewed: false,
  hints: ['old', 'sentence'],
  lines: [],
};

function renderForm(props: Partial<Parameters<typeof ClipForm>[0]> = {}) {
  const onSubmit = vi.fn();
  render(
    <ClipForm
      collections={COLLECTIONS}
      error={null}
      isSaving={false}
      onSubmit={onSubmit}
      onCancel={vi.fn()}
      {...props}
    />,
  );
  return { onSubmit };
}

function type(label: RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

describe('ClipForm', () => {
  it('shows the video id as soon as a YouTube link is pasted', () => {
    renderForm();

    type(/youtube link/i, `https://youtu.be/${VIDEO_ID}?t=30`);

    expect(screen.getByText(VIDEO_ID)).toBeInTheDocument();
  });

  it('warns when the link is not a YouTube video', () => {
    renderForm();

    type(/youtube link/i, 'https://vimeo.com/12345');

    expect(screen.getByText(/not a youtube video link/i)).toBeInTheDocument();
  });

  it('only allows the preview when the clip lasts between 1 and 20 seconds', () => {
    renderForm();
    const previewButton = screen.getByRole('button', { name: /preview clip/i });
    type(/youtube link/i, VIDEO_ID);
    type(/start/i, '10');

    type(/end/i, '45');
    expect(previewButton).toBeDisabled();
    expect(screen.getByText(/between 1 and 20 seconds/i)).toBeInTheDocument();

    type(/end/i, '15.5');
    expect(previewButton).toBeEnabled();
    expect(screen.getByText('Clip length: 5.50 s')).toBeInTheDocument();
  });

  it('shows the player for the exact fragment', () => {
    renderForm({ clip: EXISTING_CLIP });

    fireEvent.click(screen.getByRole('button', { name: /preview clip/i }));

    expect(screen.getByTestId('player')).toHaveTextContent(`${VIDEO_ID} 12.5-17`);
  });

  it('submits the clip with numbers and hints already converted', () => {
    const { onSubmit } = renderForm();
    type(/youtube link/i, `https://www.youtube.com/watch?v=${VIDEO_ID}`);
    type(/start/i, '12.5');
    type(/end/i, '17');
    type(/transcript/i, 'A new sentence.');
    type(/hints/i, ' new ,sentence, ');
    type(/collection/i, '2');
    type(/level/i, 'C1');
    type(/source name/i, 'Test channel');
    type(/source link/i, 'https://example.com/video');

    fireEvent.click(screen.getByRole('button', { name: /save clip/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      collectionId: 2,
      title: null,
      youtubeUrl: `https://www.youtube.com/watch?v=${VIDEO_ID}`,
      startSeconds: 12.5,
      endSeconds: 17,
      transcript: 'A new sentence.',
      level: 'C1',
      accent: 'US',
      sourceName: 'Test channel',
      sourceUrl: 'https://example.com/video',
      demo: false,
      timingReviewed: false,
      hints: ['new', 'sentence'],
      lines: [],
    });
  });

  it('reads and writes lines with their own end, and still accepts lines without it', () => {
    const lines = [
      { startSeconds: 12.5, endSeconds: 14.3, text: 'An old' },
      { startSeconds: 14, endSeconds: null, text: 'sentence.' },
    ];
    const { onSubmit } = renderForm({ clip: { ...EXISTING_CLIP, lines } });

    expect(screen.getByLabelText(/^lines/i)).toHaveValue('0:12.50-0:14.30 An old\n0:14 sentence.');

    type(/^lines/i, '0:12.5 - 0:14.6 An old\n0:14 sentence.');
    fireEvent.click(screen.getByRole('button', { name: /save clip/i }));

    expect(onSubmit.mock.calls[0][0].lines).toEqual([
      { startSeconds: 12.5, endSeconds: 14.6, text: 'An old' },
      { startSeconds: 14, endSeconds: null, text: 'sentence.' },
    ]);
  });

  it('fills the form with the clip being edited', () => {
    renderForm({ clip: EXISTING_CLIP });

    expect(screen.getByRole('heading', { name: /edit clip/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/transcript/i)).toHaveValue('An old sentence.');
    expect(screen.getByLabelText(/hints/i)).toHaveValue('old, sentence');
    expect(screen.getByLabelText(/demo clip/i)).toBeChecked();
  });

  it('lists the fields rejected by the server', () => {
    const error = new ApiError(400, 'Invalid request content.', {
      durationValid: 'the clip must last between 1 and 20 seconds',
    });

    renderForm({ error });

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Clip length: the clip must last between 1 and 20 seconds',
    );
  });
});
