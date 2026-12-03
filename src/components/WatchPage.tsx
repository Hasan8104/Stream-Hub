import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  ListPlus,
  Loader2,
  Plus,
  Share2,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  formatExactNumber,
  formatSubscribers,
  formatUploadDate,
  formatViews,
} from '../utils/formatters';
import { ChannelAvatar } from './ChannelAvatar';
import { CommentsSection } from './CommentsSection';
import { CustomVideoPlayer } from './CustomVideoPlayer';
import { VideoCard } from './VideoCard';

interface WatchPageProps {
  videoId: string;
}

export const WatchPage: React.FC<WatchPageProps> = ({ videoId }) => {
  const {
    videos,
    videosLoading,
    visiblePublicVideos,
    channelsById,
    user,
    subscriptions,
    playlists,
    downloadedVideoIds,
    downloadingProgress,
    toggleLikeVideo,
    toggleDislikeVideo,
    toggleSubscribe,
    downloadVideo,
    removeDownloadedVideo,
    recordWatch,
    toggleVideoInPlaylist,
    createPlaylist,
    navigateTo,
    openAuthModal,
    showToast,
  } = useApp();

  const [theaterMode, setTheaterMode] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);
  const [playlistModalOpen, setPlaylistModalOpen] = useState(false);
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const countedVideoIdRef = useRef<string | null>(null);

  const video = useMemo(() => videos.find((v) => v.id === videoId), [videoId, videos]);

  useEffect(() => {
    if (video && countedVideoIdRef.current !== video.id) {
      countedVideoIdRef.current = video.id;
      setDescExpanded(false);
      setDownloadMenuOpen(false);
      void recordWatch(video.id, 0, true);
    }
  }, [recordWatch, video]);

  const upNextVideos = useMemo(() => {
    const others = visiblePublicVideos.filter((v) => v.id !== videoId && v.type === 'video');
    if (!video) return others;
    return [...others].sort((a, b) => {
      const aMatch = a.category === video.category ? 1 : 0;
      const bMatch = b.category === video.category ? 1 : 0;
      return bMatch - aMatch;
    });
  }, [video, videoId, visiblePublicVideos]);

  if (videosLoading && !video) {
    return (
      <div className="flex-1 max-w-[1680px] mx-auto w-full px-4 sm:px-6 pt-5 flex flex-col lg:flex-row gap-6 animate-pulse">
        <div className="flex-1 space-y-4">
          <div className="aspect-video rounded-xl bg-neutral-200 dark:bg-[#272727]" />
          <div className="h-6 w-2/3 rounded bg-neutral-200 dark:bg-[#272727]" />
        </div>
        <div className="w-full lg:w-[360px] space-y-3">
          <div className="h-24 rounded-xl bg-neutral-200 dark:bg-[#272727]" />
          <div className="h-24 rounded-xl bg-neutral-200 dark:bg-[#272727]" />
        </div>
      </div>
    );
  }

  if (!video) {
    return (
      <div className="flex-1 px-6 py-20 text-center">
        <h1 className="text-xl font-bold text-[#0F0F0F] dark:text-[#F1F1F1]">
          Video unavailable
        </h1>
        <p className="text-sm text-neutral-500 mt-2 mb-5">
          This video may have been removed or set to private.
        </p>
        <button
          type="button"
          onClick={() => navigateTo({ name: 'home' })}
          className="px-5 py-2 rounded-full bg-[#FF0000] text-white text-sm font-medium"
        >
          Back to Home
        </button>
      </div>
    );
  }

  const authorChannel = channelsById[video.authorId];
  const subscriberCount = authorChannel?.subscriberCount ?? 0;
  const isOwner = Boolean(user && user.uid === video.authorId);
  const isLiked = Boolean(user && video.likes.includes(user.uid));
  const isDisliked = Boolean(user && video.dislikes.includes(user.uid));
  const isSubscribed = subscriptions.some((s) => s.channelId === video.authorId);
  const isDownloaded = downloadedVideoIds.includes(video.id);
  const downloadPercent = downloadingProgress[video.id];
  const isDownloading = downloadPercent !== undefined;

  const handleShare = () => {
    const url = `${window.location.origin}/watch/${video.id}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    showToast('Video link copied to clipboard');
  };

  const renderPrimaryInfoAndComments = () => (
    <>
      <h1 className="text-lg sm:text-xl font-bold text-[#0F0F0F] dark:text-[#F1F1F1] leading-snug mt-3.5">
        {video.title}
      </h1>

      {/* Channel Bar + Action Pills */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigateTo({ name: 'channel', channelId: video.authorId })}
            className="shrink-0 rounded-full"
          >
            <ChannelAvatar
              src={authorChannel?.avatarUrl || video.authorAvatar}
              name={authorChannel?.name || video.authorName}
              sizeClass="w-10 h-10"
            />
          </button>
          <div className="min-w-0 mr-2">
            <button
              type="button"
              onClick={() => navigateTo({ name: 'channel', channelId: video.authorId })}
              className="font-semibold text-sm sm:text-base text-[#0F0F0F] dark:text-[#F1F1F1] truncate block hover:underline"
            >
              {authorChannel?.name || video.authorName}
            </button>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 tabular-nums">
              {formatSubscribers(subscriberCount)}
            </p>
          </div>

          {!isOwner ? (
            <button
              type="button"
              onClick={() =>
                void toggleSubscribe(
                  video.authorId,
                  authorChannel?.name || video.authorName,
                  authorChannel?.avatarUrl || video.authorAvatar
                )
              }
              className={`h-9 px-4 rounded-full text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isSubscribed
                  ? 'bg-neutral-200 dark:bg-[#272727] text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-neutral-300 dark:hover:bg-[#3A3A3A]'
                  : 'bg-[#0F0F0F] dark:bg-[#F1F1F1] text-white dark:text-[#0F0F0F] hover:opacity-90'
              }`}
            >
              {isSubscribed ? 'Subscribed' : 'Subscribe'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigateTo({ name: 'studio', tab: 'content' })}
              className="h-9 px-4 rounded-full text-sm font-semibold bg-neutral-200 dark:bg-[#272727] text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-neutral-300 dark:hover:bg-[#3A3A3A] whitespace-nowrap shrink-0"
            >
              Edit in Studio
            </button>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center h-9 rounded-full bg-neutral-100 dark:bg-[#272727] overflow-hidden">
            <button
              type="button"
              onClick={() => void toggleLikeVideo(video.id)}
              aria-label="Like video"
              className={`h-full px-3.5 flex items-center gap-2 text-sm font-medium hover:bg-neutral-200 dark:hover:bg-[#3A3A3A] transition-colors ${
                isLiked ? 'text-blue-600 dark:text-blue-400' : 'text-[#0F0F0F] dark:text-[#F1F1F1]'
              }`}
            >
              <ThumbsUp className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
              <span className="tabular-nums">{formatViews(video.likes.length)}</span>
            </button>
            <div className="w-px h-5 bg-neutral-300 dark:bg-white/15" />
            <button
              type="button"
              onClick={() => void toggleDislikeVideo(video.id)}
              aria-label="Dislike video"
              className={`h-full px-3 flex items-center gap-1.5 text-sm font-medium hover:bg-neutral-200 dark:hover:bg-[#3A3A3A] transition-colors ${
                isDisliked ? 'text-[#FF0000]' : 'text-[#0F0F0F] dark:text-[#F1F1F1]'
              }`}
            >
              <ThumbsDown className={`w-4 h-4 ${isDisliked ? 'fill-current' : ''}`} />
            </button>
          </div>

          <button
            type="button"
            onClick={handleShare}
            className="h-9 px-4 rounded-full bg-neutral-100 dark:bg-[#272727] hover:bg-neutral-200 dark:hover:bg-[#3A3A3A] text-sm font-medium text-[#0F0F0F] dark:text-[#F1F1F1] flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Share2 className="w-4 h-4" />
            Share
          </button>

          <div className="relative">
            <button
              type="button"
              disabled={isDownloading}
              onClick={() => {
                if (!isDownloaded) {
                  void downloadVideo(video.id);
                } else {
                  setDownloadMenuOpen((prev) => !prev);
                }
              }}
              className={`h-9 px-4 rounded-full text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap disabled:opacity-75 ${
                isDownloaded && !isDownloading
                  ? 'bg-neutral-900 text-white dark:bg-[#F1F1F1] dark:text-[#0F0F0F]'
                  : 'bg-neutral-100 dark:bg-[#272727] hover:bg-neutral-200 dark:hover:bg-[#3A3A3A] text-[#0F0F0F] dark:text-[#F1F1F1]'
              }`}
            >
              {isDownloading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="tabular-nums">Downloading {downloadPercent}%</span>
                </>
              ) : isDownloaded ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Downloaded</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Download</span>
                </>
              )}
            </button>

            {downloadMenuOpen && !isDownloading && (
              <div className="absolute right-0 mt-2 w-52 bg-white dark:bg-[#282828] border border-neutral-200 dark:border-[#3A3A3A] rounded-xl shadow-xl py-1.5 z-30 text-sm">
                <button
                  type="button"
                  onClick={() => {
                    setDownloadMenuOpen(false);
                    void downloadVideo(video.id);
                  }}
                  className="w-full px-3.5 py-2 flex items-center gap-2.5 text-left text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-neutral-100 dark:hover:bg-[#3A3A3A]"
                >
                  <Download className="w-4 h-4" />
                  <span>Download to device</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDownloadMenuOpen(false);
                    removeDownloadedVideo(video.id);
                  }}
                  className="w-full px-3.5 py-2 flex items-center gap-2.5 text-left text-[#FF0000] hover:bg-neutral-100 dark:hover:bg-[#3A3A3A]"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Remove from Downloads</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              if (!user) {
                openAuthModal('Sign in to save videos to playlists');
              } else {
                setPlaylistModalOpen(true);
              }
            }}
            className="h-9 px-4 rounded-full bg-neutral-100 dark:bg-[#272727] hover:bg-neutral-200 dark:hover:bg-[#3A3A3A] text-sm font-medium text-[#0F0F0F] dark:text-[#F1F1F1] flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <ListPlus className="w-4 h-4" />
            Save
          </button>
        </div>
      </div>

      {/* Expandable Description Box */}
      <div
        onClick={() => !descExpanded && setDescExpanded(true)}
        className={`mt-4 rounded-xl bg-neutral-100 dark:bg-[#272727] p-3.5 text-sm text-[#0F0F0F] dark:text-[#F1F1F1] ${
          !descExpanded ? 'cursor-pointer hover:bg-neutral-200/70 dark:hover:bg-[#303030]' : ''
        } transition-colors`}
      >
        <div className="flex flex-wrap items-center gap-2 font-semibold text-xs sm:text-sm mb-1.5 tabular-nums">
          <span>{formatExactNumber(video.views)} views</span>
          <span aria-hidden="true">·</span>
          <span>{formatUploadDate(video.createdAt)}</span>
          {video.tags.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-neutral-600 dark:text-neutral-300">
                {video.tags.map((t) => `#${t}`).join(' ')}
              </span>
            </>
          )}
        </div>

        <p className={`whitespace-pre-wrap leading-relaxed text-sm ${descExpanded ? '' : 'line-clamp-3'}`}>
          {video.description || 'No description provided.'}
        </p>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setDescExpanded((prev) => !prev);
          }}
          className="mt-2 text-xs font-bold text-[#0F0F0F] dark:text-white hover:underline"
        >
          {descExpanded ? 'Show less' : '...more'}
        </button>
      </div>

      <CommentsSection videoId={video.id} />
    </>
  );

  return (
    <div className="flex-1 min-w-0 pb-16">
      {theaterMode && (
        <div className="w-full bg-black px-0 sm:px-6 pt-0 sm:pt-3 pb-4">
          <div className="max-w-[1600px] mx-auto">
            <CustomVideoPlayer
              video={video}
              theaterMode={theaterMode}
              onToggleTheater={() => setTheaterMode((prev) => !prev)}
              onProgressUpdate={(sec) => void recordWatch(video.id, sec, false)}
            />
          </div>
        </div>
      )}

      <div className="max-w-[1680px] mx-auto px-4 sm:px-6 pt-5 flex flex-col lg:flex-row gap-6">
        <div className="flex-1 min-w-0 lg:w-[70%]">
          {!theaterMode && (
            <CustomVideoPlayer
              video={video}
              theaterMode={theaterMode}
              onToggleTheater={() => setTheaterMode((prev) => !prev)}
              onProgressUpdate={(sec) => void recordWatch(video.id, sec, false)}
            />
          )}
          {renderPrimaryInfoAndComments()}
        </div>

        <aside className="w-full lg:w-[360px] xl:w-[400px] shrink-0" aria-label="Up next videos">
          <h3 className="text-sm font-bold text-[#0F0F0F] dark:text-[#F1F1F1] mb-3">
            Up next
          </h3>
          {upNextVideos.length === 0 ? (
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              No other public videos yet.
            </p>
          ) : (
            <div className="space-y-3">
              {upNextVideos.map((item) => (
                <VideoCard key={item.id} video={item} layout="compact" />
              ))}
            </div>
          )}
        </aside>
      </div>

      {playlistModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPlaylistModalOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-[#212121] border border-neutral-200 dark:border-[#383838] rounded-2xl p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-[#0F0F0F] dark:text-[#F1F1F1]">
                Save video to...
              </h2>
              <button
                type="button"
                onClick={() => setPlaylistModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-neutral-100 dark:hover:bg-[#303030]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto mb-4">
              {playlists.map((pl) => {
                const checked = pl.videoIds.includes(video.id);
                return (
                  <label
                    key={pl.id}
                    className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-[#2E2E2E] cursor-pointer text-sm"
                  >
                    <span className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => void toggleVideoInPlaylist(pl.id, video.id)}
                        className="w-4 h-4 accent-[#FF0000] rounded"
                      />
                      <span className="text-[#0F0F0F] dark:text-[#F1F1F1] font-medium">
                        {pl.title}
                      </span>
                    </span>
                    <span className="text-xs text-neutral-500 capitalize">{pl.visibility}</span>
                  </label>
                );
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newPlaylistName.trim()) return;
                void createPlaylist(newPlaylistName, '', video.id);
                setNewPlaylistName('');
              }}
              className="pt-3 border-t border-neutral-200 dark:border-white/10 flex items-center gap-2"
            >
              <input
                type="text"
                value={newPlaylistName}
                onChange={(e) => setNewPlaylistName(e.target.value)}
                placeholder="New playlist name..."
                className="flex-1 bg-neutral-100 dark:bg-[#121212] border border-neutral-300 dark:border-[#383838] rounded-lg px-3 py-1.5 text-sm text-[#0F0F0F] dark:text-[#F1F1F1] focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                disabled={!newPlaylistName.trim()}
                className="h-8 px-3 rounded-lg bg-[#FF0000] text-white text-xs font-semibold hover:bg-[#CC0000] disabled:opacity-40 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Create
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
