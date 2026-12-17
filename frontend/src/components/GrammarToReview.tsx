import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { fetchGrammarTopics } from '../api/grammar';
import { useAuth } from '../hooks/useAuth';
import type { CheckToken } from '../types/clip';
import { grammarTopicsIn } from '../utils/mistakes';
import { Icon } from './Icon';

/** Al acabar una escena: los temas de gramática que explican las palabras falladas. */
export default function GrammarToReview({ tokens }: { tokens: CheckToken[] }) {
  const { user } = useAuth();
  const slugs = grammarTopicsIn(tokens);
  // Misma clave que la página de gramática: si ya se abrió, no se vuelve a pedir.
  const topics = useQuery({
    queryKey: ['grammar', user?.id],
    queryFn: fetchGrammarTopics,
    enabled: slugs.length > 0,
  });
  const titles = new Map(topics.data?.map((topic) => [topic.slug, topic.title]));
  const shown = slugs.filter((slug) => titles.has(slug));
  if (shown.length === 0) return null;

  return (
    <section
      aria-labelledby="grammar-to-review"
      className="flex flex-col items-center gap-2 rounded-lg bg-amber-50 p-4 text-center ring-1 ring-amber-200"
    >
      <h3 id="grammar-to-review" className="font-semibold">
        Grammar to review
      </h3>
      <p className="text-sm text-slate-600">
        Some of the words you missed follow a grammar rule. A short round will help.
      </p>
      <ul className="flex flex-wrap justify-center gap-2">
        {shown.map((slug) => (
          <li key={slug}>
            <Link to={`/grammar/${slug}`} className="button">
              {titles.get(slug)} <Icon name="arrowRight" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
