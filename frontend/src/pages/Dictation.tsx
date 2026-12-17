import { useQuery } from '@tanstack/react-query';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { fetchClip, fetchClips, fetchDemoClips } from '../api/clips';
import { fetchReviewToday } from '../api/progress';
import AccountPitch from '../components/AccountPitch';
import DemoClips from '../components/DemoClips';
import DictationExercise from '../components/DictationExercise';
import ErrorMessage from '../components/ErrorMessage';
import Layout from '../components/Layout';
import { useAuth } from '../hooks/useAuth';
import type { Clip } from '../types/clip';

const DEMO_LIST = 'demo';
const REVIEW_LIST = 'review';

/**
 * Página de dictado (`/practice/:clipId`). Además del clip, carga la lista a la que pertenece
 * para saber cuál es el siguiente: los clips de demo (`?list=demo`), los del repaso de hoy
 * (`?list=review`) o los de su colección.
 */
export default function Dictation() {
  const clipId = Number(useParams().clipId);
  const { ready, user } = useAuth();
  const [searchParams] = useSearchParams();
  const list = searchParams.get('list');
  const isDemoList = list === DEMO_LIST;
  const isReviewList = list === REVIEW_LIST;

  const clip = useQuery({ queryKey: ['clip', clipId], queryFn: () => fetchClip(clipId) });
  const collectionId = clip.data?.collectionId;
  const playlist = useQuery({
    queryKey: isDemoList
      ? ['clips', DEMO_LIST]
      : isReviewList
        ? ['review']
        : ['clips', 'collection', collectionId],
    queryFn: (): Promise<Clip[]> =>
      isDemoList
        ? fetchDemoClips()
        : isReviewList
          ? fetchReviewToday()
          : fetchClips({ collection: collectionId }, 0).then((page) => page.items),
    enabled: isDemoList || isReviewList || collectionId !== undefined,
    // La lista no debe cambiar a mitad del repaso: un clip superado saldría de ella y se
    // perdería la referencia al siguiente.
    refetchOnWindowFocus: false,
  });

  // Hasta saber si hay sesión (al recargar se recupera con la cookie) no se decide nada.
  if (clip.isPending || !ready) {
    return (
      <Layout>
        <p role="status">Loading the clip…</p>
      </Layout>
    );
  }
  if (clip.isError) {
    return (
      <Layout>
        <ErrorMessage error={clip.error} />
        <Link to="/clips" className="font-medium text-blue-800 underline">
          Back to the clips
        </Link>
      </Layout>
    );
  }

  // Sin sesión solo se practican las demos: en vez de dejarle escribir y pararle al corregir, se
  // le ofrece entrar como invitado (un clic) o probar las demos.
  if (!user && !clip.data.demo) {
    return (
      <Layout>
        <div className="text-center">
          <h1>This scene needs a guest session</h1>
          <p className="text-slate-600">
            {clip.data.title ?? 'This scene'} · {clip.data.collectionName}
          </p>
        </div>
        <AccountPitch next={`/practice/${clipId}`} title="Try it as a guest to practice it" />
        <section className="flex flex-col gap-3" aria-labelledby="free-demos">
          <h2 id="free-demos" className="text-center text-lg font-semibold">
            Or try one of the free scenes first
          </h2>
          <DemoClips />
        </section>
      </Layout>
    );
  }

  const next = nextClip(playlist.data ?? [], clipId);
  const nextPath = next ? `/practice/${next.id}${list ? `?list=${list}` : ''}` : null;

  return (
    <Layout wide>
      {/* La clave reinicia todo el ejercicio (respuesta, pistas, corrección) al cambiar de clip. */}
      <DictationExercise key={clip.data.id} clip={clip.data} nextPath={nextPath} />
    </Layout>
  );
}

function nextClip(playlist: Clip[], currentId: number): Clip | undefined {
  const position = playlist.findIndex((clip) => clip.id === currentId);
  return position === -1 ? undefined : playlist[position + 1];
}
