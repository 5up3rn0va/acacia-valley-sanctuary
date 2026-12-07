import {
  BookOpen,
  Camera,
  Check,
  Compass,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { KeyboardEvent, useRef } from 'react';
import { SPECIES_LIST } from '../data/species';

interface SanctuarySidebarProps {
  isOpen: boolean;
  onToggleOpen: () => void;
  selectedSpeciesId: string | null;
  visitedIds: Set<string>;
  photographedIds: Set<string>;
  photoCount: number;
  onSelectSpecies: (id: string) => void;
  onOpenSpeciesGuide: (id: string) => void;
  onSelectOverview: () => void;
  onOpenAlbum: () => void;
}

export function SanctuarySidebar({
  isOpen,
  onToggleOpen,
  selectedSpeciesId,
  visitedIds,
  photographedIds,
  photoCount,
  onSelectSpecies,
  onOpenSpeciesGuide,
  onSelectOverview,
  onOpenAlbum,
}: SanctuarySidebarProps) {
  const listRef = useRef<HTMLUListElement | null>(null);

  const handleListKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    const buttons = Array.from(
      listRef.current?.querySelectorAll<HTMLButtonElement>('button[data-species-item="true"]') ?? []
    );
    if (buttons.length === 0) return;
    const currentIdx = buttons.findIndex((b) => b === document.activeElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = buttons[(currentIdx + 1) % buttons.length];
      next?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = buttons[(currentIdx - 1 + buttons.length) % buttons.length];
      prev?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      buttons[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      buttons[buttons.length - 1]?.focus();
    }
  };

  if (!isOpen) {
    return (
      <div className="fixed top-4 left-4 z-20 flex items-center gap-2 pointer-events-auto">
        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded={false}
          aria-controls="sanctuary-sidebar"
          className="nav-glass inline-flex min-h-[44px] items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-[#f4f7f5] transition-all hover:border-white/35 hover:shadow-[0_16px_40px_rgba(0,0,0,0.5),inset_0_1px_1.5px_0_rgba(255,255,255,0.35)]"
        >
          <PanelLeftOpen className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          <span className="whitespace-nowrap font-medium">Sanctuary Directory</span>
        </button>
      </div>
    );
  }

  return (
    <aside
      id="sanctuary-sidebar"
      aria-label="Sanctuary navigation and wildlife directory"
      className="nav-glass fixed top-3 bottom-3 left-3 z-20 flex w-[min(296px,calc(100vw-24px))] flex-col rounded-2xl text-[#f4f7f5] shadow-2xl pointer-events-auto overflow-hidden"
    >
      {/* Header */}
      <div className="relative flex items-start justify-between gap-3 border-b border-white/12 bg-white/[0.04] px-4 py-3.5 backdrop-blur-sm">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="inline-block h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]"
              aria-hidden="true"
            />
            <h1 className="font-display text-lg font-bold leading-tight tracking-tight text-white">
              Acacia Valley
            </h1>
          </div>
          <p className="mt-1 text-xs font-medium text-[#c2d3c9] tabular-nums">
            {visitedIds.size} of {SPECIES_LIST.length} species observed
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded={true}
          aria-controls="sanctuary-sidebar"
          aria-label="Collapse sanctuary directory sidebar"
          title="Collapse sidebar ([)"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/[0.06] text-[#dbe5df] transition-colors hover:bg-white/[0.14] hover:text-white"
        >
          <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Overview & Photo Album Quick Actions */}
      <div className="grid grid-cols-2 gap-2 border-b border-white/12 bg-black/15 px-3 py-2.5">
        <button
          type="button"
          onClick={onSelectOverview}
          aria-pressed={selectedSpeciesId === null}
          className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
            selectedSpeciesId === null
              ? 'border-emerald-400/80 bg-emerald-500/25 text-emerald-200 shadow-[0_0_16px_rgba(52,211,153,0.3),inset_0_1px_1px_rgba(255,255,255,0.25)] backdrop-blur-md'
              : 'nav-glass-card text-[#e6f0ea] hover:text-white'
          }`}
        >
          <Compass
            className={`h-3.5 w-3.5 shrink-0 ${
              selectedSpeciesId === null ? 'text-emerald-300' : 'text-[#a9baa0]'
            }`}
            aria-hidden="true"
          />
          <span>Overview</span>
        </button>
        <button
          type="button"
          onClick={onOpenAlbum}
          className="nav-glass-card inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-[#e6f0ea] transition-all hover:text-white whitespace-nowrap"
        >
          <Camera className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
          <span className="tabular-nums">Album ({photoCount})</span>
        </button>
      </div>

      {/* Scrollable Wildlife Species Directory */}
      <nav
        aria-label="Wildlife species directory"
        className="sanctuary-scroll flex-1 overflow-y-auto px-3 py-2.5"
      >
        <ul
          ref={listRef}
          onKeyDown={handleListKeyDown}
          className="space-y-1.5"
          role="list"
        >
          {SPECIES_LIST.map((species) => {
            const isSelected = selectedSpeciesId === species.id;
            const isVisited = visitedIds.has(species.id);
            const isPhotographed = photographedIds.has(species.id);

            return (
              <li key={species.id} className="group">
                <div
                  className={`flex items-stretch rounded-xl border transition-all duration-150 ${
                    isSelected
                      ? 'border-emerald-400/80 bg-emerald-500/25 shadow-[0_0_16px_rgba(16,185,129,0.25),inset_0_1px_1px_rgba(255,255,255,0.25)] backdrop-blur-md'
                      : 'nav-glass-card'
                  }`}
                >
                  <button
                    type="button"
                    data-species-item="true"
                    onClick={() => onSelectSpecies(species.id)}
                    aria-current={isSelected ? 'location' : undefined}
                    className="flex min-h-[54px] flex-1 flex-col justify-center px-3 py-2 text-left focus-visible:rounded-l-xl"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-white leading-snug">
                        <span className="font-mono-tabular mr-1.5 text-xs font-bold text-emerald-400">
                          {species.index}.
                        </span>
                        {species.commonName}
                      </span>
                      {isVisited && (
                        <Check
                          className="h-3.5 w-3.5 shrink-0 text-emerald-400"
                          aria-label="Observed"
                        />
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[#c2d3c9]">
                      <span className="italic text-[#d8e8de]">{species.scientificName}</span>
                      <span className="text-white/40" aria-hidden="true">·</span>
                      <span className="font-medium text-[#9ec4af]">{species.biomeLabel}</span>
                      {isPhotographed && (
                        <>
                          <span className="text-white/40" aria-hidden="true">·</span>
                          <span className="text-emerald-300 font-semibold">Photographed</span>
                        </>
                      )}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenSpeciesGuide(species.id)}
                    aria-label={`Open educational guide for ${species.commonName}`}
                    title={`Species facts: ${species.commonName}`}
                    className="flex w-10 shrink-0 items-center justify-center border-l border-white/12 text-[#c2d3c9] transition-colors hover:bg-emerald-500/20 hover:text-emerald-300 focus-visible:rounded-r-xl"
                  >
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Keyboard Navigation Hint Footer */}
      <div className="border-t border-white/12 bg-black/20 px-4 py-2.5 text-xs text-[#c2d3c9] backdrop-blur-sm">
        <p className="leading-relaxed">
          Keys{' '}
          <span className="font-mono-tabular rounded border border-white/15 bg-white/[0.08] px-1.5 py-0.5 font-semibold text-emerald-300">
            1–8
          </span>{' '}
          visit animals ·{' '}
          <span className="font-mono-tabular rounded border border-white/15 bg-white/[0.08] px-1.5 py-0.5 font-semibold text-emerald-300">
            I
          </span>{' '}
          facts ·{' '}
          <span className="font-mono-tabular rounded border border-white/15 bg-white/[0.08] px-1.5 py-0.5 font-semibold text-emerald-300">
            P
          </span>{' '}
          photo mode
        </p>
      </div>
    </aside>
  );
}
