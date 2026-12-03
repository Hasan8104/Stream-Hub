import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Download,
  Loader2,
  MessageSquare,
  Pause,
  Play,
  Share2,
  ThumbsDown,
  ThumbsUp,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Video } from '../types/video';
import { formatViews } from '../utils/formatters';
import { ChannelAvatar } from './ChannelAvatar';
import { CommentsSection } from './CommentsSection';

interface ShortsFeedProps {
  initialShortId?: string;
}

const ShortItem: React.FC<{
  short: Video;
  isActive: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onOpenComments: () => void;
}> = ({ short, isActive, muted, onToggleMute, onOpenComments }) => {
  const {
    user,
    subscriptions,
    toggleLikeVideo,
    toggleDislikeVideo,
    toggleSubscribe,
    downloadVideo,
    downloadingProgress,
    recordWatch,
    navigateTo,
    showToast,
  } = useApp();

  const videoRef = useRef<HTMLVideoElement>(null);
  const countedRef = useRef(false);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);

  const isOwner = Boolean(user && user.uid === short.authorId);
  const isLiked = Boolean(user && short.likes.includes(user.uid));
  const isDisliked = Boolean(user && short.dislikes.includes(user.uid));
  const isSubscribed = subscriptions.some((s) => s.channelId === short.authorId);
  const downloadPercent = downloadingProgress[short.id];
  const isDownloading = downloadPercent !== undefined;

  useEffect(() => {
    if (isActive) {
      setPaused(false);
      if (!countedRef.current) {
        countedRef.current = true;
        void recordWatch(short.id, 0, true);
      }
    } else {
      setProgress(0);
      countedRef.current = false;
    }
  }, [isActive, recordWatch, short.id]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = muted;
    if (isActive && !paused) {
      el.play().catch(() => {
        el.muted = true;
        el.play().catch(() => {});
      });
    } else {
      el.pause();
    }
    return () => {
      el.pause();
    };
  }, [isActive, muted, paused, short.videoUrl]);

  const handleShare = () => {
    const url = `${window.location.origin}/shorts/${short.id}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    showToast('Short link copied to clipboard');
  };

  return (
    <div className="snap-start shrink-0 h-[calc(100vh-3.5rem)] w-full flex items-center justify-center py-3 sm:py-5 px-3">
      <div className="flex items-end justify-center gap-4 h-full max-h-[820px] w-full">
        {/* Vertical 9:16 Video Frame */}
        <div
          onClick={() => setPaused((p) => !p)}
          className="relative h-full aspect-[9/16] max-w-[calc(100vw-24px)] sm:max-w-[440px] rounded-2xl overflow-hidden bg-black shadow-2xl cursor-pointer select-none"
        >
          <video
            ref={videoRef}
            src={short.videoUrl}
            poster={short.thumbnailUrl || undefined}
            loop
            playsInline
            onTimeUpdate={(e) => {
              const v = e.currentTarget;
              if (v.duration > 0) setProgress((v.currentTime / v.duration) * 100);
            }}
            className="w-full h-full object-cover"
          />

          {/* Top Controls */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute top-3 inset-x-3 z-20 flex items-center justify-between gap-2"
          >
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Play Short' : 'Pause Short'}
              className="w-9 h-9 rounded-full bg-black/55 backdrop-blur-xs text-white flex items-center justify-center hover:bg-black/75 transition-colors"
            >
              {paused ? (
                <Play className="w-4 h-4 fill-white ml-0.5" />
              ) : (
                <Pause className="w-4 h-4 fill-white" />
              )}
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute Short' : 'Mute Short'}
              className="w-9 h-9 rounded-full bg-black/55 backdrop-blur-xs text-white flex items-center justify-center hover:bg-black/75 transition-colors"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>

          {paused && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
              <div className="w-14 h-14 rounded-full bg-black/65 text-white flex items-center justify-center">
                <Play className="w-7 h-7 fill-white ml-0.5" />
              </div>
            </div>
          )}

          {/* Bottom Metadata Overlay */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/90 via-black/55 to-transparent pt-20 pb-4 px-4 text-white"
          >
            <div className="flex items-center gap-2.5 mb-2">
              <button
                type="button"
                onClick={() => navigateTo({ name: 'channel', channelId: short.authorId })}
                className="flex items-center gap-2 min-w-0"
              >
                <ChannelAvatar
                  src={short.authorAvatar}
                  name={short.authorName}
                  sizeClass="w-9 h-9"
                />
                <span className="text-sm font-semibold truncate">{short.authorName}</span>
              </button>
              {!isOwner && (
                <button
                  type="button"
                  onClick={() =>
                    void toggleSubscribe(short.authorId, short.authorName, short.authorAvatar)
                  }
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors shrink-0 ${
                    isSubscribed
                      ? 'bg-white/20 text-white hover:bg-white/30'
                      : 'bg-white text-black hover:bg-neutral-200'
                  }`}
                >
                  {isSubscribed ? 'Subscribed' : 'Subscribe'}
                </button>
              )}
            </div>
            <p className="text-sm font-medium leading-snug line-clamp-2">{short.title}</p>
            <p className="text-xs text-white/75 mt-1 tabular-nums">
              {formatViews(short.views)} views
            </p>

            {/* Mobile Inline Action Bar */}
            <div className="flex sm:hidden items-center justify-between mt-3 pt-2 border-t border-white/15">
              <button
                type="button"
                onClick={() => void toggleLikeVideo(short.id)}
                className={`flex items-center gap-1.5 text-xs ${isLiked ? 'text-[#FF0000]' : 'text-white'}`}
              >
                <ThumbsUp className="w-4 h-4" />
                {formatViews(short.likes.length)}
              </button>
              <button
                type="button"
                onClick={() => void toggleDislikeVideo(short.id)}
                className={`flex items-center gap-1.5 text-xs ${isDisliked ? 'text-[#FF0000]' : 'text-white'}`}
              >
                <ThumbsDown className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenComments}
                className="flex items-center gap-1.5 text-xs text-white"
              >
                <MessageSquare className="w-4 h-4" />
                Comments
              </button>
              <button
                type="button"
                disabled={isDownloading}
                onClick={() => void downloadVideo(short.id)}
                className="flex items-center gap-1.5 text-xs text-white disabled:opacity-60"
              >
                {isDownloading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                {isDownloading ? `${downloadPercent}%` : 'Download'}
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="flex items-center gap-1.5 text-xs text-white"
              >
                <Share2 className="w-4 h-4" />
                Share
              </button>
            </div>
          </div>

          {/* Bottom Progress Bar */}
          <div className="absolute inset-x-0 bottom-0 z-20 h-1 bg-white/25">
            <div className="h-full bg-[#FF0000]" style={{ width: `${progress}%` }} />
          </div>
        </div>

        {/* Desktop Right Action Rail */}
        <div className="hidden sm:flex flex-col items-center gap-4 pb-2 shrink-0">
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={() => void toggleLikeVideo(short.id)}
              aria-label="Like Short"
              className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
                isLiked
                  ? 'bg-[#FF0000] text-white'
                  : 'bg-neutral-200 dark:bg-[#272727] text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-neutral-300 dark:hover:bg-[#3A3A3A]'
              }`}
            >
              <ThumbsUp className="w-5 h-5" />
            </button>
            <span className="text-xs font-medium text-[#0F0F0F] dark:text-[#F1F1F1] tabular-nums">
              {formatViews(short.likes.length)}
            </span>
          </div>

          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={() => void toggleDislikeVideo(short.id)}
              aria-label="Dislike Short"
              className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
                isDisliked
                  ? 'bg-[#FF0000] text-white'
                  : 'bg-neutral-200 dark:bg-[#272727] text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-neutral-300 dark:hover:bg-[#3A3A3A]'
              }`}
            >
              <ThumbsDown className="w-5 h-5" />
            </button>
            <span className="text-xs font-medium text-[#0F0F0F] dark:text-[#F1F1F1]">Dislike</span>
          </div>

          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={onOpenComments}
              aria-label="Open comments"
              className="w-12 h-12 rounded-full bg-neutral-200 dark:bg-[#272727] text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-neutral-300 dark:hover:bg-[#3A3A3A] flex items-center justify-center transition-colors"
            >
              <MessageSquare className="w-5 h-5" />
            </button>
            <span className="text-xs font-medium text-[#0F0F0F] dark:text-[#F1F1F1]">Comments</span>
          </div>

          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              disabled={isDownloading}
              onClick={() => void downloadVideo(short.id)}
              aria-label="Download Short"
              className="w-12 h-12 rounded-full bg-neutral-200 dark:bg-[#272727] text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-neutral-300 dark:hover:bg-[#3A3A3A] flex items-center justify-center transition-colors disabled:opacity-60"
            >
              {isDownloading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Download className="w-5 h-5" />
              )}
            </button>
            <span className="text-xs font-medium text-[#0F0F0F] dark:text-[#F1F1F1] tabular-nums">
              {isDownloading ? `${downloadPercent}%` : 'Download'}
            </span>
          </div>

          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share Short"
              className="w-12 h-12 rounded-full bg-neutral-200 dark:bg-[#272727] text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-neutral-300 dark:hover:bg-[#3A3A3A] flex items-center justify-center transition-colors"
            >
              <Share2 className="w-5 h-5" />
            </button>
            <span className="text-xs font-medium text-[#0F0F0F] dark:text-[#F1F1F1]">Share</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const ShortsFeed: React.FC<ShortsFeedProps> = ({ initialShortId }) => {
  const { user, visiblePublicVideos, videosLoading, navigateTo, openAuthModal } = useApp();
  const containerRef = useRef<HTMLDivElement>(null);

  const shorts = useMemo(
    () => visiblePublicVideos.filter((v) => v.type === 'short'),
    [visiblePublicVideos]
  );

  const initialIndex = useMemo(() => {
    if (!initialShortId) return 0;
    const idx = shorts.findIndex((s) => s.id === initialShortId);
    return idx >= 0 ? idx : 0;
  }, [initialShortId, shorts]);

  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [muted, setMuted] = useState(false);
  const [commentsOpenFor, setCommentsOpenFor] = useState<string | null>(null);

  useEffect(() => {
    setActiveIndex(initialIndex);
    const container = containerRef.current;
    if (!container) return;
    container.scrollTo({ top: initialIndex * container.clientHeight, behavior: 'auto' });
  }, [initialIndex]);

  const scrollToIndex = useCallback(
    (idx: number) => {
      const container = containerRef.current;
      if (!container) return;
      const clamped = Math.max(0, Math.min(shorts.length - 1, idx));
      container.scrollTo({ top: clamped * container.clientHeight, behavior: 'smooth' });
      setActiveIndex(clamped);
    },
    [shorts.length]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        scrollToIndex(activeIndex + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        scrollToIndex(activeIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, scrollToIndex]);

  const handleScroll = () => {
    const container = containerRef.current;
    if (!container || container.clientHeight === 0) return;
    const idx = Math.round(container.scrollTop / container.clientHeight);
    if (idx !== activeIndex && idx >= 0 && idx < shorts.length) {
      setActiveIndex(idx);
    }
  };

  if (videosLoading) {
    return (
      <div className="flex-1 flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-neutral-400" />
      </div>
    );
  }

  if (shorts.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-20 px-4 text-center max-w-md mx-auto">
        <div className="w-20 h-20 rounded-full bg-neutral-100 dark:bg-[#212121] border border-neutral-200 dark:border-white/10 flex items-center justify-center mb-5 text-[#FF0000]">
          <Clapperboard className="w-9 h-9" />
        </div>
        <h1 className="text-xl font-bold text-[#0F0F0F] dark:text-[#F1F1F1]">No Shorts yet</h1>
        <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-2 mb-6">
          No vertical Shorts have been published yet. Upload a vertical 9:16 video in Creator Studio to start the Shorts feed.
        </p>
        {user ? (
          <button
            type="button"
            onClick={() => navigateTo({ name: 'studio', tab: 'upload' })}
            className="h-10 px-6 rounded-full bg-[#FF0000] hover:bg-[#CC0000] text-white text-sm font-semibold flex items-center gap-2 transition-colors"
          >
            <Upload className="w-4 h-4" />
            Upload your first Short
          </button>
        ) : (
          <button
            type="button"
            onClick={() => openAuthModal('Sign in to upload your first Short')}
            className="h-10 px-6 rounded-full border border-neutral-300 dark:border-white/20 hover:bg-[#3EA6FF]/10 text-[#065FD4] dark:text-[#3EA6FF] text-sm font-semibold"
          >
            Sign in to upload
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="relative flex-1 h-[calc(100vh-3.5rem)] overflow-hidden flex">
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="flex-1 h-full overflow-y-scroll snap-y snap-mandatory no-scrollbar"
      >
        {shorts.map((short, idx) => (
          <ShortItem
            key={short.id}
            short={short}
            isActive={idx === activeIndex}
            muted={muted}
            onToggleMute={() => setMuted((m) => !m)}
            onOpenComments={() => setCommentsOpenFor(short.id)}
          />
        ))}
      </div>

      <div className="hidden md:flex flex-col gap-3 absolute right-6 top-1/2 -translate-y-1/2 z-20">
        <button
          type="button"
          onClick={() => scrollToIndex(activeIndex - 1)}
          disabled={activeIndex === 0}
          aria-label="Previous Short"
          className="w-11 h-11 rounded-full bg-neutral-200 dark:bg-[#272727] hover:bg-neutral-300 dark:hover:bg-[#3A3A3A] text-[#0F0F0F] dark:text-[#F1F1F1] disabled:opacity-30 flex items-center justify-center shadow-lg transition-colors"
        >
          <ChevronUp className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => scrollToIndex(activeIndex + 1)}
          disabled={activeIndex >= shorts.length - 1}
          aria-label="Next Short"
          className="w-11 h-11 rounded-full bg-neutral-200 dark:bg-[#272727] hover:bg-neutral-300 dark:hover:bg-[#3A3A3A] text-[#0F0F0F] dark:text-[#F1F1F1] disabled:opacity-30 flex items-center justify-center shadow-lg transition-colors"
        >
          <ChevronDown className="w-5 h-5" />
        </button>
      </div>

      {commentsOpenFor && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex justify-end"
          onClick={() => setCommentsOpenFor(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md h-full bg-white dark:bg-[#181818] border-l border-neutral-200 dark:border-[#303030] p-5 overflow-y-auto shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-white/10">
              <h2 className="text-base font-bold text-[#0F0F0F] dark:text-[#F1F1F1]">Comments</h2>
              <button
                type="button"
                onClick={() => setCommentsOpenFor(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-neutral-100 dark:hover:bg-[#272727]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <CommentsSection videoId={commentsOpenFor} />
          </div>
        </div>
      )}
    </div>
  );
};
