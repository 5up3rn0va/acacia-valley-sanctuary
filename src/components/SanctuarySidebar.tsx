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
          className="inline-flex min-h-[42px] items-center gap-2.5 rounded-lg border border-white/15 bg-[#101613]/[0.94] px-3.5 py-2 text-sm font-medium text-[#f4f7f5] shadow-lg transition-colors hover:bg-[#1a2420]"
        >
          <PanelLeftOpen className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          <span className="whitespace-nowrap">Sanctuary Directory</span>
        </button>
      </div>
    );
  }

  return (
    <aside
      id="sanctuary-sidebar"
      aria-label="Sanctuary navigation and wildlife directory"
      className="fixed top-3 bottom-3 left-3 z-20 flex w-[min(296px,calc(100vw-24px))] flex-col rounded-xl border border-white/14 bg-[#101613]/[0.94] text-[#f4f7f5] shadow-2xl pointer-events-auto"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-white/10 px-4 py-3.5">
        <div className="min-w-0">
          <h1 className="font-display text-lg font-semibold leading-tight tracking-tight text-[#f4f7f5]">
            Acacia Valley
          </h1>
          <p className="mt-0.5 text-xs text-[#b5c4bc] tabular-nums">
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
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/12 bg-[#18211d] text-[#dbe5df] transition-colors hover:bg-[#222f29] hover:text-white"
        >
          <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Overview & Photo Album Quick Actions */}
      <div className="grid grid-cols-2 gap-2 border-b border-white/10 px-3 py-2.5">
        <button
          type="button"
          onClick={onSelectOverview}
          aria-pressed={selectedSpeciesId === null}
          className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
            selectedSpeciesId === null
              ? 'border-emerald-400/60 bg-emerald-400 text-[#071912]'
              : 'border-white/12 bg-[#161f1b] text-[#e1ebe5] hover:bg-[#1e2a25]'
          }`}
        >
          <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Overview</span>
        </button>
        <button
          type="button"
          onClick={onOpenAlbum}
          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-[#161f1b] px-2.5 py-2 text-xs font-medium text-[#e1ebe5] transition-colors hover:bg-[#1e2a25] whitespace-nowrap"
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
                  className={`flex items-stretch rounded-lg border transition-colors ${
                    isSelected
                      ? 'border-emerald-400/70 bg-[#1a2822]'
                      : 'border-white/10 bg-[#141c18] hover:border-white/22 hover:bg-[#19231e]'
                  }`}
                >
                  <button
                    type="button"
                    data-species-item="true"
                    onClick={() => onSelectSpecies(species.id)}
                    aria-current={isSelected ? 'location' : undefined}
                    className="flex min-h-[54px] flex-1 flex-col justify-center px-3 py-2 text-left focus-visible:rounded-l-lg"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#f4f7f5] leading-snug">
                        <span className="font-mono-tabular mr-1.5 text-xs text-emerald-400">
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
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[#a9bab1]">
                      <span className="italic">{species.scientificName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{species.biomeLabel}</span>
                      {isPhotographed && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-300">Photographed</span>
                        </>
                      )}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenSpeciesGuide(species.id)}
                    aria-label={`Open educational guide for ${species.commonName}`}
                    title={`Species facts: ${species.commonName}`}
                    className="flex w-10 shrink-0 items-center justify-center border-l border-white/10 text-[#b7c7be] transition-colors hover:bg-[#22312a] hover:text-emerald-300 focus-visible:rounded-r-lg"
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
      <div className="border-t border-white/10 px-4 py-2.5 text-xs text-[#a4b5ac]">
        <p className="leading-relaxed">
          Keys <span className="font-mono-tabular text-[#e2ece6]">1–8</span> visit animals ·{' '}
          <span className="font-mono-tabular text-[#e2ece6]">I</span> facts ·{' '}
          <span className="font-mono-tabular text-[#e2ece6]">P</span> photo mode
        </p>
      </div>
    </aside>
  );
}
