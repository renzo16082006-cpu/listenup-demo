import { setExplanationLanguage, useExplanationLanguage } from '../hooks/useExplanationLanguage';

/**
 * Botón de la cabecera: explicaciones en español o en inglés (la interfaz siempre va en inglés).
 * Dice el idioma al que cambia, como el de modo claro/oscuro.
 */
export default function ExplanationToggle() {
  const language = useExplanationLanguage();
  const next = language === 'es' ? 'en' : 'es';
  return (
    <button
      type="button"
      // En el ordenador, una etiqueta pequeña con borde (EN / ES).
      className="cursor-pointer rounded-md px-3 py-2.5 text-left text-base font-medium text-slate-600 transition-colors duration-200 hover:bg-slate-100 hover:text-slate-900 lg:rounded-full lg:px-2.5 lg:py-1 lg:text-xs lg:font-semibold lg:ring-1 lg:ring-slate-300"
      aria-label={
        language === 'es' ? 'Show explanations in English' : 'Show explanations in Spanish'
      }
      title={language === 'es' ? 'Explanations are in Spanish' : 'Explanations are in English'}
      onClick={() => setExplanationLanguage(next)}
    >
      {language === 'es' ? 'EN' : 'ES'}
      <span className="lg:hidden">
        {' '}
        · explanations in {language === 'es' ? 'English' : 'Spanish'}
      </span>
    </button>
  );
}
