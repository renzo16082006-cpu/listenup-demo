import { Icon } from './Icon';

/** Miniatura de una escena de voz (no tiene vídeo, así que tampoco miniatura de YouTube). */
export default function VoiceThumbnail({
  className = '',
  label,
}: {
  className?: string;
  label?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`flex aspect-video flex-col items-center justify-center gap-1 bg-gradient-to-br from-[#1e293b] to-[#1e3a8a] text-white ${className}`}
    >
      <Icon name="volume" className="size-6 opacity-80" />
      {label && (
        <span className="px-2 text-center font-display text-lg leading-tight">{label}</span>
      )}
    </div>
  );
}
