import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clapperboard,
  Clock,
  Disc3,
  Download,
  Film,
  FlaskConical,
  Gamepad2,
  History,
  Home,
  LayoutGrid,
  ListVideo,
  Music,
  PlaySquare,
  Podcast,
  Radio,
  Smile,
  Star,
  ThumbsUp,
  Tv,
  TvMinimalPlay,
  UserSquare2,
  X,
} from 'lucide-react';
import { BRAND_CONFIG } from '../config/brand';
import { useApp } from '../context/AppContext';
import { ExploreTopic, HubSection } from '../types/video';
import { ChannelAvatar } from './ChannelAvatar';

interface NavItem {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  active: boolean;
  iconColorClass?: string;
  onClick: () => void;
}

export const Sidebar: React.FC = () => {
  const {
    view,
    navigateTo,
    sidebarCollapsed,
    mobileDrawerOpen,
    setMobileDrawerOpen,
    subscriptions,
    user,
    openAuthModal,
  } = useApp();

  const [exploreExpanded, setExploreExpanded] = useState(true);

  const primaryItems: NavItem[] = [
    {
      label: 'Home',
      icon: Home,
      active: view.name === 'home',
      onClick: () => navigateTo({ name: 'home' }),
    },
    {
      label: 'Shorts',
      icon: Clapperboard,
      active: view.name === 'shorts',
      onClick: () => navigateTo({ name: 'shorts' }),
    },
    {
      label: 'Subscriptions',
      icon: TvMinimalPlay,
      active: view.name === 'subscriptions',
      onClick: () => navigateTo({ name: 'subscriptions' }),
    },
  ];

  const youItems: NavItem[] = [
    {
      label: 'Your channel',
      icon: UserSquare2,
      active: view.name === 'channel',
      onClick: () => navigateTo({ name: 'channel' }),
    },
    {
      label: 'History',
      icon: History,
      active: view.name === 'history',
      onClick: () => navigateTo({ name: 'history' }),
    },
    {
      label: 'Playlists',
      icon: ListVideo,
      active: view.name === 'playlists' && view.playlistId !== 'pl-watch-later',
      onClick: () => navigateTo({ name: 'playlists' }),
    },
    {
      label: 'Watch later',
      icon: Clock,
      active: view.name === 'playlists' && view.playlistId === 'pl-watch-later',
      onClick: () => navigateTo({ name: 'playlists', playlistId: 'pl-watch-later' }),
    },
    {
      label: 'Liked videos',
      icon: ThumbsUp,
      active: view.name === 'liked',
      onClick: () => navigateTo({ name: 'liked' }),
    },
    {
      label: 'Your videos',
      icon: Film,
      active: view.name === 'studio',
      onClick: () => {
        if (!user) {
          openAuthModal('Sign in to manage your videos in Creator Studio');
        } else {
          navigateTo({ name: 'studio', tab: 'content' });
        }
      },
    },
    {
      label: 'Downloads',
      icon: Download,
      active: view.name === 'downloads',
      onClick: () => navigateTo({ name: 'downloads' }),
    },
  ];

  const exploreItems: Array<{
    topic: ExploreTopic;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { topic: 'music', label: 'Music', icon: Music },
    { topic: 'movies', label: 'Movies & TV', icon: Tv },
    { topic: 'live', label: 'Live', icon: Radio },
    { topic: 'gaming', label: 'Gaming', icon: Gamepad2 },
    { topic: 'podcasts', label: 'Podcasts', icon: Podcast },
    { topic: 'playables', label: 'Playables', icon: LayoutGrid },
    { topic: 'memberships', label: 'Memberships', icon: Star },
  ];

  const visibleExploreItems = exploreExpanded ? exploreItems : exploreItems.slice(0, 4);

  const moreFromHubItems: Array<{
    section: HubSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { section: 'premium', label: `${BRAND_CONFIG.name} Premium`, icon: PlaySquare },
    { section: 'music', label: `${BRAND_CONFIG.name} Music`, icon: Disc3 },
    { section: 'kids', label: `${BRAND_CONFIG.name} Kids`, icon: Smile },
    { section: 'labs', label: `${BRAND_CONFIG.name} Labs`, icon: FlaskConical },
  ];

  const isWatchPage = view.name === 'watch';

  const renderNavButton = (item: NavItem) => {
    const Icon = item.icon;
    return (
      <button
        key={item.label}
        type="button"
        onClick={item.onClick}
        className={`w-full h-10 px-3 rounded-xl flex items-center gap-4 text-sm transition-colors whitespace-nowrap ${
          item.active
            ? 'bg-neutral-200/80 dark:bg-[#272727] font-semibold text-[#0F0F0F] dark:text-[#F1F1F1]'
            : 'text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-neutral-100 dark:hover:bg-[#272727]/70 font-normal'
        }`}
      >
        <Icon className={`w-5 h-5 shrink-0 ${item.iconColorClass || ''}`} />
        <span className="truncate">{item.label}</span>
      </button>
    );
  };

  const renderExpandedContent = () => (
    <div className="flex flex-col py-3 px-3 gap-1 overflow-y-auto h-full">
      {/* Primary */}
      <div className="space-y-0.5">{primaryItems.map(renderNavButton)}</div>

      <div className="my-2.5 border-t border-neutral-200 dark:border-white/10" />

      {/* You > */}
      <button
        type="button"
        onClick={() => navigateTo({ name: 'channel' })}
        className="px-3 py-1.5 rounded-xl flex items-center gap-1.5 text-sm font-semibold text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-neutral-100 dark:hover:bg-[#272727]/70 transition-colors w-full text-left"
      >
        <span>You</span>
        <ChevronRight className="w-4 h-4 text-neutral-500" />
      </button>
      <div className="space-y-0.5">{youItems.map(renderNavButton)}</div>

      <div className="my-2.5 border-t border-neutral-200 dark:border-white/10" />

      {/* Subscriptions (Dynamically populated from Firestore) */}
      <div className="px-3 py-1 text-sm font-semibold text-[#0F0F0F] dark:text-[#F1F1F1]">
        Subscriptions
      </div>
      <div className="space-y-0.5">
        {!user ? (
          <p className="px-3 py-2 text-xs text-neutral-500 dark:text-neutral-400">
            Sign in to see your subscribed channels
          </p>
        ) : subscriptions.length === 0 ? (
          <p className="px-3 py-2 text-xs text-neutral-500 dark:text-neutral-400">
            No subscriptions yet
          </p>
        ) : (
          subscriptions.map((sub) => (
            <button
              key={sub.id}
              type="button"
              onClick={() => navigateTo({ name: 'channel', channelId: sub.channelId })}
              className="w-full h-10 px-3 rounded-xl flex items-center gap-3 text-sm text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-neutral-100 dark:hover:bg-[#272727]/70 transition-colors"
            >
              <ChannelAvatar
                src={sub.channelAvatar}
                name={sub.channelName}
                sizeClass="w-6 h-6"
              />
              <span className="truncate">{sub.channelName}</span>
            </button>
          ))
        )}
      </div>

      <div className="my-2.5 border-t border-neutral-200 dark:border-white/10" />

      {/* Explore */}
      <div className="px-3 py-1 text-sm font-semibold text-[#0F0F0F] dark:text-[#F1F1F1]">
        Explore
      </div>
      <div className="space-y-0.5">
        {visibleExploreItems.map((entry) =>
          renderNavButton({
            label: entry.label,
            icon: entry.icon,
            active: view.name === 'explore' && view.topic === entry.topic,
            onClick: () => navigateTo({ name: 'explore', topic: entry.topic }),
          })
        )}
        <button
          type="button"
          onClick={() => setExploreExpanded((prev) => !prev)}
          className="w-full h-10 px-3 rounded-xl flex items-center gap-4 text-sm text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-neutral-100 dark:hover:bg-[#272727]/70 transition-colors"
        >
          {exploreExpanded ? (
            <ChevronUp className="w-5 h-5 shrink-0" />
          ) : (
            <ChevronDown className="w-5 h-5 shrink-0" />
          )}
          <span>{exploreExpanded ? 'Show less' : 'Show more'}</span>
        </button>
      </div>

      <div className="my-2.5 border-t border-neutral-200 dark:border-white/10" />

      {/* More from StreamHub */}
      <div className="px-3 py-1 text-sm font-semibold text-[#0F0F0F] dark:text-[#F1F1F1]">
        More from {BRAND_CONFIG.name}
      </div>
      <div className="space-y-0.5 pb-4">
        {moreFromHubItems.map((entry) =>
          renderNavButton({
            label: entry.label,
            icon: entry.icon,
            iconColorClass: 'text-[#FF0000]',
            active: view.name === 'hub' && view.section === entry.section,
            onClick: () => navigateTo({ name: 'hub', section: entry.section }),
          })
        )}
      </div>
    </div>
  );

  const renderCollapsedMini = () => (
    <div className="flex flex-col items-center py-2 px-1 gap-1">
      {[...primaryItems, youItems[0], youItems[6]].map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.label}
            type="button"
            onClick={item.onClick}
            className={`w-16 py-3 px-1 rounded-xl flex flex-col items-center justify-center gap-1.5 transition-colors ${
              item.active
                ? 'bg-neutral-200/80 dark:bg-[#272727] text-[#0F0F0F] dark:text-[#F1F1F1]'
                : 'text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-neutral-100 dark:hover:bg-[#272727]/70'
            }`}
          >
            <Icon className="w-5 h-5" />
            <span className="text-[10px] font-medium leading-none truncate max-w-full">
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );

  return (
    <>
      {!isWatchPage && (
        <aside
          aria-label="Primary Sidebar"
          className={`hidden lg:block shrink-0 sticky top-14 h-[calc(100vh-3.5rem)] bg-white dark:bg-[#0F0F0F] transition-all duration-150 ${
            sidebarCollapsed ? 'w-[72px]' : 'w-60'
          }`}
        >
          {sidebarCollapsed ? renderCollapsedMini() : renderExpandedContent()}
        </aside>
      )}

      {!isWatchPage && (
        <aside
          aria-label="Compact Sidebar"
          className="hidden md:block lg:hidden shrink-0 sticky top-14 h-[calc(100vh-3.5rem)] w-[72px] bg-white dark:bg-[#0F0F0F]"
        >
          {renderCollapsedMini()}
        </aside>
      )}

      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full bg-white dark:bg-[#0F0F0F] shadow-2xl flex flex-col">
            <div className="h-14 px-4 flex items-center justify-between border-b border-neutral-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => navigateTo({ name: 'home' })}
                className="flex items-center gap-2 font-display text-lg font-bold text-[#0F0F0F] dark:text-[#F1F1F1]"
              >
                <span className="w-7 h-5 rounded bg-[#FF0000] flex items-center justify-center">
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-white ml-0.5">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </span>
                {BRAND_CONFIG.name}
              </button>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close drawer"
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-neutral-100 dark:hover:bg-[#272727]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{renderExpandedContent()}</div>
          </aside>
        </div>
      )}
    </>
  );
};
