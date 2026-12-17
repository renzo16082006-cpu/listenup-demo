import { ApiError } from '../api/client';
import { Icon } from './Icon';

/** Nombres legibles para los campos que devuelve la validación del backend. */
const FIELD_LABELS: Record<string, string> = {
  collectionId: 'Collection',
  youtubeUrl: 'YouTube link',
  youtubeUrlValid: 'YouTube link',
  startSeconds: 'Start',
  endSeconds: 'End',
  durationValid: 'Clip length',
  transcript: 'Transcript',
  sourceName: 'Source name',
  sourceUrl: 'Source link',
  hints: 'Hints',
  lines: 'Lines',
  linesValid: 'Lines',
  name: 'Name',
  description: 'Description',
  email: 'Email',
  password: 'Password',
  displayName: 'Name',
};

/** Muestra un error de la API; si es de validación, lista qué campos han fallado. */
export default function ErrorMessage({ error }: { error: unknown }) {
  if (!error) {
    return null;
  }
  const fieldErrors = error instanceof ApiError ? Object.entries(error.fieldErrors) : [];
  const message = error instanceof ApiError ? error.message : 'Something went wrong. Try again.';

  return (
    <div
      role="alert"
      className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-800"
    >
      <p className="font-medium">
        <Icon name="x" className="mr-1 size-4" />
        {fieldErrors.length > 0 ? 'Please fix these fields:' : message}
      </p>
      {fieldErrors.length > 0 && (
        <ul className="mt-1 list-disc pl-5">
          {fieldErrors.map(([field, problem]) => (
            <li key={field}>
              {FIELD_LABELS[field] ?? field}: {problem}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
