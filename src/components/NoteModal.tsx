import { useState, type FormEvent } from 'react';
import { Star, X } from 'lucide-react';
import { db } from '../db/database';
import type { Goal, Note } from '../types';
import { createId, getTodayKey } from '../utils/dates';

interface NoteModalProps {
  initialNote?: Note;
  defaultDate?: string;
  goals: Goal[];
  onClose: () => void;
}

export function NoteModal({ initialNote, defaultDate, goals, onClose }: NoteModalProps) {
  const [title, setTitle] = useState(initialNote?.title ?? '');
  const [content, setContent] = useState(initialNote?.content ?? '');
  const [date, setDate] = useState(initialNote?.date ?? defaultDate ?? getTodayKey());
  const [goalId, setGoalId] = useState(initialNote?.goalId ?? '');
  const [featured, setFeatured] = useState(initialNote?.featured ?? false);
  const [tagsInput, setTagsInput] = useState((initialNote?.tags ?? []).join(', '));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !content.trim()) return;

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    const note: Note = {
      id: initialNote?.id ?? createId(),
      title: title.trim() || 'Nota sin título',
      content: content.trim(),
      date,
      goalId: goalId || undefined,
      featured,
      tags: Array.from(new Set(tags)),
    };

    await db.notes.put(note);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={initialNote ? 'Editar nota' : 'Nueva nota'}
    >
      <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-line bg-surface p-5 shadow-xl sm:rounded-2xl dark:border-charcoal-line dark:bg-charcoal-card">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-ink dark:text-stone-100">
            {initialNote ? 'Editar nota' : 'Nueva nota'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-ink-muted hover:bg-surface-muted dark:text-stone-400 dark:hover:bg-charcoal-muted"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
              Título
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Idea, aprendizaje o reflexión..."
              autoFocus
              className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3.5 py-2 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
              Contenido
            </label>
            <textarea
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Escribe libremente..."
              className="w-full resize-y rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
                Fecha
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
                Vincular a meta (opcional)
              </label>
              <select
                value={goalId}
                onChange={(e) => setGoalId(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
              >
                <option value="">Sin meta vinculada</option>
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
              Etiquetas (separadas por coma)
            </label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="hábitos, energía, lectura"
              className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3.5 py-2 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
            />
          </div>

          <button
            type="button"
            onClick={() => setFeatured((f) => !f)}
            className={`flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3.5 py-2 text-sm transition-colors ${
              featured
                ? 'border-amber-400/60 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-amber-200'
                : 'border-line bg-paper text-ink-muted dark:border-charcoal-line dark:bg-charcoal dark:text-stone-400'
            }`}
          >
            <span className="flex items-center gap-2 font-medium">
              <Star className={`h-4 w-4 ${featured ? 'fill-amber-400 text-amber-500' : ''}`} />
              Destacar para el cierre mensual
            </span>
            <span className="text-xs">{featured ? 'Destacada' : 'Normal'}</span>
          </button>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl px-4 text-sm font-medium text-ink-muted hover:bg-surface-muted dark:text-stone-400 dark:hover:bg-charcoal-muted"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-sage-600 px-5 text-sm font-medium text-white shadow-sm hover:bg-sage-700 dark:bg-sage-500 dark:hover:bg-sage-600"
            >
              Guardar nota
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
