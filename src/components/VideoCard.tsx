import React, { useState } from 'react';
import { Clock, ListPlus, MoreVertical, Share2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Video } from '../types/video';
import { formatDuration, formatRelativeTime, formatViews } from '../utils/formatters';
import { ChannelAvatar } from './ChannelAvatar';

interface VideoCardProps {
  video: Video;
  layout?: 'grid' | 'compact';
}

export const VideoCard: React.FC<VideoCardProps> = ({ video, layout = 'grid' }) => {
  const {
    navigateTo,
    playlists,
    toggleVideoInPlaylist,
    showToast,
    user,
    openAuthModal,
  } = useApp();

  const [menuOpen, setMenuOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [imgError, setImgError] = useState(false);

  const watchLaterPlaylist = playlists.find((p) => p.id === 'pl-watch-later') || playlists[0];
  const isInWatchLater = Boolean(watchLaterPlaylist?.videoIds.includes(video.id));

  const handleOpenVideo = () => {
    if (video.type === 'short') {
      navigateTo({ name: 'shorts', shortId: video.id });
    } else {
      navigateTo({ name: 'watch', videoId: video.id });
    }
  };

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    setMenuOpen(false);
    const url =
      video.type === 'short'
        ? `${window.location.origin}/shorts/${video.id}`
        : `${window.location.origin}/watch/${video.id}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    showToast('Link copied to clipboard');
  };

  const handleWatchLater = (e: React.MouseEvent) => {
    e.stopPropagation();
    setMenuOpen(false);
    if (!user) {
      openAuthModal('Sign in to save videos to Watch later');
      return;
    }
    if (watchLaterPlaylist) {
      void toggleVideoInPlaylist(watchLaterPlaylist.id, video.id);
    }
  };

  const renderThumbMedia = (scaleClass: string) => {
    if (video.thumbnailUrl && !imgError) {
      return (
        <img
          src={video.thumbnailUrl}
          alt={video.title}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`w-full h-full object-cover transition-transform duration-300 ${scaleClass}`}
        />
      );
    }
    if (video.videoUrl) {
      return (
        <video
          src={video.videoUrl}
          muted
          playsInline
          preload="metadata"
          className={`w-full h-full object-cover transition-transform duration-300 ${scaleClass}`}
        />
      );
    }
    return (
      <div className="w-full h-full bg-neutral-200 dark:bg-[#272727]" />
    );
  };

  if (layout === 'compact') {
    return (
      <div
        onClick={handleOpenVideo}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => {
          setHovered(false);
          setMenuOpen(false);
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && handleOpenVideo()}
        className="group flex gap-2.5 cursor-pointer rounded-xl p-1 -m-1 hover:bg-neutral-100/70 dark:hover:bg-white/[0.04] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF0000]"
      >
        <div className="relative w-40 sm:w-44 aspect-video rounded-lg overflow-hidden bg-neutral-200 dark:bg-[#272727] shrink-0">
          {renderThumbMedia(hovered ? 'scale-105' : 'scale-100')}
          <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 text-white text-[11px] font-medium tabular-nums">
            {formatDuration(video.duration)}
          </span>
        </div>

        <div className="flex-1 min-w-0 py-0.5">
          <h4 className="text-sm font-semibold text-[#0F0F0F] dark:text-[#F1F1F1] line-clamp-2 leading-snug">
            {video.title}
          </h4>
          <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1 truncate">
            {video.authorName}
          </p>
          <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-0.5 tabular-nums">
            {formatViews(video.views)} views · {formatRelativeTime(video.createdAt)}
          </p>
        </div>
      </div>
    );
  }

  return (
    <article
      className="group flex flex-col cursor-pointer"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setMenuOpen(false);
      }}
    >
      {/* 16:9 Rounded Thumbnail */}
      <div
        onClick={handleOpenVideo}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && handleOpenVideo()}
        className="relative w-full aspect-video rounded-xl overflow-hidden bg-neutral-200 dark:bg-[#272727] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF0000]"
      >
        {renderThumbMedia(hovered ? 'scale-[1.03]' : 'scale-100')}

        {/* Duration Badge */}
        <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-white text-xs font-medium tabular-nums">
          {formatDuration(video.duration)}
        </span>
      </div>

      {/* Metadata Row */}
      <div className="flex items-start gap-3 mt-3 relative">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            navigateTo({ name: 'channel', channelId: video.authorId });
          }}
          className="shrink-0 rounded-full"
        >
          <ChannelAvatar src={video.authorAvatar} name={video.authorName} sizeClass="w-9 h-9" />
        </button>

        <div className="flex-1 min-w-0 pr-6" onClick={handleOpenVideo}>
          <h3 className="text-[15px] font-semibold text-[#0F0F0F] dark:text-[#F1F1F1] line-clamp-2 leading-snug">
            {video.title}
          </h3>
          <div className="mt-1 text-[13px] text-neutral-600 dark:text-[#AAAAAA] truncate">
            {video.authorName}
          </div>
          <div className="text-[13px] text-neutral-600 dark:text-[#AAAAAA] tabular-nums">
            {formatViews(video.views)} views · {formatRelativeTime(video.createdAt)}
          </div>
        </div>

        {/* Quick Actions Menu */}
        <div className="absolute right-0 top-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen((prev) => !prev);
            }}
            aria-label="More video options"
            className="w-8 h-8 rounded-full flex items-center justify-center text-neutral-600 dark:text-neutral-300 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 hover:bg-neutral-200 dark:hover:bg-[#272727] transition-all"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {menuOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute right-0 top-9 w-48 bg-white dark:bg-[#282828] border border-neutral-200 dark:border-[#3E3E3E] rounded-xl shadow-xl py-1.5 z-30"
            >
              <button
                type="button"
                onClick={handleWatchLater}
                className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-neutral-100 dark:hover:bg-[#3A3A3A] flex items-center gap-2.5"
              >
                {isInWatchLater ? (
                  <ListPlus className="w-4 h-4 text-[#FF0000]" />
                ) : (
                  <Clock className="w-4 h-4" />
                )}
                {isInWatchLater ? 'Remove from Watch later' : 'Save to Watch later'}
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-neutral-100 dark:hover:bg-[#3A3A3A] flex items-center gap-2.5"
              >
                <Share2 className="w-4 h-4" />
                Share
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
};
