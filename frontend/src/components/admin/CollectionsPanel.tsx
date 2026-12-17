import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { createCollection, deleteCollection, updateCollection } from '../../api/admin';
import { fetchCollections } from '../../api/collections';
import type { Collection, CollectionInput } from '../../types/clip';
import ErrorMessage from '../ErrorMessage';

const EMPTY: CollectionInput = { name: '', description: '', sortOrder: 0 };

export default function CollectionsPanel() {
  const queryClient = useQueryClient();
  /** `null` = formulario para crear; un número = id de la colección que se edita. */
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<CollectionInput>(EMPTY);

  const collections = useQuery({ queryKey: ['collections'], queryFn: fetchCollections });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['collections'] });

  const save = useMutation({
    mutationFn: () =>
      editingId === null ? createCollection(form) : updateCollection(editingId, form),
    onSuccess: () => {
      resetForm();
      return refresh();
    },
  });

  const remove = useMutation({
    mutationFn: (id: number) => deleteCollection(id),
    onSuccess: refresh,
  });

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY);
  }

  function startEditing(collection: Collection) {
    save.reset();
    setEditingId(collection.id);
    setForm({
      name: collection.name,
      description: collection.description,
      sortOrder: collection.sortOrder,
    });
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    save.mutate();
  }

  function confirmDelete(collection: Collection) {
    if (window.confirm(`Delete the collection "${collection.name}"?`)) {
      remove.mutate(collection.id);
    }
  }

  if (collections.isPending) {
    return <p role="status">Loading collections…</p>;
  }
  if (collections.isError) {
    return <ErrorMessage error={collections.error} />;
  }

  return (
    <section className="flex flex-col gap-6">
      <h2 className="text-xl font-bold">Collections ({collections.data.length})</h2>

      <ErrorMessage error={remove.error} />

      <ul className="flex flex-col gap-3">
        {collections.data.map((collection) => (
          <li
            key={collection.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-200 bg-surface p-4"
          >
            <div>
              <p className="font-medium">{collection.name}</p>
              <p className="text-sm text-slate-600">{collection.description}</p>
            </div>
            <div className="flex gap-2">
              <button type="button" className="button" onClick={() => startEditing(collection)}>
                Edit
              </button>
              <button
                type="button"
                className="button button-danger"
                disabled={remove.isPending}
                onClick={() => confirmDelete(collection)}
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-4 rounded-md border border-slate-200 bg-surface p-4"
      >
        <h3 className="text-lg font-semibold">
          {editingId === null ? 'New collection' : 'Edit collection'}
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_6rem_6rem]">
          <div>
            <label htmlFor="collection-name" className="field-label">
              Name
            </label>
            <input
              id="collection-name"
              className="field-input"
              maxLength={100}
              required
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
          </div>
          <div>
            <label htmlFor="collection-order" className="field-label">
              Order
            </label>
            <input
              id="collection-order"
              type="number"
              className="field-input"
              required
              value={form.sortOrder}
              onChange={(event) => setForm({ ...form, sortOrder: Number(event.target.value) })}
            />
          </div>
        </div>
        <div>
          <label htmlFor="collection-description" className="field-label">
            Description
          </label>
          <input
            id="collection-description"
            className="field-input"
            maxLength={500}
            value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
          />
        </div>
        <ErrorMessage error={save.error} />
        <div className="flex gap-3">
          <button type="submit" className="button button-primary" disabled={save.isPending}>
            {save.isPending ? 'Saving…' : 'Save collection'}
          </button>
          {editingId !== null && (
            <button type="button" className="button" onClick={resetForm}>
              Cancel
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
