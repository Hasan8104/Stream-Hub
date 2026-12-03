import React, { useMemo, useRef } from 'react';
import { ChevronLeft, ChevronRight, Clapperboard, SearchX, Upload, Video as VideoIcon } from 'lucide-react';
import { VIDEO_CATEGORIES } from '../config/brand';
import { useApp } from '../context/AppContext';
import { formatViews } from '../utils/formatters';
import { VideoCard } from './VideoCard';

export const HomeFeed: React.FC = () => {
  const {
    user,
    visiblePublicVideos,
    videosLoading,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
    navigateTo,
    openAuthModal,
  } = useApp();

  const pillsRef = useRef<HTMLDivElement>(null);

  const filteredStandardVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visiblePublicVideos.filter((v) => {
      if (v.type !== 'video') return false;
      const matchesCat = selectedCategory === 'All' || v.category === selectedCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        v.title.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q) ||
        v.tags.some((t) => t.toLowerCase().includes(q)) ||
        v.authorName.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, selectedCategory, visiblePublicVideos]);

  const shortsList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visiblePublicVideos.filter((v) => {
      if (v.type !== 'short') return false;
      if (selectedCategory !== 'All' && v.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        v.title.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q) ||
        v.authorName.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, selectedCategory, visiblePublicVideos]);

  const scrollCategories = (dir: 'left' | 'right') => {
    if (!pillsRef.current) return;
    pillsRef.current.scrollBy({ left: dir === 'left' ? -240 : 240, behavior: 'smooth' });
  };

  const isDatabaseEmpty =
    !videosLoading && visiblePublicVideos.length === 0 && !searchQuery.trim() && selectedCategory === 'All';

  return (
    <div className="flex-1 min-w-0 pb-16">
      {/* Sticky Category Filter Bar */}
      <div className="sticky top-14 z-30 bg-white/95 dark:bg-[#0F0F0F]/95 backdrop-blur-md px-4 sm:px-6 py-3 flex items-center gap-2 border-b border-black/5 dark:border-white/5">
        <button
          type="button"
          onClick={() => scrollCategories('left')}
          aria-label="Scroll categories left"
          className="hidden sm:flex w-8 h-8 rounded-full shrink-0 items-center justify-center hover:bg-neutral-100 dark:hover:bg-[#272727] text-[#0F0F0F] dark:text-[#F1F1F1] transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div
          ref={pillsRef}
          className="flex items-center gap-2.5 overflow-x-auto no-scrollbar flex-1"
        >
          {VIDEO_CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#0F0F0F] text-white dark:bg-[#F1F1F1] dark:text-[#0F0F0F]'
                    : 'bg-neutral-100 text-[#0F0F0F] hover:bg-neutral-200 dark:bg-[#272727] dark:text-[#F1F1F1] dark:hover:bg-[#3A3A3A]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => scrollCategories('right')}
          aria-label="Scroll categories right"
          className="hidden sm:flex w-8 h-8 rounded-full shrink-0 items-center justify-center hover:bg-neutral-100 dark:hover:bg-[#272727] text-[#0F0F0F] dark:text-[#F1F1F1] transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Active Search Banner */}
      {searchQuery.trim() && (
        <div className="px-4 sm:px-6 pt-4 flex items-center justify-between gap-4">
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            Showing results for{' '}
            <span className="font-semibold text-[#0F0F0F] dark:text-white">
              "{searchQuery.trim()}"
            </span>
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
          >
            Clear search
          </button>
        </div>
      )}

      {/* Main Content */}
      <div className="px-4 sm:px-6 pt-5 space-y-10">
        {videosLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="space-y-3 animate-pulse">
                <div className="w-full aspect-video rounded-xl bg-neutral-200 dark:bg-[#272727]" />
                <div className="flex gap-3">
                  <div className="w-9 h-9 rounded-full bg-neutral-200 dark:bg-[#272727] shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-5/6 rounded bg-neutral-200 dark:bg-[#272727]" />
                    <div className="h-3 w-1/2 rounded bg-neutral-200 dark:bg-[#272727]" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : isDatabaseEmpty ? (
          <div className="py-24 flex flex-col items-center justify-center text-center max-w-md mx-auto">
            <div className="w-20 h-20 rounded-full bg-neutral-100 dark:bg-[#212121] border border-neutral-200 dark:border-white/10 flex items-center justify-center mb-5 text-neutral-600 dark:text-neutral-300">
              <VideoIcon className="w-9 h-9" />
            </div>
            <h1 className="text-xl font-bold text-[#0F0F0F] dark:text-[#F1F1F1]">
              Try searching to get started
            </h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-2 mb-6 leading-relaxed">
              No public videos have been published yet. Start building your channel by uploading your first video or Short.
            </p>
            {user ? (
              <button
                type="button"
                onClick={() => navigateTo({ name: 'studio', tab: 'upload' })}
                className="h-10 px-6 rounded-full bg-[#FF0000] hover:bg-[#CC0000] text-white text-sm font-semibold flex items-center gap-2 transition-colors shadow-sm"
              >
                <Upload className="w-4 h-4" />
                Upload your first video
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal('Sign in to upload your first video')}
                className="h-10 px-6 rounded-full border border-neutral-300 dark:border-white/20 hover:bg-[#3EA6FF]/10 text-[#065FD4] dark:text-[#3EA6FF] text-sm font-semibold transition-colors"
              >
                Sign in to upload
              </button>
            )}
          </div>
        ) : filteredStandardVideos.length === 0 && shortsList.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center text-center max-w-md mx-auto">
            <div className="w-16 h-16 rounded-2xl bg-neutral-100 dark:bg-[#272727] flex items-center justify-center mb-4 text-neutral-500">
              <SearchX className="w-8 h-8" />
            </div>
            <h2 className="text-lg font-semibold text-[#0F0F0F] dark:text-[#F1F1F1]">
              No matching videos found
            </h2>
            <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1.5 mb-5">
              Try a different search keyword or reset your active filters.
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setSearchQuery('');
                }}
                className="px-4 py-2 rounded-full bg-neutral-200 dark:bg-[#272727] text-sm font-medium text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-neutral-300 dark:hover:bg-[#3A3A3A]"
              >
                Reset filters
              </button>
              {user && (
                <button
                  type="button"
                  onClick={() => navigateTo({ name: 'studio', tab: 'upload' })}
                  className="px-4 py-2 rounded-full bg-[#FF0000] text-white text-sm font-medium hover:bg-[#CC0000] flex items-center gap-2"
                >
                  <Upload className="w-4 h-4" />
                  Upload Video
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Top 4-column Video Grid */}
            {filteredStandardVideos.length > 0 && (
              <section aria-label="Recommended videos">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
                  {filteredStandardVideos.slice(0, 8).map((video) => (
                    <VideoCard key={video.id} video={video} />
                  ))}
                </div>
              </section>
            )}

            {/* Authentic Shorts Shelf (real video thumbnails/frames, bottom-left title + views) */}
            {shortsList.length > 0 && (
              <section aria-label="Shorts shelf" className="pt-2 border-t border-neutral-200 dark:border-white/10">
                <div className="flex items-center justify-between mb-4 pt-4">
                  <div className="flex items-center gap-2.5">
                    <Clapperboard className="w-5 h-5 text-[#FF0000]" />
                    <h2 className="text-lg font-bold text-[#0F0F0F] dark:text-[#F1F1F1]">
                      Shorts
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateTo({ name: 'shorts' })}
                    className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    View all
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                  {shortsList.map((short) => (
                    <div
                      key={short.id}
                      onClick={() => navigateTo({ name: 'shorts', shortId: short.id })}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) =>
                        e.key === 'Enter' && navigateTo({ name: 'shorts', shortId: short.id })
                      }
                      className="group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF0000] rounded-xl"
                    >
                      <div className="relative aspect-[9/16] rounded-xl overflow-hidden bg-neutral-200 dark:bg-[#272727]">
                        {short.thumbnailUrl ? (
                          <img
                            src={short.thumbnailUrl}
                            alt={short.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <video
                            src={short.videoUrl}
                            muted
                            playsInline
                            preload="metadata"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        )}
                        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/85 via-black/40 to-transparent pointer-events-none" />
                        <div className="absolute inset-x-3 bottom-3 text-white">
                          <h3 className="text-sm font-semibold line-clamp-2 leading-snug">
                            {short.title}
                          </h3>
                          <p className="text-xs text-white/80 mt-1 tabular-nums">
                            {formatViews(short.views)} views
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Remaining Standard Videos */}
            {filteredStandardVideos.length > 8 && (
              <section aria-label="More videos" className="pt-4 border-t border-neutral-200 dark:border-white/10">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8 pt-2">
                  {filteredStandardVideos.slice(8).map((video) => (
                    <VideoCard key={video.id} video={video} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
};
