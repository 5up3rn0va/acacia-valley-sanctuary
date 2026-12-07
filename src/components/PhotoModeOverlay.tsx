import { Camera, Download, Grid3X3, Image as ImageIcon, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatTimeOfDay, getDayPhaseLabel } from '../data/species';

export interface CapturedPhoto {
  id: string;
  dataUrl: string;
  speciesName: string;
  scientificName: string;
  timeLabel: string;
  focalLengthMm: number;
  capturedAt: string;
}

interface PhotoModeOverlayProps {
  active: boolean;
  focalFov: number;
  onChangeFov: (fov: number) => void;
  timeOfDay: number;
  subjectName: string;
  shutterFlash: boolean;
  photoCount: number;
  onCapture: () => void;
  onExit: () => void;
  onOpenAlbum: () => void;
}

export function PhotoModeOverlay({
  active,
  focalFov,
  onChangeFov,
  timeOfDay,
  subjectName,
  shutterFlash,
  photoCount,
  onCapture,
  onExit,
  onOpenAlbum,
}: PhotoModeOverlayProps) {
  const [showGrid, setShowGrid] = useState(true);

  if (!active) return null;

  // Approximate 35mm equivalent focal length from vertical FOV
  const focalMm = Math.round(24 / Math.tan((focalFov * Math.PI) / 360) / 1.45);

  return (
    <div
      role="region"
      aria-label="Wildlife photography viewfinder"
      className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between"
    >
      {/* Shutter Flash Effect */}
      {shutterFlash && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-white/85 transition-opacity duration-150"
        />
      )}

      {/* Rule of Thirds Viewfinder Grid */}
      {showGrid && (
        <div aria-hidden="true" className="fixed inset-8 sm:inset-14 pointer-events-none">
          <div className="relative h-full w-full border border-white/25">
            <div className="absolute inset-y-0 left-1/3 w-px bg-white/20" />
            <div className="absolute inset-y-0 left-2/3 w-px bg-white/20" />
            <div className="absolute inset-x-0 top-1/3 h-px bg-white/20" />
            <div className="absolute inset-x-0 top-2/3 h-px bg-white/20" />
            {/* Center reticle */}
            <div className="absolute top-1/2 left-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 border border-emerald-300/80" />
          </div>
        </div>
      )}

      {/* Top Viewfinder Bar */}
      <div className="pointer-events-auto flex items-center justify-between gap-4 px-5 pt-4">
        <div className="rounded-lg border border-white/15 bg-[#101613]/[0.92] px-3.5 py-2 text-xs text-[#e8f0eb]">
          <span className="font-semibold text-emerald-300">Photo Mode</span>
          <span className="mx-2 text-[#8ea197]" aria-hidden="true">
            ·
          </span>
          <span>Subject: {subjectName}</span>
          <span className="mx-2 text-[#8ea197]" aria-hidden="true">
            ·
          </span>
          <span className="font-mono-tabular">
            {formatTimeOfDay(timeOfDay)} ({getDayPhaseLabel(timeOfDay)})
          </span>
        </div>

        <button
          type="button"
          onClick={onExit}
          aria-label="Exit photo mode"
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#101613]/[0.94] px-3.5 py-2 text-xs font-medium text-[#f4f7f5] hover:bg-[#1d2722]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
          <span>Exit (Esc)</span>
        </button>
      </div>

      {/* Bottom Camera Controls */}
      <div className="pointer-events-auto mx-auto mb-5 flex w-[min(640px,calc(100vw-24px))] flex-wrap items-center justify-between gap-3 rounded-xl border border-white/15 bg-[#101613]/75 px-4 py-3 text-[#f4f7f5] shadow-2xl">
        <div className="flex min-w-[190px] flex-1 items-center gap-3">
          <label htmlFor="camera-zoom-slider" className="text-xs font-medium text-[#d8e3dd] whitespace-nowrap">
            Lens <span className="font-mono-tabular text-emerald-300">{focalMm}mm</span>
          </label>
          <input
            id="camera-zoom-slider"
            type="range"
            min={18}
            max={64}
            step={1}
            value={82 - focalFov}
            aria-valuetext={`${focalMm} millimeter lens`}
            onChange={(e) => onChangeFov(82 - parseInt(e.target.value, 10))}
            className="sanctuary-slider w-full"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            aria-pressed={showGrid}
            aria-label={showGrid ? 'Hide rule of thirds grid' : 'Show rule of thirds grid'}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border transition-colors ${
              showGrid
                ? 'border-emerald-400/50 bg-[#1c2b24] text-emerald-300'
                : 'border-white/15 bg-[#17201c] text-[#c8d6ce]'
            }`}
          >
            <Grid3X3 className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenAlbum}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#17201c] px-3 py-2 text-xs font-medium text-[#e1ebe5] hover:bg-[#212d27] whitespace-nowrap"
          >
            <ImageIcon className="h-4 w-4 text-emerald-300" aria-hidden="true" />
            <span className="tabular-nums">Album ({photoCount})</span>
          </button>

          <button
            type="button"
            onClick={onCapture}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2 text-xs font-semibold text-[#061811] transition-colors hover:bg-emerald-300 whitespace-nowrap"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span>Capture (Space)</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface PhotoAlbumModalProps {
  isOpen: boolean;
  photos: CapturedPhoto[];
  onClose: () => void;
  onDeletePhoto: (id: string) => void;
}

export function PhotoAlbumModal({
  isOpen,
  photos,
  onClose,
  onDeletePhoto,
}: PhotoAlbumModalProps) {
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prev = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      prev?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="album-dialog-title"
        className="sanctuary-glass flex max-h-[88vh] w-full max-w-4xl flex-col rounded-2xl text-[#f4f7f5] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <h2 id="album-dialog-title" className="font-display text-xl font-semibold [text-shadow:0_1px_4px_rgba(0,0,0,0.5)]">
              Sanctuary Field Album
            </h2>
            <p className="mt-0.5 text-xs text-[#a9bab1] tabular-nums">
              {photos.length} {photos.length === 1 ? 'photograph' : 'photographs'} captured in this session
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close sanctuary field album"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] text-[#dbe5df] transition-all hover:border-white/25 hover:bg-white/[0.12] hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="sanctuary-scroll flex-1 overflow-y-auto p-5">
          {photos.length === 0 ? (
            <div className="sanctuary-glass-card flex flex-col items-center justify-center rounded-xl py-14 px-6 text-center">
              <Camera className="h-8 w-8 text-emerald-400" aria-hidden="true" />
              <h3 className="mt-3 text-base font-semibold text-[#f4f7f5]">
                No wildlife photographs yet
              </h3>
              <p className="mt-1 max-w-sm text-sm text-[#adc0b6]">
                Open Photo Mode from the bottom toolbar or press P while viewing any animal to frame and save PNG snapshots.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {photos.map((photo) => (
                <article
                  key={photo.id}
                  className="sanctuary-glass-card overflow-hidden rounded-xl transition-all"
                >
                  <img
                    src={photo.dataUrl}
                    alt={`${photo.speciesName} photographed at ${photo.timeLabel} with ${photo.focalLengthMm}mm lens`}
                    className="aspect-video w-full object-cover bg-[#0b100e]"
                  />
                  <div className="flex items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-[#f4f7f5]">
                        {photo.speciesName}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#a9bab1] font-mono-tabular truncate">
                        {photo.timeLabel} · {photo.focalLengthMm}mm
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={photo.dataUrl}
                        download={`acacia-valley-${photo.speciesName
                          .toLowerCase()
                          .replace(/\s+/g, '-')}.png`}
                        aria-label={`Download PNG photograph of ${photo.speciesName}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-400 px-3 text-xs font-semibold text-[#061811] shadow-[0_0_12px_rgba(52,211,153,0.3)] transition-colors hover:bg-emerald-300"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Save PNG</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => onDeletePhoto(photo.id)}
                        aria-label={`Delete photograph of ${photo.speciesName}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] text-[#c8d6ce] transition-colors hover:bg-rose-950/80 hover:text-rose-200"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
