import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Disc3,
  Download,
  FlaskConical,
  Gamepad2,
  History,
  LayoutGrid,
  ListVideo,
  Loader2,
  Music,
  Play,
  PlaySquare,
  Plus,
  Podcast,
  Radio,
  Smile,
  Star,
  ThumbsUp,
  Trash2,
  Tv,
  TvMinimalPlay,
  Upload,
  UserCircle2,
} from 'lucide-react';
import { BRAND_CONFIG } from '../config/brand';
import { useApp } from '../context/AppContext';
import { ExploreTopic, HubSection } from '../types/video';
import { formatRelativeTime, formatSubscribers } from '../utils/formatters';
import { ChannelAvatar } from './ChannelAvatar';
import { VideoCard } from './VideoCard';

const SignInPrompt: React.FC<{
  title: string;
  description: string;
  reason: string;
  icon: React.ComponentType<{ className?: string }>;
}> = ({ title, description, reason, icon: Icon }) => {
  const { openAuthModal } = useApp();
  return (
    <div className="flex-1 flex flex-col items-center justify-center py-24 px-4 text-center max-w-md mx-auto">
      <div className="w-16 h-16 rounded-full bg-neutral-100 dark:bg-[#212121] border border-neutral-200 dark:border-white/10 flex items-center justify-center mb-5 text-neutral-600 dark:text-neutral-300">
        <Icon className="w-7 h-7" />
      </div>
      <h1 className="text-xl font-bold text-[#0F0F0F] dark:text-[#F1F1F1]">{title}</h1>
      <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-2 mb-6 leading-relaxed">
        {description}
      </p>
      <button
        type="button"
        onClick={() => openAuthModal(reason)}
        className="h-10 px-6 rounded-full border border-neutral-300 dark:border-white/20 hover:bg-[#3EA6FF]/10 text-[#065FD4] dark:text-[#3EA6FF] text-sm font-semibold transition-colors"
      >
        Sign in
      </button>
    </div>
  );
};

export const ChannelView: React.FC<{ channelId?: string }> = ({ channelId }) => {
  const {
    user,
    userChannel,
    channelsById,
    videos,
    subscriptions,
    toggleSubscribe,
    navigateTo,
    openAuthModal,
  } = useApp();
  const [tab, setTab] = useState<'videos' | 'shorts'>('videos');

  const targetChannelId = channelId || user?.uid || '';
  const isOwnChannel = Boolean(user && targetChannelId === user.uid);

  const resolvedChannel = useMemo(() => {
    if (!targetChannelId) return null;
    if (channelsById[targetChannelId]) return channelsById[targetChannelId];
    if (isOwnChannel && userChannel) return userChannel;
    const sampleVideo = videos.find((v) => v.authorId === targetChannelId);
    if (sampleVideo) {
      return {
        uid: targetChannelId,
        name: sampleVideo.authorName,
        handle: `@${sampleVideo.authorName.toLowerCase().replace(/[^a-z0-9_]/g, '') || 'creator'}`,
        avatarUrl: sampleVideo.authorAvatar,
        subscriberCount: 0,
        createdAt: sampleVideo.createdAt,
      };
    }
    return null;
  }, [channelsById, isOwnChannel, targetChannelId, userChannel, videos]);

  const allChannelVideos = useMemo(() => {
    if (!targetChannelId) return [];
    return videos.filter(
      (v) => v.authorId === targetChannelId && (isOwnChannel || v.visibility === 'public')
    );
  }, [isOwnChannel, targetChannelId, videos]);

  const channelVideos = useMemo(
    () =>
      allChannelVideos.filter((v) => v.type === (tab === 'shorts' ? 'short' : 'video')),
    [allChannelVideos, tab]
  );

  if (!targetChannelId) {
    return (
      <SignInPrompt
        title="Your channel"
        description="Sign in to view your channel page, manage uploaded videos, and track subscribers."
        reason="Sign in to view your channel"
        icon={UserCircle2}
      />
    );
  }

  if (!resolvedChannel) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-24 px-4 text-center">
        <h1 className="text-xl font-bold text-[#0F0F0F] dark:text-[#F1F1F1] mb-2">
          Channel not found
        </h1>
        <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-6">
          This creator channel does not exist or has not published any content yet.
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

  const isSubscribed = subscriptions.some((s) => s.channelId === resolvedChannel.uid);

  return (
    <div className="flex-1 min-w-0 px-4 sm:px-6 py-6 max-w-[1440px] mx-auto pb-16">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 pb-6 border-b border-neutral-200 dark:border-white/10">
        <div className="flex items-center gap-5">
          <ChannelAvatar
            src={resolvedChannel.avatarUrl}
            name={resolvedChannel.name}
            sizeClass="w-20 h-20 sm:w-24 sm:h-24 text-2xl"
            className="ring-2 ring-black/5 dark:ring-white/10"
          />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-[#0F0F0F] dark:text-[#F1F1F1]">
                {resolvedChannel.name}
              </h1>
              <CheckCircle2 className="w-5 h-5 text-neutral-500 dark:text-neutral-400" />
            </div>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1 tabular-nums">
              {resolvedChannel.handle} · {formatSubscribers(resolvedChannel.subscriberCount)} ·{' '}
              {allChannelVideos.length} {allChannelVideos.length === 1 ? 'video' : 'videos'}
            </p>
            <div className="flex flex-wrap items-center gap-2.5 mt-3">
              {isOwnChannel ? (
                <>
                  <button
                    type="button"
                    onClick={() => navigateTo({ name: 'studio', tab: 'content' })}
                    className="h-9 px-4 rounded-full bg-neutral-200 dark:bg-[#272727] hover:bg-neutral-300 dark:hover:bg-[#3A3A3A] text-xs font-semibold"
                  >
                    Manage videos
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo({ name: 'studio', tab: 'upload' })}
                    className="h-9 px-4 rounded-full bg-[#FF0000] hover:bg-[#CC0000] text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Upload video
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (!user) {
                      openAuthModal('Sign in to subscribe to this channel');
                      return;
                    }
                    void toggleSubscribe(
                      resolvedChannel.uid,
                      resolvedChannel.name,
                      resolvedChannel.avatarUrl
                    );
                  }}
                  className={`h-9 px-5 rounded-full text-xs font-semibold transition-colors ${
                    isSubscribed
                      ? 'bg-neutral-200 dark:bg-[#272727] text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-neutral-300 dark:hover:bg-[#3A3A3A]'
                      : 'bg-[#0F0F0F] dark:bg-[#F1F1F1] text-white dark:text-[#0F0F0F] hover:opacity-90'
                  }`}
                >
                  {isSubscribed ? 'Subscribed' : 'Subscribe'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4 border-b border-neutral-200 dark:border-white/10 mt-3 mb-6">
        <button
          type="button"
          onClick={() => setTab('videos')}
          className={`py-2.5 px-2 text-sm font-semibold border-b-2 transition-colors ${
            tab === 'videos'
              ? 'border-[#0F0F0F] dark:border-white text-[#0F0F0F] dark:text-white'
              : 'border-transparent text-neutral-500 hover:text-[#0F0F0F] dark:hover:text-white'
          }`}
        >
          Videos
        </button>
        <button
          type="button"
          onClick={() => setTab('shorts')}
          className={`py-2.5 px-2 text-sm font-semibold border-b-2 transition-colors ${
            tab === 'shorts'
              ? 'border-[#0F0F0F] dark:border-white text-[#0F0F0F] dark:text-white'
              : 'border-transparent text-neutral-500 hover:text-[#0F0F0F] dark:hover:text-white'
          }`}
        >
          Shorts
        </button>
      </div>

      {channelVideos.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-sm text-neutral-500 mb-4">
            No {tab === 'shorts' ? 'Shorts' : 'videos'} published on this channel yet.
          </p>
          {isOwnChannel && (
            <button
              type="button"
              onClick={() => navigateTo({ name: 'studio', tab: 'upload' })}
              className="px-5 py-2 rounded-full bg-[#FF0000] text-white text-sm font-medium"
            >
              Upload now
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
          {channelVideos.map((v) => (
            <VideoCard key={v.id} video={v} />
          ))}
        </div>
      )}
    </div>
  );
};

export const DownloadsView: React.FC = () => {
  const {
    videos,
    downloadedVideoIds,
    downloadVideo,
    removeDownloadedVideo,
    downloadingProgress,
    navigateTo,
  } = useApp();

  const downloadedVideos = useMemo(
    () =>
      downloadedVideoIds
        .map((id) => videos.find((v) => v.id === id))
        .filter((v): v is NonNullable<typeof v> => Boolean(v)),
    [downloadedVideoIds, videos]
  );

  return (
    <div className="flex-1 min-w-0 px-4 sm:px-6 py-6 max-w-[1440px] mx-auto pb-16">
      <div className="flex items-center justify-between gap-4 mb-6 pb-4 border-b border-neutral-200 dark:border-white/10">
        <div className="flex items-center gap-2.5">
          <Download className="w-5 h-5 text-[#FF0000]" />
          <div>
            <h1 className="text-xl font-bold text-[#0F0F0F] dark:text-[#F1F1F1]">
              Downloads ({downloadedVideos.length})
            </h1>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Saved videos ready to download or replay anytime
            </p>
          </div>
        </div>
      </div>

      {downloadedVideos.length === 0 ? (
        <div className="py-20 text-center">
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-4">
            No downloaded videos yet. Click Download on any watch page to save it to your device.
          </p>
          <button
            type="button"
            onClick={() => navigateTo({ name: 'home' })}
            className="px-5 py-2 rounded-full bg-[#FF0000] text-white text-sm font-medium"
          >
            Browse Videos
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
          {downloadedVideos.map((v) => {
            const pct = downloadingProgress[v.id];
            const isDownloading = pct !== undefined;
            return (
              <div key={v.id} className="space-y-2">
                <VideoCard video={v} />
                <div className="flex items-center gap-4 pl-12">
                  <button
                    type="button"
                    disabled={isDownloading}
                    onClick={() => void downloadVideo(v.id)}
                    className="text-xs font-medium text-[#0F0F0F] dark:text-[#F1F1F1] hover:text-[#FF0000] flex items-center gap-1 disabled:opacity-60"
                  >
                    {isDownloading ? (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin" />
                        <span className="tabular-nums">Saving {pct}%</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-3 h-3" />
                        <span>Save file to device</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeDownloadedVideo(v.id)}
                    className="text-xs text-neutral-500 hover:text-[#FF0000] flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" />
                    Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const EXPLORE_META: Record<
  ExploreTopic,
  {
    title: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    categories: string[];
  }
> = {
  music: {
    title: 'Music',
    subtitle: 'Original tracks, live sessions, and audio performances',
    icon: Music,
    categories: ['Music'],
  },
  movies: {
    title: 'Movies & TV',
    subtitle: 'Long-form visual storytelling, travel cinema, and documentaries',
    icon: Tv,
    categories: ['Vlogs', 'Design'],
  },
  live: {
    title: 'Live',
    subtitle: 'Technical deep dives, studio builds, and creator streams',
    icon: Radio,
    categories: ['Tech', 'Coding'],
  },
  gaming: {
    title: 'Gaming',
    subtitle: 'Gameplay showcases, reviews, and creator highlights',
    icon: Gamepad2,
    categories: ['Gaming'],
  },
  podcasts: {
    title: 'Podcasts',
    subtitle: 'In-depth conversations on engineering, science, and craft',
    icon: Podcast,
    categories: ['Science', 'Coding', 'Tech'],
  },
  playables: {
    title: 'Playables',
    subtitle: 'Interactive coding demos, tutorials, and experiments',
    icon: LayoutGrid,
    categories: ['Tutorials', 'Gaming'],
  },
  memberships: {
    title: 'Memberships',
    subtitle: 'Featured creator releases and channel exclusives',
    icon: Star,
    categories: ['Tech', 'Design', 'Music'],
  },
};

export const ExploreView: React.FC<{ topic: ExploreTopic }> = ({ topic }) => {
  const { user, visiblePublicVideos, navigateTo, openAuthModal } = useApp();
  const meta = EXPLORE_META[topic];
  const Icon = meta.icon;

  const matchedVideos = useMemo(
    () => visiblePublicVideos.filter((v) => meta.categories.includes(v.category)),
    [meta.categories, visiblePublicVideos]
  );

  return (
    <div className="flex-1 min-w-0 px-4 sm:px-6 py-6 max-w-[1600px] mx-auto pb-16">
      <div className="flex items-center gap-3.5 mb-6 pb-4 border-b border-neutral-200 dark:border-white/10">
        <div className="w-11 h-11 rounded-full bg-neutral-100 dark:bg-[#272727] flex items-center justify-center text-[#FF0000] shrink-0">
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-[#0F0F0F] dark:text-[#F1F1F1]">{meta.title}</h1>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
            {meta.subtitle}
          </p>
        </div>
      </div>

      {matchedVideos.length === 0 ? (
        <div className="py-20 text-center max-w-md mx-auto">
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-5">
            No public videos in {meta.title} yet. Upload a video in one of these categories ({meta.categories.join(', ')}) to populate this feed.
          </p>
          {user ? (
            <button
              type="button"
              onClick={() => navigateTo({ name: 'studio', tab: 'upload' })}
              className="px-5 py-2 rounded-full bg-[#FF0000] text-white text-sm font-medium hover:bg-[#CC0000]"
            >
              Upload Video
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal(`Sign in to upload ${meta.title} videos`)}
              className="px-5 py-2 rounded-full border border-neutral-300 dark:border-white/20 text-[#065FD4] dark:text-[#3EA6FF] text-sm font-medium"
            >
              Sign in to upload
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
          {matchedVideos.map((v) => (
            <VideoCard key={v.id} video={v} />
          ))}
        </div>
      )}
    </div>
  );
};

export const HubView: React.FC<{ section: HubSection }> = ({ section }) => {
  const { user, visiblePublicVideos, navigateTo, openAuthModal, showToast } = useApp();
  const [ambientLabEnabled, setAmbientLabEnabled] = useState(true);
  const [highBitrateLabEnabled, setHighBitrateLabEnabled] = useState(true);

  const hubConfig: Record<
    HubSection,
    {
      title: string;
      description: string;
      icon: React.ComponentType<{ className?: string }>;
      categories: string[];
    }
  > = {
    premium: {
      title: `${BRAND_CONFIG.name} Premium`,
      description: 'Ad-free playback, background audio, and direct offline video downloads.',
      icon: PlaySquare,
      categories: ['Tech', 'Vlogs', 'Gaming', 'Coding'],
    },
    music: {
      title: `${BRAND_CONFIG.name} Music`,
      description: 'Curated electronic, acoustic, and sound design releases.',
      icon: Disc3,
      categories: ['Music'],
    },
    kids: {
      title: `${BRAND_CONFIG.name} Kids`,
      description: 'Science exploration, nature vlogs, and creative design stories.',
      icon: Smile,
      categories: ['Science', 'Vlogs', 'Design'],
    },
    labs: {
      title: `${BRAND_CONFIG.name} Labs`,
      description: 'Preview experimental player and creator studio capabilities.',
      icon: FlaskConical,
      categories: ['Coding', 'Tutorials'],
    },
  };

  const cfg = hubConfig[section];
  const Icon = cfg.icon;

  const filtered = useMemo(
    () => visiblePublicVideos.filter((v) => cfg.categories.includes(v.category)),
    [cfg.categories, visiblePublicVideos]
  );

  return (
    <div className="flex-1 min-w-0 px-4 sm:px-6 py-6 max-w-[1600px] mx-auto pb-16 space-y-6">
      <div className="rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#181818] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#FF0000]/15 text-[#FF0000] flex items-center justify-center shrink-0">
            <Icon className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#0F0F0F] dark:text-[#F1F1F1]">{cfg.title}</h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-0.5">
              {cfg.description}
            </p>
          </div>
        </div>

        {section === 'premium' && (
          <button
            type="button"
            onClick={() => navigateTo({ name: 'downloads' })}
            className="h-9 px-4 rounded-full bg-[#FF0000] text-white text-xs font-semibold hover:bg-[#CC0000] whitespace-nowrap shrink-0"
          >
            Open Offline Downloads
          </button>
        )}
      </div>

      {section === 'labs' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-neutral-200 dark:border-white/10 p-4 flex items-center justify-between gap-4 bg-white dark:bg-[#161616]">
            <div>
              <p className="text-sm font-semibold text-[#0F0F0F] dark:text-[#F1F1F1]">
                Cinema Ambient Theater Mode
              </p>
              <p className="text-xs text-neutral-500 mt-0.5">
                Expanded widescreen framing for immersive desktop playback
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setAmbientLabEnabled((p) => !p);
                showToast('Updated Labs preference');
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                ambientLabEnabled
                  ? 'bg-[#FF0000] text-white'
                  : 'bg-neutral-200 dark:bg-[#272727] text-neutral-600 dark:text-neutral-300'
              }`}
            >
              {ambientLabEnabled ? 'Enabled' : 'Disabled'}
            </button>
          </div>
          <div className="rounded-xl border border-neutral-200 dark:border-white/10 p-4 flex items-center justify-between gap-4 bg-white dark:bg-[#161616]">
            <div>
              <p className="text-sm font-semibold text-[#0F0F0F] dark:text-[#F1F1F1]">
                High-Bitrate Stream Priority
              </p>
              <p className="text-xs text-neutral-500 mt-0.5">
                Prefer highest available source bitrate inside the custom video player
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setHighBitrateLabEnabled((p) => !p);
                showToast('Updated Labs preference');
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                highBitrateLabEnabled
                  ? 'bg-[#FF0000] text-white'
                  : 'bg-neutral-200 dark:bg-[#272727] text-neutral-600 dark:text-neutral-300'
              }`}
            >
              {highBitrateLabEnabled ? 'Enabled' : 'Disabled'}
            </button>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="py-16 text-center max-w-md mx-auto">
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-5">
            No videos available in {cfg.title} yet.
          </p>
          {user ? (
            <button
              type="button"
              onClick={() => navigateTo({ name: 'studio', tab: 'upload' })}
              className="px-5 py-2 rounded-full bg-[#FF0000] text-white text-sm font-medium hover:bg-[#CC0000]"
            >
              Upload Video
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('Sign in to upload videos')}
              className="px-5 py-2 rounded-full border border-neutral-300 dark:border-white/20 text-[#065FD4] dark:text-[#3EA6FF] text-sm font-medium"
            >
              Sign in
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
          {filtered.map((v) => (
            <VideoCard key={v.id} video={v} />
          ))}
        </div>
      )}
    </div>
  );
};

export const SubscriptionsView: React.FC = () => {
  const {
    user,
    visiblePublicVideos,
    channelsById,
    subscriptions,
    toggleSubscribe,
    navigateTo,
  } = useApp();

  const [selectedChannelId, setSelectedChannelId] = useState<string>('all');

  const subscribedIds = useMemo(
    () => subscriptions.map((s) => s.channelId),
    [subscriptions]
  );

  const subVideos = useMemo(
    () =>
      visiblePublicVideos.filter((v) => {
        if (!subscribedIds.includes(v.authorId)) return false;
        if (selectedChannelId !== 'all' && v.authorId !== selectedChannelId) return false;
        return true;
      }),
    [selectedChannelId, subscribedIds, visiblePublicVideos]
  );

  if (!user) {
    return (
      <SignInPrompt
        title="Don't miss new videos"
        description="Sign in to see updates from your favorite channels."
        reason="Sign in to view your subscriptions"
        icon={TvMinimalPlay}
      />
    );
  }

  return (
    <div className="flex-1 min-w-0 px-4 sm:px-6 py-6 max-w-[1600px] mx-auto pb-16">
      <div className="flex items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-2.5">
          <TvMinimalPlay className="w-5 h-5 text-[#FF0000]" />
          <h1 className="text-xl font-bold text-[#0F0F0F] dark:text-[#F1F1F1]">
            Subscriptions
          </h1>
        </div>
      </div>

      {subscriptions.length === 0 ? (
        <div className="py-20 text-center">
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-4">
            You haven't subscribed to any channels yet.
          </p>
          <button
            type="button"
            onClick={() => navigateTo({ name: 'home' })}
            className="px-5 py-2 rounded-full bg-[#FF0000] text-white text-sm font-medium"
          >
            Browse Home Feed
          </button>
        </div>
      ) : (
        <>
          {/* Channel Filter Strip */}
          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-4 mb-6 border-b border-neutral-200 dark:border-white/10">
            <button
              type="button"
              onClick={() => setSelectedChannelId('all')}
              className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                selectedChannelId === 'all'
                  ? 'bg-[#0F0F0F] text-white dark:bg-[#F1F1F1] dark:text-[#0F0F0F]'
                  : 'bg-neutral-100 dark:bg-[#272727] text-[#0F0F0F] dark:text-[#F1F1F1]'
              }`}
            >
              All channels
            </button>
            {subscriptions.map((sub) => {
              const liveChannel = channelsById[sub.channelId];
              const subCount = liveChannel?.subscriberCount ?? 0;
              const chName = liveChannel?.name || sub.channelName;
              const chAvatar = liveChannel?.avatarUrl || sub.channelAvatar;
              return (
                <div
                  key={sub.id}
                  className={`flex items-center gap-2.5 px-3 py-1.5 rounded-xl border transition-colors shrink-0 ${
                    selectedChannelId === sub.channelId
                      ? 'border-[#FF0000] bg-[#FF0000]/10'
                      : 'border-neutral-200 dark:border-white/10 bg-white dark:bg-[#181818]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedChannelId(sub.channelId)}
                    className="flex items-center gap-2 text-left"
                  >
                    <ChannelAvatar src={chAvatar} name={chName} sizeClass="w-7 h-7" />
                    <div className="pr-1">
                      <p className="text-xs font-semibold text-[#0F0F0F] dark:text-[#F1F1F1]">
                        {chName}
                      </p>
                      <p className="text-[11px] text-neutral-500 tabular-nums">
                        {formatSubscribers(subCount)}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleSubscribe(sub.channelId, chName, chAvatar)}
                    className="text-[11px] text-neutral-500 hover:text-[#FF0000] px-1.5 py-0.5 rounded"
                    title="Unsubscribe"
                  >
                    Unsubscribe
                  </button>
                </div>
              );
            })}
          </div>

          {subVideos.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-sm text-neutral-500 dark:text-neutral-400">
                No public videos from {selectedChannelId === 'all' ? 'your subscribed channels' : 'this channel'} yet.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
              {subVideos.map((v) => (
                <VideoCard key={v.id} video={v} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export const HistoryView: React.FC = () => {
  const { user, videos, watchHistory, clearWatchHistory, navigateTo } = useApp();

  const historyEntries = useMemo(() => {
    return watchHistory
      .map((entry) => ({
        ...entry,
        video: videos.find((v) => v.id === entry.videoId),
      }))
      .filter(
        (
          e
        ): e is {
          userId: string;
          videoId: string;
          watchedAt: string;
          progressSeconds: number;
          video: NonNullable<typeof e.video>;
        } => Boolean(e.video)
      );
  }, [watchHistory, videos]);

  if (!user) {
    return (
      <SignInPrompt
        title="Keep track of what you watch"
        description="Watch history isn't viewable when signed out."
        reason="Sign in to view your watch history"
        icon={History}
      />
    );
  }

  return (
    <div className="flex-1 min-w-0 px-4 sm:px-6 py-6 max-w-[1440px] mx-auto pb-16">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-neutral-200 dark:border-white/10">
        <div className="flex items-center gap-2.5">
          <History className="w-5 h-5 text-[#FF0000]" />
          <h1 className="text-xl font-bold text-[#0F0F0F] dark:text-[#F1F1F1]">Watch history</h1>
        </div>
        {historyEntries.length > 0 && (
          <button
            type="button"
            onClick={() => void clearWatchHistory()}
            className="h-9 px-4 rounded-full bg-neutral-100 dark:bg-[#272727] hover:bg-neutral-200 dark:hover:bg-[#3A3A3A] text-xs font-semibold flex items-center gap-2"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear all watch history
          </button>
        )}
      </div>

      {historyEntries.length === 0 ? (
        <div className="py-20 text-center">
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-4">
            Your watch history is empty.
          </p>
          <button
            type="button"
            onClick={() => navigateTo({ name: 'home' })}
            className="px-5 py-2 rounded-full bg-[#FF0000] text-white text-sm font-medium"
          >
            Explore Videos
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
          {historyEntries.map(({ video, watchedAt }) => (
            <div key={video.id} className="space-y-1">
              <VideoCard video={video} />
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 pl-12">
                Watched {formatRelativeTime(watchedAt)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const PlaylistsView: React.FC<{ initialPlaylistId?: string }> = ({ initialPlaylistId }) => {
  const {
    user,
    videos,
    playlists,
    createPlaylist,
    removePlaylist,
    toggleVideoInPlaylist,
    navigateTo,
  } = useApp();

  const [selectedId, setSelectedId] = useState<string>(
    initialPlaylistId || playlists[0]?.id || ''
  );
  const [newTitle, setNewTitle] = useState('');

  React.useEffect(() => {
    if (initialPlaylistId) {
      setSelectedId(initialPlaylistId);
    }
  }, [initialPlaylistId]);

  const activePlaylist =
    playlists.find((p) => p.id === selectedId) || playlists[0];

  const playlistVideos = useMemo(() => {
    if (!activePlaylist) return [];
    return activePlaylist.videoIds
      .map((id) => videos.find((v) => v.id === id))
      .filter((v): v is NonNullable<typeof v> => Boolean(v));
  }, [activePlaylist, videos]);

  if (!user) {
    return (
      <SignInPrompt
        title="Save and organize videos"
        description="Sign in to create custom playlists and access Watch later."
        reason="Sign in to view your playlists"
        icon={ListVideo}
      />
    );
  }

  return (
    <div className="flex-1 min-w-0 px-4 sm:px-6 py-6 max-w-[1440px] mx-auto pb-16">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-neutral-200 dark:border-white/10">
        <div className="flex items-center gap-2.5">
          <ListVideo className="w-5 h-5 text-[#FF0000]" />
          <h1 className="text-xl font-bold text-[#0F0F0F] dark:text-[#F1F1F1]">Playlists</h1>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!newTitle.trim()) return;
            const id = await createPlaylist(newTitle, '');
            if (id) setSelectedId(id);
            setNewTitle('');
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="New playlist title..."
            className="h-9 px-3 rounded-lg bg-neutral-100 dark:bg-[#1E1E1E] border border-neutral-300 dark:border-[#333333] text-sm focus:outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            disabled={!newTitle.trim()}
            className="h-9 px-4 rounded-full bg-[#FF0000] text-white text-xs font-semibold hover:bg-[#CC0000] disabled:opacity-40 flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            New Playlist
          </button>
        </form>
      </div>

      {/* Playlist Selector Cards */}
      <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-4 mb-6">
        {playlists.map((pl) => {
          const active = activePlaylist?.id === pl.id;
          return (
            <button
              key={pl.id}
              type="button"
              onClick={() => setSelectedId(pl.id)}
              className={`px-4 py-2.5 rounded-xl border text-left transition-colors shrink-0 ${
                active
                  ? 'border-[#FF0000] bg-[#FF0000]/10 text-[#0F0F0F] dark:text-white'
                  : 'border-neutral-200 dark:border-white/10 bg-white dark:bg-[#181818] text-neutral-700 dark:text-neutral-300'
              }`}
            >
              <p className="text-sm font-semibold">{pl.title}</p>
              <p className="text-xs text-neutral-500 tabular-nums mt-0.5">
                {pl.videoIds.length} {pl.videoIds.length === 1 ? 'video' : 'videos'} ·{' '}
                <span className="capitalize">{pl.visibility}</span>
              </p>
            </button>
          );
        })}
      </div>

      {activePlaylist && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-[#0F0F0F] dark:text-[#F1F1F1]">
                {activePlaylist.title}
              </h2>
              {activePlaylist.description && (
                <p className="text-xs text-neutral-500 mt-0.5">{activePlaylist.description}</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              {playlistVideos[0] && (
                <button
                  type="button"
                  onClick={() => navigateTo({ name: 'watch', videoId: playlistVideos[0].id })}
                  className="h-9 px-4 rounded-full bg-[#0F0F0F] dark:bg-[#F1F1F1] text-white dark:text-[#0F0F0F] text-xs font-semibold flex items-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Play all
                </button>
              )}
              {activePlaylist.id !== 'pl-watch-later' && (
                <button
                  type="button"
                  onClick={() => void removePlaylist(activePlaylist.id)}
                  className="h-9 px-3.5 rounded-full bg-neutral-100 dark:bg-[#272727] hover:text-[#FF0000] text-xs font-medium flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete playlist
                </button>
              )}
            </div>
          </div>

          {playlistVideos.length === 0 ? (
            <div className="py-16 text-center rounded-2xl border border-dashed border-neutral-300 dark:border-white/15">
              <p className="text-sm text-neutral-500">
                No videos saved in "{activePlaylist.title}" yet. Click "Save" on any video to add it here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
              {playlistVideos.map((v) => (
                <div key={v.id} className="space-y-2">
                  <VideoCard video={v} />
                  <button
                    type="button"
                    onClick={() => void toggleVideoInPlaylist(activePlaylist.id, v.id)}
                    className="text-xs text-neutral-500 hover:text-[#FF0000] pl-12"
                  >
                    Remove from playlist
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const LikedVideosView: React.FC = () => {
  const { user, videos, navigateTo } = useApp();

  const likedVideos = useMemo(() => {
    if (!user) return [];
    return videos.filter((v) => v.likes.includes(user.uid));
  }, [user, videos]);

  if (!user) {
    return (
      <SignInPrompt
        title="Liked videos"
        description="Sign in to view all the videos you have liked."
        reason="Sign in to view your liked videos"
        icon={ThumbsUp}
      />
    );
  }

  return (
    <div className="flex-1 min-w-0 px-4 sm:px-6 py-6 max-w-[1440px] mx-auto pb-16">
      <div className="flex items-center gap-2.5 mb-6 pb-4 border-b border-neutral-200 dark:border-white/10">
        <ThumbsUp className="w-5 h-5 text-[#FF0000]" />
        <h1 className="text-xl font-bold text-[#0F0F0F] dark:text-[#F1F1F1]">
          Liked videos ({likedVideos.length})
        </h1>
      </div>

      {likedVideos.length === 0 ? (
        <div className="py-20 text-center">
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-4">
            Videos you like will appear here.
          </p>
          <button
            type="button"
            onClick={() => navigateTo({ name: 'home' })}
            className="px-5 py-2 rounded-full bg-[#FF0000] text-white text-sm font-medium"
          >
            Discover Videos
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
          {likedVideos.map((v) => (
            <VideoCard key={v.id} video={v} />
          ))}
        </div>
      )}
    </div>
  );
};
