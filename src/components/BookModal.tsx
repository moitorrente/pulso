import { useState, type FormEvent } from 'react';
import { Star, X } from 'lucide-react';
import { db } from '../db/database';
import type { Book } from '../types';
import { createId, getTodayKey } from '../utils/dates';

interface BookModalProps {
  initialBook?: Book;
  onClose: () => void;
}

export function BookModal({ initialBook, onClose }: BookModalProps) {
  const [title, setTitle] = useState(initialBook?.title ?? '');
  const [author, setAuthor] = useState(initialBook?.author ?? '');
  const [status, setStatus] = useState<Book['status']>(initialBook?.status ?? 'reading');
  const [rating, setRating] = useState<Book['rating']>(initialBook?.rating);
  const [currentPage, setCurrentPage] = useState(
    initialBook?.currentPage !== undefined ? String(initialBook.currentPage) : ''
  );
  const [totalPages, setTotalPages] = useState(
    initialBook?.totalPages !== undefined ? String(initialBook.totalPages) : ''
  );
  const [notes, setNotes] = useState(initialBook?.notes ?? '');
  const [startedAt, setStartedAt] = useState(initialBook?.startedAt ?? '');
  const [finishedAt, setFinishedAt] = useState(initialBook?.finishedAt ?? '');

  const handleStatusChange = (nextStatus: Book['status']) => {
    setStatus(nextStatus);
    if (nextStatus === 'completed') {
      if (!finishedAt) setFinishedAt(getTodayKey());
      if (totalPages && Number(totalPages) > 0) setCurrentPage(totalPages);
    } else if (nextStatus === 'reading' && !startedAt) {
      setStartedAt(getTodayKey());
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const parsedTotal = totalPages.trim() === '' ? undefined : Math.max(1, Number(totalPages));
    const parsedCurrent =
      currentPage.trim() === ''
        ? parsedTotal && status === 'completed'
          ? parsedTotal
          : undefined
        : Math.max(0, Number(currentPage));

    const book: Book = {
      id: initialBook?.id ?? createId(),
      title: title.trim(),
      author: author.trim(),
      status,
      rating,
      currentPage:
        parsedCurrent !== undefined && parsedTotal !== undefined
          ? Math.min(parsedCurrent, parsedTotal)
          : parsedCurrent,
      totalPages: parsedTotal,
      notes: notes.trim() || undefined,
      startedAt: startedAt || undefined,
      finishedAt: finishedAt || undefined,
      createdAt: initialBook?.createdAt ?? new Date().toISOString(),
    };

    await db.books.put(book);
    onClose();
  };

  const previewPct =
    Number(totalPages) > 0
      ? Math.min(100, Math.max(0, Math.round(((Number(currentPage) || 0) / Number(totalPages)) * 100)))
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={initialBook ? 'Editar libro' : 'Nuevo libro'}
    >
      <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-line bg-surface p-5 shadow-xl sm:rounded-2xl dark:border-charcoal-line dark:bg-charcoal-card">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-ink dark:text-stone-100">
            {initialBook ? 'Editar libro' : 'Nuevo libro'}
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
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: Hábitos Atómicos"
              autoFocus
              className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3.5 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
              Autor
            </label>
            <input
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Ej: James Clear"
              className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3.5 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-muted dark:text-stone-400">
              Estado de lectura
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['reading', 'Leyendo'],
                  ['completed', 'Leído'],
                  ['wishlist', 'Pendiente'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => handleStatusChange(value)}
                  className={`min-h-[44px] rounded-xl border text-sm font-medium transition-colors ${
                    status === value
                      ? 'border-sage-600 bg-sage-50 text-sage-800 dark:border-sage-500 dark:bg-sage-900/40 dark:text-sage-200'
                      : 'border-line bg-paper text-ink-muted dark:border-charcoal-line dark:bg-charcoal dark:text-stone-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-medium text-ink-muted dark:text-stone-400">
                Puntuación
              </label>
              <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                {rating ? `${rating} / 5` : 'Sin puntuar'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {([1, 2, 3, 4, 5] as const).map((star) => {
                const filled = rating !== undefined && star <= rating;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating((prev) => (prev === star ? undefined : star))}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-paper transition-colors hover:bg-surface-muted dark:border-charcoal-line dark:bg-charcoal dark:hover:bg-charcoal-muted"
                    aria-label={`Puntuar con ${star} estrellas`}
                  >
                    <Star
                      className={`h-5 w-5 ${
                        filled
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-ink-muted/40 dark:text-stone-600'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-medium text-ink-muted dark:text-stone-400">
                Avance de lectura (opcional)
              </label>
              {previewPct !== null && (
                <span className="text-xs font-semibold tabular-nums text-sage-700 dark:text-sage-400">
                  {previewPct}%
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min={0}
                value={currentPage}
                onChange={(e) => setCurrentPage(e.target.value)}
                placeholder="Página actual (ej: 120)"
                className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
              />
              <input
                type="number"
                min={1}
                value={totalPages}
                onChange={(e) => setTotalPages(e.target.value)}
                placeholder="Total páginas (ej: 320)"
                className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
                Inicio (opcional)
              </label>
              <input
                type="date"
                value={startedAt}
                onChange={(e) => setStartedAt(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
                Fin (opcional)
              </label>
              <input
                type="date"
                value={finishedAt}
                onChange={(e) => setFinishedAt(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
              Reseña o ideas clave (opcional)
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="¿Qué te ha parecido o qué idea te llevas?"
              className="w-full resize-y rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
            />
          </div>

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
              className="min-h-[44px] rounded-xl bg-sage-600 px-5 text-sm font-medium text-white hover:bg-sage-700 dark:bg-sage-500"
            >
              Guardar libro
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
