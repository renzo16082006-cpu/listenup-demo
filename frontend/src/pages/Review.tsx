import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { fetchReviewToday } from '../api/progress';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import Layout from '../components/Layout';
import VideoGrid from '../components/VideoGrid';

/** Página `/review`: los clips fallados que toca repasar hoy (repetición espaciada). */
export default function Review() {
  const review = useQuery({
    queryKey: ['review'],
    queryFn: fetchReviewToday,
    // Siempre fresco al entrar: los clips repasados desaparecen de la lista.
    refetchOnMount: 'always',
  });

  return (
    <Layout wide>
      <div className="text-center">
        <h1>Review</h1>
        <p className="text-slate-600">
          Clips you got wrong come back after 1, 3, 7 and 14 days until you know them.
        </p>
      </div>
      {review.isPending && <p role="status">Loading your review…</p>}
      {review.isError && <ErrorMessage error={review.error} />}
      {review.data?.length === 0 && (
        <EmptyState
          icon="review"
          title="Nothing to review today"
          action={
            <Link to="/clips" className="button button-primary">
              Practice a new scene
            </Link>
          }
        >
          The scenes you get wrong will come back here a few days later.
        </EmptyState>
      )}
      {review.data && review.data.length > 0 && (
        <VideoGrid clips={review.data} linkSuffix="?list=review" />
      )}
    </Layout>
  );
}
