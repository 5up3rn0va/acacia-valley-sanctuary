import { Keyboard, X } from 'lucide-react';
import { useEffect, useRef } from 'react';

interface ShortcutsDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

const SHORTCUT_GROUPS = [
  {
    heading: 'Navigation & Species',
    items: [
      { keys: '1 – 8', desc: 'Visit wildlife species 1 through 8' },
      { keys: '0', desc: 'Return to Sanctuary Panorama overview' },
      { keys: 'I', desc: 'Open or close Educational Species Guide' },
      { keys: '[', desc: 'Collapse or expand Sanctuary Directory sidebar' },
    ],
  },
  {
    heading: '3D Camera & Time',
    items: [
      { keys: 'Drag / Scroll', desc: 'Orbit and zoom camera around habitat' },
      { keys: 'W A S D / Arrows', desc: 'Pan sanctuary camera across terrain' },
      { keys: '+ / -', desc: 'Zoom camera closer or farther' },
      { keys: 'T', desc: 'Play or pause 24-hour day-night cycle' },
    ],
  },
  {
    heading: 'Photography & Display',
    items: [
      { keys: 'P', desc: 'Toggle Wildlife Photo Mode viewfinder' },
      { keys: 'Space', desc: 'Capture PNG photograph (in Photo Mode)' },
      { keys: 'H', desc: 'Hide or show bottom control dock' },
      { keys: 'Esc', desc: 'Close dialog or exit Photo Mode' },
    ],
  },
];

export function ShortcutsDialog({ isOpen, onClose }: ShortcutsDialogProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prev = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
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
      prev?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-dialog-title"
        className="sanctuary-glass flex max-h-[calc(100vh-32px)] w-full max-w-xl flex-col overflow-hidden rounded-2xl text-[#f4f7f5] shadow-2xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Keyboard className="h-5 w-5 shrink-0 text-emerald-400" aria-hidden="true" />
            <h2
              id="shortcuts-dialog-title"
              className="font-display truncate text-lg font-semibold sm:text-xl [text-shadow:0_1px_4px_rgba(0,0,0,0.5)]"
            >
              Keyboard & Accessibility Guide
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close keyboard and accessibility guide"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] text-[#dbe5df] transition-all hover:border-white/25 hover:bg-white/[0.12] hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="sanctuary-scroll flex-1 space-y-4 overflow-y-auto p-4 text-sm sm:p-5">
          {SHORTCUT_GROUPS.map((group) => (
            <section key={group.heading}>
              <h3 className="mb-1.5 text-xs font-semibold text-emerald-300">{group.heading}</h3>
              <ul className="sanctuary-glass-card divide-y divide-white/10 rounded-xl">
                {group.items.map((item) => (
                  <li
                    key={item.keys}
                    className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2"
                  >
                    <span className="min-w-0 text-[#dbe5df]">{item.desc}</span>
                    <kbd className="font-mono-tabular shrink-0 rounded border border-white/15 bg-white/[0.08] px-2 py-0.5 text-xs text-emerald-300">
                      {item.keys}
                    </kbd>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
