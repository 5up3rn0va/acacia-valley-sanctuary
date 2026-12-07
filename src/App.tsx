import { BookOpen, Compass } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { sanctuaryAudio } from './audio/sanctuaryAudio';
import { BottomControlDock } from './components/BottomControlDock';
import {
  CapturedPhoto,
  PhotoAlbumModal,
  PhotoModeOverlay,
} from './components/PhotoModeOverlay';
import { SanctuarySidebar } from './components/SanctuarySidebar';
import { ShortcutsDialog } from './components/ShortcutsDialog';
import { SpeciesPopup } from './components/SpeciesPopup';
import {
  formatTimeOfDay,
  getDayPhaseLabel,
  SPECIES_LIST,
  SpeciesData,
} from './data/species';
import { SanctuaryCanvas, SanctuaryCanvasHandle } from './three/SanctuaryCanvas';

export default function App() {
  const canvasRef = useRef<SanctuaryCanvasHandle | null>(null);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);

  const [selectedSpeciesId, setSelectedSpeciesId] = useState<string | null>(null);
  const [hoveredSpeciesId, setHoveredSpeciesId] = useState<string | null>(null);
  const [guideSpeciesId, setGuideSpeciesId] = useState<string | null>(null);

  const [visitedIds, setVisitedIds] = useState<Set<string>>(() => new Set());
  const [photographedIds, setPhotographedIds] = useState<Set<string>>(() => new Set());

  // Realistic 24h Day-Night Cycle (default 10:15 morning sunlight)
  const [timeOfDay, setTimeOfDay] = useState<number>(10.25);
  const [isCyclePlaying, setIsCyclePlaying] = useState<boolean>(false);

  // Audio soundscape (off until user clicks, respects browser autoplay rules)
  const [isAudioEnabled, setIsAudioEnabled] = useState<boolean>(false);

  // Photo Mode & Field Album
  const [photoMode, setPhotoMode] = useState<boolean>(false);
  const [cameraFov, setCameraFov] = useState<number>(46);
  const [shutterFlash, setShutterFlash] = useState<boolean>(false);
  const [photos, setPhotos] = useState<CapturedPhoto[]>([]);
  const [albumOpen, setAlbumOpen] = useState<boolean>(false);
  const [shortcutsOpen, setShortcutsOpen] = useState<boolean>(false);

  // Screen-reader live region message
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>(
    'Acacia Valley Wildlife Sanctuary loaded. Use keys 1 through 8 or the sidebar to visit wildlife.'
  );

  // Respect prefers-reduced-motion
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Automatic Day-Night progression loop
  useEffect(() => {
    if (!isCyclePlaying) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      setTimeOfDay((prev) => (prev + dt * 0.35) % 24);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [isCyclePlaying]);

  useEffect(() => {
    sanctuaryAudio.updateTimeOfDay(timeOfDay);
  }, [timeOfDay]);

  useEffect(() => {
    return () => sanctuaryAudio.dispose();
  }, []);

  const selectedSpecies = useMemo(
    () => SPECIES_LIST.find((s) => s.id === selectedSpeciesId) ?? null,
    [selectedSpeciesId]
  );

  const guideSpecies = useMemo(
    () => SPECIES_LIST.find((s) => s.id === guideSpeciesId) ?? null,
    [guideSpeciesId]
  );

  const hoveredSpecies = useMemo(
    () => SPECIES_LIST.find((s) => s.id === hoveredSpeciesId) ?? null,
    [hoveredSpeciesId]
  );

  const handleVisitSpecies = useCallback((id: string, openGuide = false) => {
    const sp = SPECIES_LIST.find((s) => s.id === id);
    if (!sp) return;
    setSelectedSpeciesId(id);
    setVisitedIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
    if (openGuide) {
      setGuideSpeciesId(id);
    }
    setLiveAnnouncement(
      `Camera focused on ${sp.commonName} (${sp.scientificName}) in ${sp.biomeLabel}.`
    );
  }, []);

  const handleSelectOverview = useCallback(() => {
    setSelectedSpeciesId(null);
    setGuideSpeciesId(null);
    canvasRef.current?.focusOverview();
    setLiveAnnouncement('Returned to Acacia Valley Sanctuary panorama overview.');
  }, []);

  const handleOpenGuide = useCallback((id: string) => {
    const sp = SPECIES_LIST.find((s) => s.id === id);
    if (!sp) return;
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
    setSelectedSpeciesId(id);
    setVisitedIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
    setGuideSpeciesId(id);
    setLiveAnnouncement(`Opened educational guide for ${sp.commonName}.`);
  }, []);

  const handleNavigateGuideSpecies = useCallback(
    (direction: -1 | 1) => {
      const currentIdx = SPECIES_LIST.findIndex((s) => s.id === guideSpeciesId);
      const baseIdx = currentIdx >= 0 ? currentIdx : 0;
      const next = SPECIES_LIST[(baseIdx + direction + SPECIES_LIST.length) % SPECIES_LIST.length];
      handleOpenGuide(next.id);
    },
    [guideSpeciesId, handleOpenGuide]
  );

  const handleToggleAudio = useCallback(() => {
    setIsAudioEnabled((prev) => {
      const next = !prev;
      sanctuaryAudio.setEnabled(next);
      setLiveAnnouncement(next ? 'Ambient savanna soundscape enabled.' : 'Ambient soundscape muted.');
      return next;
    });
  }, []);

  const handlePlayCall = useCallback(async (species: SpeciesData): Promise<number> => {
    setLiveAnnouncement(`Playing ${species.commonName} vocalization: ${species.vocalProfile.label}.`);
    return sanctuaryAudio.playSpeciesCall(species.vocalProfile.kind);
  }, []);

  const handleEnterPhotoMode = useCallback(() => {
    setGuideSpeciesId(null);
    setPhotoMode(true);
    setCameraFov(38);
    setLiveAnnouncement(
      'Photo mode active. Adjust lens focal length or press Space to capture a PNG photograph.'
    );
  }, []);

  const handleExitPhotoMode = useCallback(() => {
    setPhotoMode(false);
    setCameraFov(46);
    setLiveAnnouncement('Exited photo mode.');
  }, []);

  const handleCapturePhoto = useCallback(() => {
    const dataUrl = canvasRef.current?.captureScreenshot();
    if (!dataUrl) return;
    sanctuaryAudio.playShutterClick();
    setShutterFlash(true);
    window.setTimeout(() => setShutterFlash(false), 160);

    const subject = selectedSpecies ?? SPECIES_LIST[0];
    const subjectName = selectedSpecies ? selectedSpecies.commonName : 'Acacia Valley Panorama';
    const focalLengthMm = Math.round(24 / Math.tan((cameraFov * Math.PI) / 360) / 1.45);
    const timeLabel = `${formatTimeOfDay(timeOfDay)} ${getDayPhaseLabel(timeOfDay)}`;

    const newPhoto: CapturedPhoto = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      dataUrl,
      speciesName: subjectName,
      scientificName: selectedSpecies ? subject.scientificName : 'Sanctuary Overview',
      timeLabel,
      focalLengthMm,
      capturedAt: new Date().toLocaleTimeString(),
    };

    setPhotos((prev) => [newPhoto, ...prev]);
    if (selectedSpecies) {
      setPhotographedIds((prev) => {
        const next = new Set(prev);
        next.add(selectedSpecies.id);
        return next;
      });
    }
    setLiveAnnouncement(`Captured photograph of ${subjectName}. Saved to Sanctuary Field Album.`);
  }, [cameraFov, selectedSpecies, timeOfDay]);

  const handleDeletePhoto = useCallback((id: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
    setLiveAnnouncement('Deleted photograph from Sanctuary Field Album.');
  }, []);

  // Global Keyboard Navigation (WCAG full keyboard operability)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') {
        if (e.key === 'Escape') target?.blur();
        return;
      }

      // Numeric 1..8 direct species jump
      if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key >= '1' && e.key <= '8') {
        const idx = parseInt(e.key, 10) - 1;
        const sp = SPECIES_LIST[idx];
        if (sp) {
          e.preventDefault();
          handleVisitSpecies(sp.id, false);
        }
        return;
      }

      if (e.key === '0' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleSelectOverview();
        return;
      }

      if (e.key === '?' || (e.key === '/' && e.shiftKey)) {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
        return;
      }

      if (e.key === 'Escape') {
        if (shortcutsOpen) {
          setShortcutsOpen(false);
        } else if (albumOpen) {
          setAlbumOpen(false);
        } else if (guideSpeciesId) {
          setGuideSpeciesId(null);
        } else if (photoMode) {
          handleExitPhotoMode();
        }
        return;
      }

      // Skip other hotkeys if a modal dialog is open
      if (guideSpeciesId || albumOpen || shortcutsOpen) return;

      const lower = e.key.toLowerCase();
      if (lower === 'p') {
        e.preventDefault();
        if (photoMode) handleExitPhotoMode();
        else handleEnterPhotoMode();
      } else if (e.key === ' ' && photoMode) {
        e.preventDefault();
        handleCapturePhoto();
      } else if (lower === 'i') {
        e.preventDefault();
        const targetId = selectedSpeciesId ?? SPECIES_LIST[0].id;
        handleOpenGuide(targetId);
      } else if (lower === 't') {
        e.preventDefault();
        setIsCyclePlaying((prev) => !prev);
      } else if (lower === 'h' && !photoMode) {
        e.preventDefault();
        setDockCollapsed((prev) => !prev);
      } else if (e.key === '[' && !photoMode) {
        e.preventDefault();
        setSidebarOpen((prev) => !prev);
      } else if (lower === 'w' || e.key === 'ArrowUp') {
        // Only pan viewport if focus isn't inside the sidebar list
        if (!target?.closest('#sanctuary-sidebar')) {
          e.preventDefault();
          canvasRef.current?.nudgeCamera(0, 2.2, 0);
        }
      } else if (lower === 's' || e.key === 'ArrowDown') {
        if (!target?.closest('#sanctuary-sidebar')) {
          e.preventDefault();
          canvasRef.current?.nudgeCamera(0, -2.2, 0);
        }
      } else if (lower === 'a' || e.key === 'ArrowLeft') {
        if (!target?.closest('#sanctuary-sidebar')) {
          e.preventDefault();
          canvasRef.current?.nudgeCamera(-2.2, 0, 0);
        }
      } else if (lower === 'd' || e.key === 'ArrowRight') {
        if (!target?.closest('#sanctuary-sidebar')) {
          e.preventDefault();
          canvasRef.current?.nudgeCamera(2.2, 0, 0);
        }
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        canvasRef.current?.nudgeCamera(0, 0, -3.0);
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        canvasRef.current?.nudgeCamera(0, 0, 3.0);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    albumOpen,
    guideSpeciesId,
    handleCapturePhoto,
    handleEnterPhotoMode,
    handleExitPhotoMode,
    handleOpenGuide,
    handleSelectOverview,
    handleVisitSpecies,
    photoMode,
    selectedSpeciesId,
    shortcutsOpen,
  ]);

  const activeBannerSpecies = selectedSpecies ?? hoveredSpecies;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0e1311] text-[#f4f7f5]">
      {/* WCAG Skip Links */}
      <a
        href="#sanctuary-sidebar"
        onClick={() => setSidebarOpen(true)}
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-emerald-400 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#061811]"
      >
        Skip to sanctuary species directory
      </a>
      <a
        href="#sanctuary-control-dock"
        onClick={() => setDockCollapsed(false)}
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-64 focus:z-50 focus:rounded-lg focus:bg-emerald-400 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#061811]"
      >
        Skip to day-night and photo controls
      </a>

      {/* Screen Reader Live Announcements */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {/* Full-Bleed 3D Sanctuary Viewport */}
      <main className="h-full w-full" aria-label="3D Wildlife Sanctuary Viewport">
        <SanctuaryCanvas
          ref={canvasRef}
          selectedSpeciesId={selectedSpeciesId}
          hoveredSpeciesId={hoveredSpeciesId}
          timeOfDay={timeOfDay}
          targetFov={cameraFov}
          reducedMotion={reducedMotion}
          onSelectSpecies={(id) => handleVisitSpecies(id, true)}
          onHoverSpecies={setHoveredSpeciesId}
        />
      </main>

      {/* Top-Center Compact Focused Species Callout (unobtrusive, opens Educational Pop-up) */}
      {!photoMode && !guideSpecies && activeBannerSpecies && (
        <div
          className={`pointer-events-none fixed top-4 inset-x-0 z-10 justify-center px-4 ${
            sidebarOpen ? 'hidden md:flex md:pl-[320px]' : 'flex'
          }`}
        >
          <div className="sanctuary-glass pointer-events-auto flex flex-wrap items-center gap-3 rounded-2xl px-4 py-2 text-sm shadow-xl">
            <div className="min-w-0">
              <span className="font-display font-semibold text-[#f4f7f5] [text-shadow:0_1px_4px_rgba(0,0,0,0.5)]">
                {activeBannerSpecies.commonName}
              </span>
              <span className="mx-2 text-[#8ea197]" aria-hidden="true">
                ·
              </span>
              <span className="text-xs text-[#c6d7ce]">{activeBannerSpecies.biomeLabel}</span>
            </div>

            {selectedSpecies && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenGuide(selectedSpecies.id)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-emerald-400 px-3 py-1.5 text-xs font-semibold text-[#061811] shadow-[0_0_14px_rgba(52,211,153,0.3)] transition-colors hover:bg-emerald-300 whitespace-nowrap"
                >
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Species Facts (I)</span>
                </button>
                <button
                  type="button"
                  onClick={handleSelectOverview}
                  className="sanctuary-glass-card inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#dbe5df] transition-colors hover:text-white whitespace-nowrap"
                >
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Overview</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Left Collapsible Navigation Sidebar */}
      {!photoMode && (
        <SanctuarySidebar
          isOpen={sidebarOpen}
          onToggleOpen={() => setSidebarOpen((o) => !o)}
          selectedSpeciesId={selectedSpeciesId}
          visitedIds={visitedIds}
          photographedIds={photographedIds}
          photoCount={photos.length}
          onSelectSpecies={(id) => handleVisitSpecies(id, false)}
          onOpenSpeciesGuide={handleOpenGuide}
          onSelectOverview={handleSelectOverview}
          onOpenAlbum={() => setAlbumOpen(true)}
        />
      )}

      {/* Bottom Collapsible Control Dock */}
      {!photoMode && (
        <BottomControlDock
          isCollapsed={dockCollapsed}
          onToggleCollapse={() => setDockCollapsed((c) => !c)}
          timeOfDay={timeOfDay}
          onChangeTimeOfDay={(h) => {
            setIsCyclePlaying(false);
            setTimeOfDay(h);
          }}
          isCyclePlaying={isCyclePlaying}
          onToggleCyclePlay={() => setIsCyclePlaying((p) => !p)}
          isAudioEnabled={isAudioEnabled}
          onToggleAudio={handleToggleAudio}
          onEnterPhotoMode={handleEnterPhotoMode}
          onOpenShortcutsHelp={() => setShortcutsOpen(true)}
          sidebarOpen={sidebarOpen}
          isFactsOpen={Boolean(guideSpecies)}
        />
      )}

      {/* Educational Species Pop-up Dialog */}
      <SpeciesPopup
        species={guideSpecies}
        onClose={() => setGuideSpeciesId(null)}
        onPlayCall={handlePlayCall}
        onEnterPhotoMode={handleEnterPhotoMode}
        onNavigateSpecies={handleNavigateGuideSpecies}
        isDockCollapsed={dockCollapsed}
      />

      {/* Wildlife Photo Mode Viewfinder */}
      <PhotoModeOverlay
        active={photoMode}
        focalFov={cameraFov}
        onChangeFov={setCameraFov}
        timeOfDay={timeOfDay}
        subjectName={selectedSpecies ? selectedSpecies.commonName : 'Acacia Valley Panorama'}
        shutterFlash={shutterFlash}
        photoCount={photos.length}
        onCapture={handleCapturePhoto}
        onExit={handleExitPhotoMode}
        onOpenAlbum={() => setAlbumOpen(true)}
      />

      {/* Field Album Modal */}
      <PhotoAlbumModal
        isOpen={albumOpen}
        photos={photos}
        onClose={() => setAlbumOpen(false)}
        onDeletePhoto={handleDeletePhoto}
      />

      {/* Keyboard & Accessibility Help Modal */}
      <ShortcutsDialog isOpen={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </div>
  );
}
