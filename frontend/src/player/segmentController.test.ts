import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SegmentController, type SegmentPlayer } from './segmentController';

const START = 10;
const END = 15;

/** Reproductor falso: el test decide en qué segundo está el vídeo. */
function fakePlayer(position = 0) {
  const player = {
    position,
    seekTo: vi.fn((seconds: number) => {
      player.position = seconds;
    }),
    playVideo: vi.fn(),
    pauseVideo: vi.fn(),
    getCurrentTime: vi.fn(() => player.position),
    setPlaybackRate: vi.fn(),
  };
  return player satisfies SegmentPlayer & { position: number };
}

describe('SegmentController', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('plays the clip from its start', () => {
    const player = fakePlayer();

    new SegmentController(player, START, END).playFromStart();

    expect(player.seekTo).toHaveBeenCalledWith(START, true);
    expect(player.playVideo).toHaveBeenCalledOnce();
  });

  it('pauses the video when it reaches the end of the clip', () => {
    const player = fakePlayer();
    new SegmentController(player, START, END).playFromStart();

    player.position = 14.9;
    vi.advanceTimersByTime(100);
    expect(player.pauseVideo).not.toHaveBeenCalled();

    player.position = 15.02;
    vi.advanceTimersByTime(100);
    expect(player.pauseVideo).toHaveBeenCalledOnce();
  });

  it('stops checking the position once the clip has ended', () => {
    const player = fakePlayer();
    new SegmentController(player, START, END).playFromStart();
    player.position = END;
    vi.advanceTimersByTime(100);
    player.getCurrentTime.mockClear();

    vi.advanceTimersByTime(1000);

    expect(player.getCurrentTime).not.toHaveBeenCalled();
  });

  it('rewinds two seconds from the current position', () => {
    const player = fakePlayer(13.5);

    new SegmentController(player, START, END).rewind(2);

    expect(player.seekTo).toHaveBeenCalledWith(11.5, true);
    expect(player.playVideo).toHaveBeenCalledOnce();
  });

  it('never rewinds before the start of the clip', () => {
    const player = fakePlayer(10.8);

    new SegmentController(player, START, END).rewind(2);

    expect(player.seekTo).toHaveBeenCalledWith(START, true);
  });

  it('rewinds from the end of the clip when the video went a little past it', () => {
    const player = fakePlayer(15.2);

    new SegmentController(player, START, END).rewind(2);

    expect(player.seekTo).toHaveBeenCalledWith(13, true);
  });

  it('changes the playback speed', () => {
    const player = fakePlayer();

    new SegmentController(player, START, END).setRate(0.5);

    expect(player.setPlaybackRate).toHaveBeenCalledWith(0.5);
  });

  it.each([
    ['after the end', 20],
    ['long before the start', 2],
  ])('goes back to the start if the video starts playing %s', (_, position) => {
    const player = fakePlayer(position);

    new SegmentController(player, START, END).handlePlaying();

    expect(player.seekTo).toHaveBeenCalledWith(START, true);
  });

  it('keeps the position if the video resumes inside the clip, and still stops at the end', () => {
    const player = fakePlayer(12);
    new SegmentController(player, START, END).handlePlaying();

    expect(player.seekTo).not.toHaveBeenCalled();

    player.position = END;
    vi.advanceTimersByTime(100);
    expect(player.pauseVideo).toHaveBeenCalledOnce();
  });

  it('stops watching the video when disposed', () => {
    const player = fakePlayer();
    const controller = new SegmentController(player, START, END);
    controller.playFromStart();

    controller.dispose();
    player.position = END;
    vi.advanceTimersByTime(1000);

    expect(player.pauseVideo).not.toHaveBeenCalled();
  });
});
