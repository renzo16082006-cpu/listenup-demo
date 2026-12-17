import { forwardRef } from 'react';
import type { Clip, ClipLine } from '../types/clip';
import { segmentOf } from '../utils/lineTiming';
import VoiceClipPlayer from './VoiceClipPlayer';
import YouTubeClipPlayer, { type ClipPlayerHandle } from './YouTubeClipPlayer';

type Props = {
  clip: Clip;
  /** La parte de la escena que suena ahora. */
  line: ClipLine;
  onReplay?: () => void;
};

/** El vídeo de YouTube del clip o, si es una escena de voz (sin vídeo), la voz del navegador. */
const ClipPlayer = forwardRef<ClipPlayerHandle, Props>(function ClipPlayer(
  { clip, line, onReplay },
  ref,
) {
  if (clip.youtubeVideoId === null) {
    return (
      <VoiceClipPlayer
        ref={ref}
        text={line.spoken ?? ''}
        accent={clip.accent}
        onReplay={onReplay}
      />
    );
  }
  return (
    <YouTubeClipPlayer
      ref={ref}
      videoId={clip.youtubeVideoId}
      startSeconds={clip.startSeconds}
      endSeconds={clip.endSeconds}
      segment={segmentOf(line)}
      onReplay={onReplay}
    />
  );
});

export default ClipPlayer;
