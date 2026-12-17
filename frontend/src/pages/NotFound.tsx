import { Link } from 'react-router-dom';
import Layout from '../components/Layout';

export default function NotFound() {
  return (
    <Layout>
      <div className="flex flex-col items-center gap-4 py-12 text-center">
        <h1>Page not found</h1>
        <p className="text-slate-600">This page does not exist.</p>
        <Link to="/" className="font-medium text-blue-800 underline">
          Go back home
        </Link>
      </div>
    </Layout>
  );
}
