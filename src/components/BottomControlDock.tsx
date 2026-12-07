import {
  Camera,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Moon,
  Pause,
  Play,
  Sun,
  Sunrise,
  Sunset,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatTimeOfDay, getDayPhaseLabel } from '../data/species';

interface BottomControlDockProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  timeOfDay: number;
  onChangeTimeOfDay: (hours: number) => void;
  isCyclePlaying: boolean;
  onToggleCyclePlay: () => void;
  isAudioEnabled: boolean;
  onToggleAudio: () => void;
  onEnterPhotoMode: () => void;
  onOpenShortcutsHelp: () => void;
  sidebarOpen: boolean;
  isFactsOpen?: boolean;
}

const TIME_PRESETS = [
  { label: 'Dawn', hours: 6.1, icon: Sunrise },
  { label: 'Noon', hours: 12.5, icon: Sun },
  { label: 'Golden', hours: 17.6, icon: Sunset },
  { label: 'Night', hours: 22.5, icon: Moon },
];

export function BottomControlDock({
  isCollapsed,
  onToggleCollapse,
  timeOfDay,
  onChangeTimeOfDay,
  isCyclePlaying,
  onToggleCyclePlay,
  isAudioEnabled,
  onToggleAudio,
  onEnterPhotoMode,
  onOpenShortcutsHelp,
  sidebarOpen,
  isFactsOpen = false,
}: BottomControlDockProps) {
  const phaseLabel = getDayPhaseLabel(timeOfDay);
  const formattedTime = formatTimeOfDay(timeOfDay);

  // On md+ shift to clear the sidebar (left 320px) and facts card (right 430px on xl+)
  // On <md hide dock while sidebar or facts card drawer is open
  let layoutShiftClass = 'flex px-3';
  if (sidebarOpen && isFactsOpen) {
    layoutShiftClass = 'hidden md:flex md:pl-[320px] xl:pr-[430px]';
  } else if (sidebarOpen) {
    layoutShiftClass = 'hidden md:flex md:pl-[320px] md:pr-3';
  } else if (isFactsOpen) {
    layoutShiftClass = 'hidden md:flex xl:pr-[430px]';
  }

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-3 z-20 flex-col items-center transition-transform duration-200 ${layoutShiftClass}`}
    >
      {/* Collapse / Expand Drawer Handle */}
      <button
        type="button"
        onClick={onToggleCollapse}
        aria-expanded={!isCollapsed}
        aria-controls="sanctuary-control-dock"
        className="pointer-events-auto mb-1.5 inline-flex min-h-[34px] items-center gap-1.5 rounded-t-lg border border-white/15 bg-[#101613]/75 px-3 py-1 text-xs font-medium text-[#dbe5df] shadow-md transition-colors hover:bg-[#1a2420]/90 hover:text-white"
      >
        {isCollapsed ? (
          <>
            <ChevronUp className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            <span>Show Controls (H)</span>
          </>
        ) : (
          <>
            <ChevronDown className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            <span>Hide Controls (H)</span>
          </>
        )}
      </button>

      {!isCollapsed && (
        <section
          id="sanctuary-control-dock"
          aria-label="Day-night cycle, soundscape, and photo mode controls"
          className="pointer-events-auto flex w-full max-w-[820px] flex-wrap items-center justify-between gap-2.5 rounded-xl border border-white/14 bg-[#101613]/75 px-3.5 py-2.5 text-[#f4f7f5] shadow-2xl"
        >
          {/* Day-Night Cycle Time Scrubber */}
          <div className="flex min-w-[210px] flex-1 items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleCyclePlay}
              aria-pressed={isCyclePlaying}
              aria-label={isCyclePlaying ? 'Pause day-night cycle' : 'Play day-night cycle'}
              title={isCyclePlaying ? 'Pause time progression (T)' : 'Play time progression (T)'}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-[#18221d]/75 text-emerald-400 transition-colors hover:bg-[#223029]/90"
            >
              {isCyclePlaying ? (
                <Pause className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Play className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <div className="flex flex-1 flex-col gap-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label htmlFor="time-of-day-slider" className="font-medium text-[#d8e3dd]">
                  Sanctuary Time
                </label>
                <span className="font-mono-tabular text-[#f4f7f5]">
                  {formattedTime}{' '}
                  <span className="font-sans text-[#9eb2a7]">· {phaseLabel}</span>
                </span>
              </div>
              <input
                id="time-of-day-slider"
                type="range"
                min={0}
                max={23.95}
                step={0.05}
                value={timeOfDay}
                aria-valuetext={`${formattedTime}, ${phaseLabel}`}
                onChange={(e) => onChangeTimeOfDay(parseFloat(e.target.value))}
                className="sanctuary-slider w-full"
              />
            </div>
          </div>

          {/* Time Presets */}
          <div
            role="group"
            aria-label="Time of day presets"
            className="hidden sm:flex items-center gap-1 rounded-lg border border-white/10 bg-[#0b100e]/65 p-1"
          >
            {TIME_PRESETS.map((preset) => {
              const Icon = preset.icon;
              const isNear = Math.abs(timeOfDay - preset.hours) < 1.1;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onChangeTimeOfDay(preset.hours)}
                  className={`inline-flex min-h-[34px] items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    isNear
                      ? 'border border-emerald-400/30 bg-[#212e28]/90 text-[#f4f7f5]'
                      : 'text-[#a8b9b0] hover:text-[#f4f7f5]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>

          {/* Action Buttons: Audio, Shortcuts, Photo Mode */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleAudio}
              aria-pressed={isAudioEnabled}
              aria-label={isAudioEnabled ? 'Mute ambient soundscape' : 'Enable ambient soundscape'}
              title="Toggle procedural savanna soundscape"
              className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border transition-colors ${
                isAudioEnabled
                  ? 'border-emerald-400/50 bg-[#1b2b23]/80 text-emerald-300'
                  : 'border-white/15 bg-[#17201c]/75 text-[#c8d6ce] hover:bg-[#212d27]/90'
              }`}
            >
              {isAudioEnabled ? (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenShortcutsHelp}
              aria-label="Keyboard controls and accessibility guide"
              title="Keyboard & accessibility guide (?)"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#17201c]/75 text-[#c8d6ce] transition-colors hover:bg-[#212d27]/90 hover:text-white"
            >
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onEnterPhotoMode}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2 text-xs font-semibold text-[#061811] transition-colors hover:bg-emerald-300 whitespace-nowrap"
            >
              <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Photo Mode</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
