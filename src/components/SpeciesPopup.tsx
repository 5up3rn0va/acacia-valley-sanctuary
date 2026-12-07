import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  ShieldAlert,
  Volume2,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ConservationStatus, SpeciesData } from '../data/species';

interface SpeciesPopupProps {
  species: SpeciesData | null;
  onClose: () => void;
  onPlayCall: (species: SpeciesData) => Promise<number>;
  onEnterPhotoMode: () => void;
  onNavigateSpecies: (direction: -1 | 1) => void;
  isDockCollapsed?: boolean;
}

function getStatusMeta(status: ConservationStatus) {
  switch (status) {
    case 'Endangered':
      return {
        icon: ShieldAlert,
        textClass: 'text-rose-300',
        label: 'IUCN Status: Endangered',
      };
    case 'Vulnerable':
      return {
        icon: AlertTriangle,
        textClass: 'text-amber-300',
        label: 'IUCN Status: Vulnerable',
      };
    case 'Near Threatened':
      return {
        icon: Info,
        textClass: 'text-sky-300',
        label: 'IUCN Status: Near Threatened',
      };
    case 'Least Concern':
    default:
      return {
        icon: CheckCircle2,
        textClass: 'text-emerald-300',
        label: 'IUCN Status: Least Concern',
      };
  }
}

export function SpeciesPopup({
  species,
  onClose,
  onPlayCall,
  onEnterPhotoMode,
  onNavigateSpecies,
  isDockCollapsed = false,
}: SpeciesPopupProps) {
  const [factIndex, setFactIndex] = useState(0);
  const [isPlayingCall, setIsPlayingCall] = useState(false);
  const playTimerRef = useRef<number | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setFactIndex(0);
    setIsPlayingCall(false);
    if (playTimerRef.current !== null) {
      window.clearTimeout(playTimerRef.current);
      playTimerRef.current = null;
    }
  }, [species?.id]);

  useEffect(() => {
    return () => {
      if (playTimerRef.current !== null) {
        window.clearTimeout(playTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!species) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => !el.hasAttribute('disabled'));
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      prevFocus?.focus();
    };
  }, [species, onClose]);

  if (!species) return null;

  const statusMeta = getStatusMeta(species.conservationStatus);
  const StatusIcon = statusMeta.icon;
  const activeFact = species.facts[factIndex] ?? species.facts[0];

  return (
    <div className="fixed top-3 sm:top-4 right-3 sm:right-5 z-30 pointer-events-none flex flex-col justify-start">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="species-popup-title"
        className="pointer-events-auto flex w-[min(410px,calc(100vw-24px))] flex-col rounded-2xl border border-white/15 bg-[#101613]/75 text-[#f4f7f5] shadow-2xl overflow-hidden transition-[max-height] duration-200"
        style={{
          maxHeight: isDockCollapsed
            ? 'calc(100vh - 68px)'
            : 'calc(100vh - 138px)',
        }}
      >
        {/* Pinned Header */}
        <div className="relative flex shrink-0 items-start justify-between gap-4 border-b border-white/10 bg-[#0d1410]/50 px-5 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#c4d4cc]">
              <span>{species.biomeLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="italic">{species.scientificName}</span>
            </div>
            <h2
              id="species-popup-title"
              className="mt-1 font-display text-2xl font-semibold leading-tight text-[#f4f7f5]"
              style={{ textWrap: 'balance' }}
            >
              {species.commonName}
            </h2>
            <div className={`mt-2 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#16201b]/70 px-2.5 py-1 text-xs font-medium ${statusMeta.textClass}`}>
              <StatusIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{statusMeta.label}</span>
              <span className="text-white/30" aria-hidden="true">
                ·
              </span>
              <span className="font-normal text-[#d0dfd7]">{species.populationTrend}</span>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close species educational guide"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-[#18221d]/75 text-[#dbe5df] transition-colors hover:bg-[#223029]/90 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Summary & Details */}
        <div className="sanctuary-scroll flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <p className="text-sm leading-relaxed text-[#dbe5df]">
            {species.summary}
          </p>

          {/* Biological Metrics Table (tabular numerals in translucent card) */}
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border border-white/12 bg-[#16201b]/70 p-3.5 text-xs">
            <div>
              <dt className="text-[#a6baa0]">Body Mass</dt>
              <dd className="mt-0.5 font-mono-tabular text-sm font-semibold text-[#f4f7f5]">
                {species.stats.weight}
              </dd>
            </div>
            <div>
              <dt className="text-[#a6baa0]">Stature</dt>
              <dd className="mt-0.5 font-mono-tabular text-sm font-semibold text-[#f4f7f5]">
                {species.stats.heightOrLength}
              </dd>
            </div>
            <div>
              <dt className="text-[#a6baa0]">Wild Lifespan</dt>
              <dd className="mt-0.5 font-mono-tabular text-sm font-semibold text-[#f4f7f5]">
                {species.stats.lifespan}
              </dd>
            </div>
            <div>
              <dt className="text-[#a6baa0]">Top Speed</dt>
              <dd className="mt-0.5 font-mono-tabular text-sm font-semibold text-[#f4f7f5]">
                {species.stats.topSpeed}
              </dd>
            </div>
          </dl>

          {/* Ecology & Diet (Translucent Card) */}
          <div className="space-y-2.5 rounded-xl border border-white/12 bg-[#16201b]/70 p-3.5 text-sm">
            <div>
              <h3 className="text-xs font-semibold text-[#a6baa0]">Ecological Role</h3>
              <p className="mt-0.5 text-[#e4ede8]">{species.ecologicalRole}</p>
            </div>
            <div className="border-t border-white/10 pt-2.5">
              <h3 className="text-xs font-semibold text-[#a6baa0]">Diet & Foraging</h3>
              <p className="mt-0.5 text-[#e4ede8]">{species.diet}</p>
            </div>
            <div className="border-t border-white/10 pt-2.5">
              <h3 className="text-xs font-semibold text-[#a6baa0]">Daily Rhythm</h3>
              <p className="mt-0.5 text-[#e4ede8]">{species.activityPattern}</p>
            </div>
          </div>

          {/* Interactive Field Facts Carousel (Translucent Card) */}
          <div className="rounded-xl border border-white/12 bg-[#16201b]/70 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-emerald-300">
                Field Fact {factIndex + 1} of {species.facts.length} · {activeFact.title}
              </h3>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setFactIndex((prev) => (prev - 1 + species.facts.length) % species.facts.length)
                  }
                  aria-label="Previous species fact"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-[#18221d]/75 text-[#d5e1da] transition-colors hover:bg-[#223029]/90 hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setFactIndex((prev) => (prev + 1) % species.facts.length)}
                  aria-label="Next species fact"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-[#18221d]/75 text-[#d5e1da] transition-colors hover:bg-[#223029]/90 hover:text-white"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[#dde7e1]">{activeFact.detail}</p>
          </div>

          {/* Vocalization Synthesis Action (Translucent Card) */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-white/12 bg-[#16201b]/70 px-3.5 py-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#f4f7f5]">{species.vocalProfile.label}</p>
              <p className="text-xs text-[#a9bab1] truncate">{species.vocalProfile.description}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsPlayingCall(true);
                void onPlayCall(species).then((durationMs) => {
                  if (playTimerRef.current !== null) {
                    window.clearTimeout(playTimerRef.current);
                  }
                  playTimerRef.current = window.setTimeout(() => {
                    setIsPlayingCall(false);
                    playTimerRef.current = null;
                  }, Math.max(400, durationMs));
                });
              }}
              aria-pressed={isPlayingCall}
              className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                isPlayingCall
                  ? 'border-emerald-300 bg-emerald-400 text-[#061811]'
                  : 'border-emerald-400/40 bg-[#1a2922]/80 text-emerald-300 hover:bg-[#22362d]/90'
              }`}
            >
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isPlayingCall ? 'Playing…' : 'Listen'}</span>
            </button>
          </div>
        </div>

        {/* Pinned Footer Actions */}
        <div className="relative flex shrink-0 items-center justify-between gap-2 border-t border-white/10 bg-[#0d1410]/60 px-5 py-3.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onNavigateSpecies(-1)}
              aria-label="Visit previous species"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-white/15 bg-[#18221d]/75 px-3 py-2 text-xs font-medium text-[#e0eae4] transition-colors hover:bg-[#223029]/90 hover:text-white"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Previous</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateSpecies(1)}
              aria-label="Visit next species"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-white/15 bg-[#18221d]/75 px-3 py-2 text-xs font-medium text-[#e0eae4] transition-colors hover:bg-[#223029]/90 hover:text-white"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={onEnterPhotoMode}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-emerald-400 px-4 py-2 text-xs font-semibold text-[#061811] transition-colors hover:bg-emerald-300 whitespace-nowrap"
          >
            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Photograph</span>
          </button>
        </div>
      </div>
    </div>
  );
}
