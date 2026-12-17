/**
 * "+5 XP" que aparece junto a un acierto, sube y se desvanece (el padre tiene que ser `relative`).
 * Es solo un adorno: el XP de verdad lo cuenta el servidor. Con "reducir movimiento" no se ve.
 */
export default function XpGain({ xp }: { xp: number }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -top-3 right-3 animate-float-up rounded-full bg-amber-100 px-2 py-0.5 text-sm font-semibold text-amber-900 shadow-sm"
    >
      +{xp} XP
    </span>
  );
}
