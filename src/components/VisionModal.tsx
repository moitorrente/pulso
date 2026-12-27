import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImagePlus, Trash2, X } from 'lucide-react';
import { db } from '../db/database';
import type { VisionItem, VisionTint } from '../types';
import { createId } from '../utils/dates';

interface VisionModalProps {
  initialItem?: VisionItem;
  onClose: () => void;
}

const CATEGORY_PRESETS = ['Salud', 'Viajes', 'Carrera', 'Finanzas', 'Personal', 'Hogar'];

const TINT_OPTIONS: { id: VisionTint; label: string; swatch: string }[] = [
  { id: 'sage', label: 'Salvia', swatch: 'bg-sage-200 dark:bg-sage-800' },
  { id: 'sand', label: 'Arena', swatch: 'bg-stone-200 dark:bg-stone-700' },
  { id: 'amber', label: 'Ámbar', swatch: 'bg-amber-200 dark:bg-amber-800' },
  { id: 'terracotta', label: 'Terracota', swatch: 'bg-orange-200 dark:bg-orange-900' },
  { id: 'slate', label: 'Pizarra', swatch: 'bg-slate-200 dark:bg-slate-700' },
];

async function compressImageToDataUrl(file: File, maxDim = 960, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagen no válido.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo procesar la imagen.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function VisionModal({ initialItem, onClose }: VisionModalProps) {
  const [title, setTitle] = useState(initialItem?.title ?? '');
  const [caption, setCaption] = useState(initialItem?.caption ?? '');
  const [category, setCategory] = useState(initialItem?.category ?? 'Personal');
  const [horizon, setHorizon] = useState(initialItem?.horizon ?? '');
  const [tint, setTint] = useState<VisionTint>(initialItem?.tint ?? 'sage');
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(initialItem?.imageDataUrl);
  const [imageError, setImageError] = useState<string | null>(null);
  const [processingImage, setProcessingImage] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleImagePick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImageError(null);
    setProcessingImage(true);
    try {
      const compressed = await compressImageToDataUrl(file);
      setImageDataUrl(compressed);
    } catch {
      setImageError('No se pudo procesar la imagen. Prueba con JPG, PNG o WebP.');
    } finally {
      setProcessingImage(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const item: VisionItem = {
      id: initialItem?.id ?? createId(),
      title: title.trim(),
      caption: caption.trim() || undefined,
      category: category.trim() || 'Personal',
      horizon: horizon.trim() || undefined,
      imageDataUrl,
      tint,
      achieved: initialItem?.achieved ?? false,
      createdAt: initialItem?.createdAt ?? new Date().toISOString(),
    };

    await db.visionItems.put(item);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={initialItem ? 'Editar tarjeta de visión' : 'Nueva tarjeta de visión'}
    >
      <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-line bg-surface p-5 shadow-xl sm:rounded-2xl dark:border-charcoal-line dark:bg-charcoal-card">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-ink dark:text-stone-100">
            {initialItem ? 'Editar tarjeta' : 'Nueva tarjeta del Vision Board'}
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
          {/* Image uploader */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-muted dark:text-stone-400">
              Imagen (opcional · se guarda comprimida en local)
            </label>
            {imageDataUrl ? (
              <div className="relative overflow-hidden rounded-xl border border-line dark:border-charcoal-line">
                <img
                  src={imageDataUrl}
                  alt="Vista previa"
                  className="max-h-52 w-full object-cover"
                />
                <div className="absolute top-2 right-2 flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-lg bg-black/65 px-2.5 py-1.5 text-xs font-medium text-white backdrop-blur-xs hover:bg-black/80"
                  >
                    Cambiar
                  </button>
                  <button
                    type="button"
                    onClick={() => setImageDataUrl(undefined)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-black/65 text-white backdrop-blur-xs hover:bg-rose-600"
                    aria-label="Quitar imagen"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={processingImage}
                className="flex min-h-[72px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-paper/70 px-4 py-3 text-sm font-medium text-ink-muted hover:bg-surface-muted dark:border-charcoal-line dark:bg-charcoal/70 dark:text-stone-300 dark:hover:bg-charcoal-muted"
              >
                <ImagePlus className="h-5 w-5 text-sage-600 dark:text-sage-400" />
                {processingImage ? 'Optimizando imagen...' : 'Subir foto desde galería o PC'}
              </button>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleImagePick(e)}
              className="hidden"
            />
            {imageError && <p className="mt-1 text-xs text-rose-600">{imageError}</p>}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
              Título o intención
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: Correr mi primera media maratón"
              autoFocus
              className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3.5 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
              Descripción o afirmación (opcional)
            </label>
            <textarea
              rows={3}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="¿Cómo se ve o cómo te hace sentir lograrlo?"
              className="w-full resize-y rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
                Categoría
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                list="vision-categories"
                placeholder="Salud, Viajes, Carrera..."
                className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3.5 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
              />
              <datalist id="vision-categories">
                {CATEGORY_PRESETS.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
                Horizonte (opcional)
              </label>
              <input
                type="text"
                value={horizon}
                onChange={(e) => setHorizon(e.target.value)}
                placeholder="Ej: 2027, Este verano..."
                className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3.5 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
              />
            </div>
          </div>

          {!imageDataUrl && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink-muted dark:text-stone-400">
                Tono de tarjeta (sin foto)
              </label>
              <div className="flex flex-wrap gap-2">
                {TINT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTint(opt.id)}
                    className={`flex min-h-[38px] items-center gap-2 rounded-full border px-3 text-xs font-medium ${
                      tint === opt.id
                        ? 'border-sage-600 bg-sage-50 text-sage-900 dark:border-sage-400 dark:bg-sage-900/50 dark:text-sage-100'
                        : 'border-line bg-paper text-ink-muted dark:border-charcoal-line dark:bg-charcoal dark:text-stone-300'
                    }`}
                  >
                    <span className={`h-3.5 w-3.5 rounded-full ${opt.swatch}`} />
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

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
              disabled={processingImage}
              className="min-h-[44px] rounded-xl bg-sage-600 px-5 text-sm font-medium text-white hover:bg-sage-700 disabled:opacity-60 dark:bg-sage-500"
            >
              Guardar en tablero
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
