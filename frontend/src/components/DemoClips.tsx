import { useQuery } from '@tanstack/react-query';
import { fetchDemoClips } from '../api/clips';
import ClipCard, { CLIP_LIST_CLASS } from './ClipCard';
import ErrorMessage from './ErrorMessage';

/** Los clips de demo: se pueden practicar sin cuenta. */
export default function DemoClips() {
  const demo = useQuery({ queryKey: ['clips', 'demo'], queryFn: fetchDemoClips });

  if (demo.isPending) {
    return <p role="status">Loading the demo clips…</p>;
  }
  if (demo.isError) {
    return <ErrorMessage error={demo.error} />;
  }
  if (demo.data.length === 0) {
    return (
      <p className="rounded-md border border-dashed border-slate-300 p-6 text-center text-slate-600">
        There are no demo clips yet. An admin can add them from the admin panel.
      </p>
    );
  }
  return (
    <ul className={CLIP_LIST_CLASS}>
      {demo.data.map((clip, index) => (
        <li key={clip.id}>
          <ClipCard clip={clip} title={`Demo ${index + 1}`} to={`/practice/${clip.id}?list=demo`} />
        </li>
      ))}
    </ul>
  );
}
