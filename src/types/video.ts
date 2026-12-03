export type VideoVisibility = 'public' | 'unlisted' | 'private';
export type VideoType = 'video' | 'short';
export type ThemeMode = 'dark' | 'light';

export interface UserChannel {
  uid: string;
  name: string;
  handle: string;
  avatarUrl: string;
  subscriberCount: number;
  createdAt: string;
}

export interface Video {
  id: string;
  title: string;
  description: string;
  category: string;
  videoUrl: string;
  thumbnailUrl: string;
  type: VideoType;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  views: number;
  likes: string[];
  dislikes: string[];
  tags: string[];
  duration: number;
  visibility: VideoVisibility;
  createdAt: string;
}

export interface VideoComment {
  id: string;
  videoId: string;
  text: string;
  userId: string;
  userName: string;
  userAvatar: string;
  likes: string[];
  parentId?: string;
  createdAt: string;
}

export interface Subscription {
  id: string;
  subscriberId: string;
  channelId: string;
  channelName: string;
  channelAvatar: string;
  createdAt: string;
}

export interface Playlist {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  videoIds: string[];
  createdAt: string;
  visibility: VideoVisibility;
}

export interface WatchHistoryEntry {
  userId: string;
  videoId: string;
  watchedAt: string;
  progressSeconds: number;
}

export interface NotificationItem {
  id: string;
  title: string;
  videoId?: string;
  channelAvatar: string;
  thumbnailUrl?: string;
  createdAt: string;
  read: boolean;
}

export type ExploreTopic =
  | 'music'
  | 'movies'
  | 'live'
  | 'gaming'
  | 'podcasts'
  | 'playables'
  | 'memberships';

export type HubSection = 'premium' | 'music' | 'kids' | 'labs';

export type AppView =
  | { name: 'home' }
  | { name: 'watch'; videoId: string }
  | { name: 'shorts'; shortId?: string }
  | { name: 'studio'; tab?: 'content' | 'upload' | 'analytics' }
  | { name: 'channel'; channelId?: string }
  | { name: 'subscriptions' }
  | { name: 'history' }
  | { name: 'playlists'; playlistId?: string }
  | { name: 'liked' }
  | { name: 'downloads' }
  | { name: 'explore'; topic: ExploreTopic }
  | { name: 'hub'; section: HubSection };
