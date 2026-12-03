import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Maximize,
  Minimize,
  Pause,
  Play,
  RectangleHorizontal,
  RotateCcw,
  RotateCw,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Video } from '../types/video';
import { formatDuration } from '../utils/formatters';

interface CustomVideoPlayerProps {
  video: Video;
  theaterMode: boolean;
  onToggleTheater: () => void;
  onProgressUpdate?: (seconds: number) => void;
  onEnded?: () => void;
}

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const QUALITY_OPTIONS = ['2160p 4K', '1080p HD', '720p', '480p', '360p'];

export const CustomVideoPlayer: React.FC<CustomVideoPlayerProps> = ({
  video,
  theaterMode,
  onToggleTheater,
  onProgressUpdate,
  onEnded,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoElRef = useRef<HTMLVideoElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const hideControlsTimer = useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(video.duration || 0);
  const [bufferedPercent, setBufferedPercent] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [quality, setQuality] = useState('1080p HD');
  const [settingsOpen, setSettingsOpen] = useState<'main' | 'speed' | 'quality' | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [hoverTime, setHoverTime] = useState<{ x: number; time: number } | null>(null);
  const [osdBadge, setOsdBadge] = useState<string | null>(null);
  const [videoError, setVideoError] = useState(false);
  const [autoplayMuted, setAutoplayMuted] = useState(false);
  const osdTimerRef = useRef<number | null>(null);

  const triggerOsd = useCallback((label: string) => {
    setOsdBadge(label);
    if (osdTimerRef.current) window.clearTimeout(osdTimerRef.current);
    osdTimerRef.current = window.setTimeout(() => setOsdBadge(null), 650);
  }, []);

  useEffect(() => {
    setCurrentTime(0);
    setDuration(video.duration || 0);
    setBufferedPercent(0);
    setIsPlaying(true);
    setSettingsOpen(null);
    setVideoError(false);
    setAutoplayMuted(false);
  }, [video.id, video.duration]);

  useEffect(() => {
    const el = videoElRef.current;
    if (!el) return;
    el.playbackRate = playbackRate;
    el.volume = volume;
    el.muted = isMuted;
  }, [playbackRate, volume, isMuted]);

  useEffect(() => {
    const el = videoElRef.current;
    if (!el) return;
    if (isPlaying) {
      el.play().catch(() => {
        el.muted = true;
        setIsMuted(true);
        setAutoplayMuted(true);
        el.play().catch(() => setIsPlaying(false));
      });
    } else {
      el.pause();
    }
  }, [isPlaying, video.id]);

  useEffect(() => {
    if (!onProgressUpdate) return;
    const id = window.setInterval(() => {
      const el = videoElRef.current;
      if (el && el.currentTime > 2 && !el.paused) {
        onProgressUpdate(Math.floor(el.currentTime));
      }
    }, 5000);
    return () => window.clearInterval(id);
  }, [onProgressUpdate]);

  useEffect(() => {
    return () => {
      videoElRef.current?.pause();
    };
  }, []);

  const togglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      const next = !prev;
      triggerOsd(next ? 'Play' : 'Pause');
      return next;
    });
  }, [triggerOsd]);

  const seekTo = useCallback(
    (targetSeconds: number) => {
      const maxDur = duration || videoElRef.current?.duration || 0;
      const clamped = Math.max(0, Math.min(maxDur, targetSeconds));
      setCurrentTime(clamped);
      if (videoElRef.current) {
        videoElRef.current.currentTime = clamped;
      }
    },
    [duration]
  );

  const skipBy = useCallback(
    (delta: number) => {
      seekTo(currentTime + delta);
      triggerOsd(delta > 0 ? `+${delta}s` : `${delta}s`);
    },
    [currentTime, seekTo, triggerOsd]
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      setAutoplayMuted(false);
      triggerOsd(next ? 'Muted' : `Volume ${Math.round(volume * 100)}%`);
      return next;
    });
  }, [triggerOsd, volume]);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      if (key === ' ' || key === 'k') {
        e.preventDefault();
        togglePlay();
      } else if (key === 'f') {
        e.preventDefault();
        toggleFullscreen();
      } else if (key === 'm') {
        e.preventDefault();
        toggleMute();
      } else if (key === 'j') {
        e.preventDefault();
        skipBy(-10);
      } else if (key === 'l') {
        e.preventDefault();
        skipBy(10);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        skipBy(-5);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        skipBy(5);
      } else if (key === 't') {
        e.preventDefault();
        onToggleTheater();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onToggleTheater, skipBy, toggleFullscreen, toggleMute, togglePlay]);

  const wakeControls = () => {
    setControlsVisible(true);
    if (hideControlsTimer.current) window.clearTimeout(hideControlsTimer.current);
    hideControlsTimer.current = window.setTimeout(() => {
      if (isPlaying && !settingsOpen) {
        setControlsVisible(false);
      }
    }, 2600);
  };

  const handleScrub = (clientX: number) => {
    const bar = progressBarRef.current;
    if (!bar) return;
    const rect = bar.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    seekTo(ratio * duration);
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div
      ref={containerRef}
      onMouseMove={wakeControls}
      onMouseLeave={() => isPlaying && !settingsOpen && setControlsVisible(false)}
      className={`relative w-full bg-black overflow-hidden select-none group ${
        isFullscreen
          ? 'h-screen w-screen rounded-none'
          : theaterMode
          ? 'aspect-[21/9] max-h-[75vh] rounded-none sm:rounded-xl'
          : 'aspect-video rounded-xl'
      }`}
    >
      {videoError ? (
        <div className="w-full h-full flex flex-col items-center justify-center text-white/80 text-sm p-6 text-center">
          <p className="font-semibold">Unable to load video stream</p>
          <p className="text-xs text-white/50 mt-1">Check that the video URL is accessible.</p>
        </div>
      ) : (
        <video
          ref={videoElRef}
          src={video.videoUrl}
          poster={video.thumbnailUrl || undefined}
          playsInline
          onClick={togglePlay}
          onDoubleClick={toggleFullscreen}
          onLoadedMetadata={(e) => {
            const vid = e.currentTarget;
            if (vid.duration && Number.isFinite(vid.duration)) {
              setDuration(vid.duration);
            }
          }}
          onTimeUpdate={(e) => {
            const vid = e.currentTarget;
            setCurrentTime(vid.currentTime);
            if (vid.buffered.length > 0 && vid.duration > 0) {
              const end = vid.buffered.end(vid.buffered.length - 1);
              setBufferedPercent((end / vid.duration) * 100);
            }
          }}
          onEnded={() => {
            setIsPlaying(false);
            onEnded?.();
          }}
          onError={() => setVideoError(true)}
          className="w-full h-full object-contain bg-black cursor-pointer"
        />
      )}

      {!isPlaying && !videoError && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label="Play video"
          className="absolute inset-0 m-auto w-16 h-16 rounded-full bg-black/70 hover:bg-[#FF0000] text-white flex items-center justify-center transition-colors shadow-xl"
        >
          <Play className="w-7 h-7 fill-white ml-0.5" />
        </button>
      )}

      {osdBadge && (
        <div className="pointer-events-none absolute top-5 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-lg bg-black/75 text-white text-xs font-semibold tracking-wide backdrop-blur-xs">
          {osdBadge}
        </div>
      )}

      {autoplayMuted && isMuted && isPlaying && (
        <button
          type="button"
          onClick={() => {
            setIsMuted(false);
            setAutoplayMuted(false);
          }}
          className="absolute top-4 left-4 z-20 px-3 py-1.5 rounded-full bg-black/75 hover:bg-[#FF0000] text-white text-xs font-semibold flex items-center gap-1.5 backdrop-blur-xs transition-colors shadow-lg"
        >
          <Volume2 className="w-3.5 h-3.5" />
          Click to unmute
        </button>
      )}

      {/* Bottom Controls Gradient + Bar */}
      <div
        className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent pt-12 pb-2.5 px-3 sm:px-4 transition-opacity duration-200 ${
          controlsVisible || !isPlaying || settingsOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div
          ref={progressBarRef}
          onClick={(e) => handleScrub(e.clientX)}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            setHoverTime({ x: e.clientX - rect.left, time: ratio * duration });
          }}
          onMouseLeave={() => setHoverTime(null)}
          role="slider"
          aria-label="Seek video"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(currentTime)}
          tabIndex={0}
          className="relative h-4 flex items-center cursor-pointer group/scrub mb-1"
        >
          {hoverTime && (
            <div
              style={{ left: `${hoverTime.x}px` }}
              className="absolute -top-7 -translate-x-1/2 px-2 py-0.5 rounded bg-black/90 text-white text-[11px] font-medium tabular-nums pointer-events-none"
            >
              {formatDuration(hoverTime.time)}
            </div>
          )}
          <div className="w-full h-1 group-hover/scrub:h-1.5 bg-white/25 rounded-full overflow-hidden transition-all relative">
            <div
              className="absolute inset-y-0 left-0 bg-white/40"
              style={{ width: `${Math.min(100, bufferedPercent)}%` }}
            />
            <div
              className="absolute inset-y-0 left-0 bg-[#FF0000]"
              style={{ width: `${Math.min(100, progressPercent)}%` }}
            />
          </div>
          <div
            style={{ left: `${Math.min(100, progressPercent)}%` }}
            className="absolute w-3.5 h-3.5 -ml-1.5 rounded-full bg-[#FF0000] scale-0 group-hover/scrub:scale-100 transition-transform shadow"
          />
        </div>

        <div className="flex items-center justify-between gap-2 text-white">
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              title="Play/Pause (Space)"
              className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors"
            >
              {isPlaying ? <Pause className="w-5 h-5 fill-white" /> : <Play className="w-5 h-5 fill-white" />}
            </button>

            <button
              type="button"
              onClick={() => skipBy(-10)}
              aria-label="Rewind 10 seconds"
              title="Rewind 10s (J)"
              className="hidden sm:flex w-8 h-8 rounded-full items-center justify-center hover:bg-white/15 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => skipBy(10)}
              aria-label="Forward 10 seconds"
              title="Forward 10s (L)"
              className="hidden sm:flex w-8 h-8 rounded-full items-center justify-center hover:bg-white/15 transition-colors"
            >
              <RotateCw className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5 group/vol">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute' : 'Mute'}
                title="Mute (M)"
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-5 h-5" />
                ) : (
                  <Volume2 className="w-5 h-5" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setVolume(val);
                  if (val > 0 && isMuted) setIsMuted(false);
                }}
                aria-label="Volume"
                className="yt-range w-14 sm:w-20 h-1 bg-white/30 rounded-full accent-white"
              />
            </div>

            <span className="text-xs font-medium tabular-nums ml-1 whitespace-nowrap text-white/90">
              {formatDuration(currentTime)} <span className="text-white/50">/</span>{' '}
              {formatDuration(duration)}
            </span>
          </div>

          <div className="flex items-center gap-1 relative">
            <div className="relative">
              <button
                type="button"
                onClick={() => setSettingsOpen((prev) => (prev ? null : 'main'))}
                aria-label="Player settings"
                title="Playback speed & quality"
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors"
              >
                <Settings className="w-4 h-4" />
              </button>

              {settingsOpen && (
                <div className="absolute right-0 bottom-11 w-56 bg-[#1F1F1F]/95 backdrop-blur-md border border-white/10 rounded-xl shadow-2xl py-1.5 text-xs text-white z-30">
                  {settingsOpen === 'main' && (
                    <>
                      <button
                        type="button"
                        onClick={() => setSettingsOpen('speed')}
                        className="w-full px-3.5 py-2.5 flex items-center justify-between hover:bg-white/10"
                      >
                        <span>Playback speed</span>
                        <span className="text-neutral-300 font-medium">
                          {playbackRate === 1 ? 'Normal' : `${playbackRate}x`}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSettingsOpen('quality')}
                        className="w-full px-3.5 py-2.5 flex items-center justify-between hover:bg-white/10"
                      >
                        <span>Quality</span>
                        <span className="text-neutral-300 font-medium">{quality}</span>
                      </button>
                    </>
                  )}

                  {settingsOpen === 'speed' && (
                    <>
                      <button
                        type="button"
                        onClick={() => setSettingsOpen('main')}
                        className="w-full px-3.5 py-2 text-left font-semibold border-b border-white/10 hover:bg-white/10"
                      >
                        ← Playback speed
                      </button>
                      {SPEED_OPTIONS.map((rate) => (
                        <button
                          key={rate}
                          type="button"
                          onClick={() => {
                            setPlaybackRate(rate);
                            setSettingsOpen(null);
                          }}
                          className={`w-full px-3.5 py-2 text-left flex items-center justify-between hover:bg-white/10 ${
                            playbackRate === rate ? 'text-[#FF0000] font-semibold' : ''
                          }`}
                        >
                          <span>{rate === 1 ? 'Normal' : `${rate}x`}</span>
                          {playbackRate === rate && <span>✓</span>}
                        </button>
                      ))}
                    </>
                  )}

                  {settingsOpen === 'quality' && (
                    <>
                      <button
                        type="button"
                        onClick={() => setSettingsOpen('main')}
                        className="w-full px-3.5 py-2 text-left font-semibold border-b border-white/10 hover:bg-white/10"
                      >
                        ← Quality
                      </button>
                      {QUALITY_OPTIONS.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => {
                            setQuality(q);
                            setSettingsOpen(null);
                          }}
                          className={`w-full px-3.5 py-2 text-left flex items-center justify-between hover:bg-white/10 ${
                            quality === q ? 'text-[#FF0000] font-semibold' : ''
                          }`}
                        >
                          <span>{q}</span>
                          {quality === q && <span>✓</span>}
                        </button>
                      ))}
                    </>
                  )}
                </div>
              )}
            </div>

            {!isFullscreen && (
              <button
                type="button"
                onClick={onToggleTheater}
                aria-label="Theater mode"
                title="Theater mode (T)"
                className={`hidden md:flex w-9 h-9 rounded-full items-center justify-center hover:bg-white/15 transition-colors ${
                  theaterMode ? 'text-[#FF0000]' : 'text-white'
                }`}
              >
                <RectangleHorizontal className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              title="Fullscreen (F)"
              className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors"
            >
              {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
