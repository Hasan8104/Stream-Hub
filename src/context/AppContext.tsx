import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { User, onAuthStateChanged, signOut } from 'firebase/auth';
import {
  Timestamp,
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
  isFirebaseConfigured,
  storage,
  testFirestoreConnection,
} from '../lib/firebase';
import {
  loadBannerDismissed,
  loadDownloadedIdsFromStorage,
  loadThemeFromStorage,
  saveBannerDismissed,
  saveDownloadedIdsToStorage,
  saveThemeToStorage,
} from '../services/storage';
import {
  AppView,
  NotificationItem,
  Playlist,
  Subscription,
  ThemeMode,
  UserChannel,
  Video,
  VideoComment,
  VideoType,
  VideoVisibility,
  WatchHistoryEntry,
} from '../types/video';
import { downloadVideoFile } from '../utils/videoDownloader';

export interface UploadVideoPayload {
  title: string;
  description: string;
  category: string;
  tags: string[];
  visibility: VideoVisibility;
  type: VideoType;
  duration: number;
  videoFile?: File;
  directVideoUrl?: string;
  thumbnailFile?: File | Blob;
  onProgress?: (percent: number) => void;
}

interface AppContextValue {
  view: AppView;
  navigateTo: (next: AppView) => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  user: User | null;
  authReady: boolean;
  userChannel: UserChannel | null;
  channelsById: Record<string, UserChannel>;
  videos: Video[];
  videosLoading: boolean;
  visiblePublicVideos: Video[];
  subscriptions: Subscription[];
  playlists: Playlist[];
  watchHistory: WatchHistoryEntry[];
  downloadedVideoIds: string[];
  notifications: NotificationItem[];
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedCategory: string;
  setSelectedCategory: (cat: string) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: React.Dispatch<React.SetStateAction<boolean>>;
  mobileDrawerOpen: boolean;
  setMobileDrawerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  authModalOpen: boolean;
  authModalReason: string | null;
  openAuthModal: (reason?: string) => void;
  closeAuthModal: () => void;
  signOutUser: () => Promise<void>;
  setupBannerVisible: boolean;
  dismissSetupBanner: () => void;
  downloadingProgress: Record<string, number>;
  downloadVideo: (videoId: string) => Promise<void>;
  removeDownloadedVideo: (videoId: string) => void;
  toggleLikeVideo: (videoId: string) => Promise<void>;
  toggleDislikeVideo: (videoId: string) => Promise<void>;
  toggleSubscribe: (channelId: string, channelName: string, channelAvatar: string) => Promise<void>;
  recordWatch: (videoId: string, progressSeconds?: number, countView?: boolean) => Promise<void>;
  clearWatchHistory: () => Promise<void>;
  subscribeToVideoComments: (
    videoId: string,
    onData: (items: VideoComment[]) => void
  ) => () => void;
  addComment: (videoId: string, text: string, parentId?: string) => Promise<void>;
  toggleLikeComment: (videoId: string, commentId: string, currentLikes: string[]) => Promise<void>;
  deleteComment: (videoId: string, commentId: string) => Promise<void>;
  toggleVideoInPlaylist: (playlistId: string, videoId: string) => Promise<void>;
  createPlaylist: (title: string, description: string, initialVideoId?: string) => Promise<string | null>;
  removePlaylist: (playlistId: string) => Promise<void>;
  uploadThumbnail: (file: File | Blob) => Promise<string>;
  uploadVideo: (payload: UploadVideoPayload) => Promise<Video>;
  updateVideo: (
    videoId: string,
    patch: Partial<
      Pick<Video, 'title' | 'description' | 'thumbnailUrl' | 'category' | 'visibility' | 'tags'>
    >
  ) => Promise<void>;
  deleteVideo: (videoId: string) => Promise<void>;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function tsToIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof (val as { toDate?: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function buildHandle(displayName: string, email: string | null, uid: string): string {
  const base = (displayName || email?.split('@')[0] || uid.slice(0, 8))
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '');
  return `@${base.slice(0, 24) || 'creator'}`;
}

function parseViewFromPath(pathname: string): AppView {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean.startsWith('/watch/')) {
    const videoId = decodeURIComponent(clean.slice('/watch/'.length));
    if (videoId) return { name: 'watch', videoId };
  }
  if (clean === '/shorts' || clean.startsWith('/shorts/')) {
    const shortId = clean.startsWith('/shorts/')
      ? decodeURIComponent(clean.slice('/shorts/'.length))
      : undefined;
    return { name: 'shorts', shortId };
  }
  if (clean === '/studio' || clean.startsWith('/studio/')) {
    const tabRaw = clean.slice('/studio/'.length);
    const tab =
      tabRaw === 'upload' || tabRaw === 'analytics' || tabRaw === 'content'
        ? tabRaw
        : 'content';
    return { name: 'studio', tab };
  }
  if (clean === '/channel' || clean.startsWith('/channel/')) {
    const channelId = clean.startsWith('/channel/')
      ? decodeURIComponent(clean.slice('/channel/'.length))
      : undefined;
    return { name: 'channel', channelId };
  }
  if (clean === '/subscriptions') return { name: 'subscriptions' };
  if (clean === '/history') return { name: 'history' };
  if (clean === '/playlists') return { name: 'playlists' };
  if (clean.startsWith('/playlists/')) {
    return { name: 'playlists', playlistId: decodeURIComponent(clean.slice('/playlists/'.length)) };
  }
  if (clean === '/liked') return { name: 'liked' };
  if (clean === '/downloads') return { name: 'downloads' };
  if (clean.startsWith('/explore/')) {
    const topic = clean.slice('/explore/'.length) as AppView extends { topic: infer T } ? T : never;
    const valid = ['music', 'movies', 'live', 'gaming', 'podcasts', 'playables', 'memberships'];
    return { name: 'explore', topic: valid.includes(topic) ? topic : 'music' };
  }
  if (clean.startsWith('/hub/')) {
    const section = clean.slice('/hub/'.length) as AppView extends { section: infer S } ? S : never;
    const valid = ['premium', 'music', 'kids', 'labs'];
    return { name: 'hub', section: valid.includes(section) ? section : 'premium' };
  }
  return { name: 'home' };
}

function viewToPath(view: AppView): string {
  switch (view.name) {
    case 'home':
      return '/';
    case 'watch':
      return `/watch/${encodeURIComponent(view.videoId)}`;
    case 'shorts':
      return view.shortId ? `/shorts/${encodeURIComponent(view.shortId)}` : '/shorts';
    case 'studio':
      return view.tab && view.tab !== 'content' ? `/studio/${view.tab}` : '/studio';
    case 'channel':
      return view.channelId ? `/channel/${encodeURIComponent(view.channelId)}` : '/channel';
    case 'subscriptions':
      return '/subscriptions';
    case 'history':
      return '/history';
    case 'playlists':
      return view.playlistId ? `/playlists/${encodeURIComponent(view.playlistId)}` : '/playlists';
    case 'liked':
      return '/liked';
    case 'downloads':
      return '/downloads';
    case 'explore':
      return `/explore/${view.topic}`;
    case 'hub':
      return `/hub/${view.section}`;
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [view, setView] = useState<AppView>(() => parseViewFromPath(window.location.pathname));
  const [theme, setTheme] = useState<ThemeMode>(() => loadThemeFromStorage());
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [userChannel, setUserChannel] = useState<UserChannel | null>(null);
  const [channelsById, setChannelsById] = useState<Record<string, UserChannel>>({});

  const [publicVideos, setPublicVideos] = useState<Video[]>([]);
  const [myVideos, setMyVideos] = useState<Video[]>([]);
  const [videosLoading, setVideosLoading] = useState(isFirebaseConfigured);

  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [watchHistory, setWatchHistory] = useState<WatchHistoryEntry[]>([]);
  const [downloadedVideoIds, setDownloadedVideoIds] = useState<string[]>(() =>
    loadDownloadedIdsFromStorage()
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalReason, setAuthModalReason] = useState<string | null>(null);
  const [setupBannerVisible, setSetupBannerVisible] = useState(
    () => !isFirebaseConfigured && !loadBannerDismissed()
  );
  const [downloadingProgress, setDownloadingProgress] = useState<Record<string, number>>({});
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveThemeToStorage(theme);
  }, [theme]);

  useEffect(() => {
    const onPopState = () => {
      setView(parseViewFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    saveDownloadedIdsToStorage(downloadedVideoIds);
  }, [downloadedVideoIds]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  const openAuthModal = useCallback((reason?: string) => {
    setAuthModalReason(reason || null);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setAuthModalReason(null);
  }, []);

  const dismissSetupBanner = useCallback(() => {
    setSetupBannerVisible(false);
    saveBannerDismissed();
  }, []);

  // Test Firestore connection on initial mount
  useEffect(() => {
    if (isFirebaseConfigured) {
      void testFirestoreConnection();
    }
  }, []);

  // Ensure user channel & default Watch Later playlist exist when signed in
  const ensureUserChannelDoc = useCallback(async (firebaseUser: User): Promise<UserChannel | null> => {
    if (!db) return null;
    const userRef = doc(db, 'users', firebaseUser.uid);
    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const d = snap.data();
        return {
          uid: d.uid,
          name: d.name,
          handle: d.handle,
          avatarUrl: d.avatarUrl,
          subscriberCount: d.subscriberCount || 0,
          createdAt: tsToIso(d.createdAt),
        };
      }
      const displayName =
        firebaseUser.displayName?.trim() ||
        firebaseUser.email?.split('@')[0] ||
        'Creator';
      const handle = buildHandle(displayName, firebaseUser.email, firebaseUser.uid);
      const avatarUrl = firebaseUser.photoURL || '';
      await setDoc(userRef, {
        uid: firebaseUser.uid,
        name: displayName.slice(0, 80),
        handle,
        avatarUrl,
        subscriberCount: 0,
        createdAt: serverTimestamp(),
      });

      // Ensure Watch Later playlist exists
      const watchLaterRef = doc(db, 'users', firebaseUser.uid, 'playlists', 'pl-watch-later');
      const wlSnap = await getDoc(watchLaterRef);
      if (!wlSnap.exists()) {
        await setDoc(watchLaterRef, {
          ownerId: firebaseUser.uid,
          title: 'Watch later',
          description: 'Videos you saved to watch later',
          videoIds: [],
          visibility: 'private',
          createdAt: serverTimestamp(),
        });
      }

      return {
        uid: firebaseUser.uid,
        name: displayName.slice(0, 80),
        handle,
        avatarUrl,
        subscriberCount: 0,
        createdAt: new Date().toISOString(),
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${firebaseUser.uid}`);
    }
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    if (!auth) {
      setAuthReady(true);
      return;
    }
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const channel = await ensureUserChannelDoc(firebaseUser);
          setUserChannel(channel);
        } catch {
          setUserChannel(null);
        }
      } else {
        setUserChannel(null);
        setMyVideos([]);
        setSubscriptions([]);
        setPlaylists([]);
        setWatchHistory([]);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, [ensureUserChannelDoc]);

  // Listen to referenced creator channel profiles individually by UID (uses get, never unrestricted list)
  const referencedChannelIds = useMemo(() => {
    const ids = new Set<string>();
    publicVideos.forEach((v) => {
      if (v.authorId) ids.add(v.authorId);
    });
    myVideos.forEach((v) => {
      if (v.authorId) ids.add(v.authorId);
    });
    subscriptions.forEach((s) => {
      if (s.channelId) ids.add(s.channelId);
    });
    if (user?.uid) ids.add(user.uid);
    if (view.name === 'channel' && view.channelId) ids.add(view.channelId);
    return Array.from(ids).sort();
  }, [myVideos, publicVideos, subscriptions, user?.uid, view]);

  useEffect(() => {
    if (!db || referencedChannelIds.length === 0) return;
    const firestore = db;
    const unsubs = referencedChannelIds.map((channelUid) =>
      onSnapshot(
        doc(firestore, 'users', channelUid),
        (snap) => {
          if (!snap.exists()) return;
          const data = snap.data();
          const profile: UserChannel = {
            uid: data.uid || snap.id,
            name: data.name || 'Creator',
            handle: data.handle || '@creator',
            avatarUrl: data.avatarUrl || '',
            subscriberCount: Number(data.subscriberCount || 0),
            createdAt: tsToIso(data.createdAt),
          };
          setChannelsById((prev) => ({ ...prev, [snap.id]: profile }));
        },
        (err) => {
          handleFirestoreError(err, OperationType.GET, `users/${channelUid}`);
        }
      )
    );
    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [referencedChannelIds]);

  // Listen to public videos
  useEffect(() => {
    if (!db) {
      setVideosLoading(false);
      return;
    }
    const q = query(collection(db, 'videos'), where('visibility', '==', 'public'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: Video[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: data.title || '',
            description: data.description || '',
            category: data.category || 'Tech',
            videoUrl: data.videoUrl || '',
            thumbnailUrl: data.thumbnailUrl || '',
            type: data.type === 'short' ? 'short' : 'video',
            authorId: data.authorId || '',
            authorName: data.authorName || 'Creator',
            authorAvatar: data.authorAvatar || '',
            views: Number(data.views || 0),
            likes: Array.isArray(data.likes) ? data.likes : [],
            dislikes: Array.isArray(data.dislikes) ? data.dislikes : [],
            tags: Array.isArray(data.tags) ? data.tags : [],
            duration: Number(data.duration || 0),
            visibility: data.visibility || 'public',
            createdAt: tsToIso(data.createdAt),
          };
        });
        setPublicVideos(list);
        setVideosLoading(false);
      },
      (err) => {
        setVideosLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'videos');
      }
    );
    return () => unsub();
  }, []);

  // Listen to authenticated user's own videos (includes private & unlisted), subscriptions, playlists, history
  useEffect(() => {
    if (!db || !user) return;

    const myVideosQuery = query(collection(db, 'videos'), where('authorId', '==', user.uid));
    const unsubMyVideos = onSnapshot(
      myVideosQuery,
      (snap) => {
        const list: Video[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: data.title || '',
            description: data.description || '',
            category: data.category || 'Tech',
            videoUrl: data.videoUrl || '',
            thumbnailUrl: data.thumbnailUrl || '',
            type: data.type === 'short' ? 'short' : 'video',
            authorId: data.authorId || '',
            authorName: data.authorName || 'Creator',
            authorAvatar: data.authorAvatar || '',
            views: Number(data.views || 0),
            likes: Array.isArray(data.likes) ? data.likes : [],
            dislikes: Array.isArray(data.dislikes) ? data.dislikes : [],
            tags: Array.isArray(data.tags) ? data.tags : [],
            duration: Number(data.duration || 0),
            visibility: data.visibility || 'public',
            createdAt: tsToIso(data.createdAt),
          };
        });
        setMyVideos(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'videos');
      }
    );

    const subsQuery = query(collection(db, 'subscriptions'), where('subscriberId', '==', user.uid));
    const unsubSubs = onSnapshot(
      subsQuery,
      (snap) => {
        const list: Subscription[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            subscriberId: data.subscriberId,
            channelId: data.channelId,
            channelName: data.channelName,
            channelAvatar: data.channelAvatar || '',
            createdAt: tsToIso(data.createdAt),
          };
        });
        setSubscriptions(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'subscriptions');
      }
    );

    const playlistsQuery = query(
      collection(db, 'users', user.uid, 'playlists'),
      where('ownerId', '==', user.uid)
    );
    const unsubPlaylists = onSnapshot(
      playlistsQuery,
      (snap) => {
        const list: Playlist[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: data.ownerId,
            title: data.title,
            description: data.description || '',
            videoIds: Array.isArray(data.videoIds) ? data.videoIds : [],
            visibility: data.visibility || 'private',
            createdAt: tsToIso(data.createdAt),
          };
        });
        setPlaylists(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, `users/${user.uid}/playlists`);
      }
    );

    const historyQuery = query(
      collection(db, 'users', user.uid, 'history'),
      where('userId', '==', user.uid)
    );
    const unsubHistory = onSnapshot(
      historyQuery,
      (snap) => {
        const list: WatchHistoryEntry[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              userId: data.userId,
              videoId: data.videoId,
              progressSeconds: Number(data.progressSeconds || 0),
              watchedAt: tsToIso(data.watchedAt),
            };
          })
          .sort((a, b) => new Date(b.watchedAt).getTime() - new Date(a.watchedAt).getTime());
        setWatchHistory(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, `users/${user.uid}/history`);
      }
    );

    return () => {
      unsubMyVideos();
      unsubSubs();
      unsubPlaylists();
      unsubHistory();
    };
  }, [user]);

  const videos = useMemo(() => {
    const map = new Map<string, Video>();
    publicVideos.forEach((v) => map.set(v.id, v));
    myVideos.forEach((v) => map.set(v.id, v));
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [myVideos, publicVideos]);

  const visiblePublicVideos = useMemo(
    () =>
      [...publicVideos].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
    [publicVideos]
  );

  const navigateTo = useCallback((next: AppView) => {
    setView(next);
    setMobileDrawerOpen(false);
    const targetPath = viewToPath(next);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const signOutUser = useCallback(async () => {
    if (!auth) return;
    await signOut(auth);
    showToast('Signed out');
  }, [showToast]);

  const toggleLikeVideo = useCallback(
    async (videoId: string) => {
      if (!user) {
        openAuthModal('Sign in to like videos');
        return;
      }
      if (!db) return;
      const target = videos.find((v) => v.id === videoId);
      if (!target) return;
      const wasLiked = target.likes.includes(user.uid);
      const videoRef = doc(db, 'videos', videoId);
      try {
        await updateDoc(videoRef, {
          likes: wasLiked ? arrayRemove(user.uid) : arrayUnion(user.uid),
          dislikes: arrayRemove(user.uid),
        });
        if (!wasLiked) showToast('Added to Liked videos');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `videos/${videoId}`);
      }
    },
    [openAuthModal, showToast, user, videos]
  );

  const toggleDislikeVideo = useCallback(
    async (videoId: string) => {
      if (!user) {
        openAuthModal('Sign in to dislike videos');
        return;
      }
      if (!db) return;
      const target = videos.find((v) => v.id === videoId);
      if (!target) return;
      const wasDisliked = target.dislikes.includes(user.uid);
      const videoRef = doc(db, 'videos', videoId);
      try {
        await updateDoc(videoRef, {
          dislikes: wasDisliked ? arrayRemove(user.uid) : arrayUnion(user.uid),
          likes: arrayRemove(user.uid),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `videos/${videoId}`);
      }
    },
    [openAuthModal, user, videos]
  );

  const toggleSubscribe = useCallback(
    async (channelId: string, channelName: string, channelAvatar: string) => {
      if (!user) {
        openAuthModal('Sign in to subscribe to this channel');
        return;
      }
      if (!db) return;
      if (channelId === user.uid) {
        showToast("You can't subscribe to your own channel");
        return;
      }

      const subId = `${user.uid}_${channelId}`;
      const subRef = doc(db, 'subscriptions', subId);
      const channelRef = doc(db, 'users', channelId);
      const isSubscribed = subscriptions.some((s) => s.channelId === channelId);

      try {
        const batch = writeBatch(db);
        if (isSubscribed) {
          batch.delete(subRef);
          batch.update(channelRef, { subscriberCount: increment(-1) });
        } else {
          batch.set(subRef, {
            subscriberId: user.uid,
            channelId,
            channelName: channelName.slice(0, 80),
            channelAvatar: channelAvatar.slice(0, 2048),
            createdAt: serverTimestamp(),
          });
          batch.update(channelRef, { subscriberCount: increment(1) });
        }
        await batch.commit();
        showToast(isSubscribed ? `Unsubscribed from ${channelName}` : `Subscribed to ${channelName}`);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `subscriptions/${subId}`);
      }
    },
    [openAuthModal, showToast, subscriptions, user]
  );

  const recordWatch = useCallback(
    async (videoId: string, progressSeconds = 0, countView = false) => {
      if (!db || !user) return;
      if (countView) {
        try {
          await updateDoc(doc(db, 'videos', videoId), { views: increment(1) });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `videos/${videoId}`);
        }
      }
      try {
        await setDoc(
          doc(db, 'users', user.uid, 'history', videoId),
          {
            userId: user.uid,
            videoId,
            progressSeconds: Math.max(0, Math.floor(progressSeconds)),
            watchedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/history/${videoId}`);
      }
    },
    [user]
  );

  const clearWatchHistory = useCallback(async () => {
    if (!db || !user) return;
    const firestore = db;
    const currentUser = user;
    try {
      const batch = writeBatch(firestore);
      watchHistory.forEach((h) => {
        batch.delete(doc(firestore, 'users', currentUser.uid, 'history', h.videoId));
      });
      await batch.commit();
      showToast('Watch history cleared');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${currentUser.uid}/history`);
    }
  }, [showToast, user, watchHistory]);

  const subscribeToVideoComments = useCallback(
    (videoId: string, onData: (items: VideoComment[]) => void) => {
      if (!db) {
        onData([]);
        return () => {};
      }
      const commentsQuery = query(
        collection(db, 'videos', videoId, 'comments'),
        where('videoId', '==', videoId)
      );
      return onSnapshot(
        commentsQuery,
        (snap) => {
          const list: VideoComment[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              videoId,
              text: data.text || '',
              userId: data.userId || '',
              userName: data.userName || 'Viewer',
              userAvatar: data.userAvatar || '',
              likes: Array.isArray(data.likes) ? data.likes : [],
              parentId: data.parentId || undefined,
              createdAt: tsToIso(data.createdAt),
            };
          });
          onData(list);
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, `videos/${videoId}/comments`);
        }
      );
    },
    []
  );

  const addComment = useCallback(
    async (videoId: string, text: string, parentId?: string) => {
      if (!user) {
        openAuthModal('Sign in to post a comment');
        return;
      }
      if (!db) return;
      const trimmed = text.trim();
      if (!trimmed) return;
      const activeChannel = userChannel || (await ensureUserChannelDoc(user));
      try {
        const payload: Record<string, unknown> = {
          videoId,
          text: trimmed.slice(0, 2000),
          userId: user.uid,
          userName: (activeChannel?.name || user.displayName || 'Creator').slice(0, 80),
          userAvatar: (activeChannel?.avatarUrl || user.photoURL || '').slice(0, 2048),
          likes: [],
          createdAt: serverTimestamp(),
        };
        if (parentId) {
          payload.parentId = parentId;
        }
        await addDoc(collection(db, 'videos', videoId, 'comments'), payload);
        showToast(parentId ? 'Reply added' : 'Comment posted');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `videos/${videoId}/comments`);
      }
    },
    [ensureUserChannelDoc, openAuthModal, showToast, user, userChannel]
  );

  const toggleLikeComment = useCallback(
    async (videoId: string, commentId: string, currentLikes: string[]) => {
      if (!user) {
        openAuthModal('Sign in to like comments');
        return;
      }
      if (!db) return;
      const wasLiked = currentLikes.includes(user.uid);
      try {
        await updateDoc(doc(db, 'videos', videoId, 'comments', commentId), {
          likes: wasLiked ? arrayRemove(user.uid) : arrayUnion(user.uid),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `videos/${videoId}/comments/${commentId}`);
      }
    },
    [openAuthModal, user]
  );

  const deleteComment = useCallback(
    async (videoId: string, commentId: string) => {
      if (!user || !db) return;
      try {
        await deleteDoc(doc(db, 'videos', videoId, 'comments', commentId));
        showToast('Comment deleted');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `videos/${videoId}/comments/${commentId}`);
      }
    },
    [showToast, user]
  );

  const toggleVideoInPlaylist = useCallback(
    async (playlistId: string, videoId: string) => {
      if (!user) {
        openAuthModal('Sign in to save videos to playlists');
        return;
      }
      if (!db) return;
      const pl = playlists.find((p) => p.id === playlistId);
      if (!pl) return;
      const exists = pl.videoIds.includes(videoId);
      try {
        await updateDoc(doc(db, 'users', user.uid, 'playlists', playlistId), {
          videoIds: exists ? arrayRemove(videoId) : arrayUnion(videoId),
        });
        showToast(exists ? `Removed from ${pl.title}` : `Saved to ${pl.title}`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/playlists/${playlistId}`);
      }
    },
    [openAuthModal, playlists, showToast, user]
  );

  const createPlaylist = useCallback(
    async (title: string, description: string, initialVideoId?: string): Promise<string | null> => {
      if (!user) {
        openAuthModal('Sign in to create playlists');
        return null;
      }
      if (!db) return null;
      try {
        const docRef = await addDoc(collection(db, 'users', user.uid, 'playlists'), {
          ownerId: user.uid,
          title: (title.trim() || 'Untitled Playlist').slice(0, 100),
          description: description.trim().slice(0, 500),
          videoIds: initialVideoId ? [initialVideoId] : [],
          visibility: 'private',
          createdAt: serverTimestamp(),
        });
        showToast(`Created playlist "${title.trim()}"`);
        return docRef.id;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/playlists`);
      }
    },
    [openAuthModal, showToast, user]
  );

  const removePlaylist = useCallback(
    async (playlistId: string) => {
      if (!user || !db) return;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'playlists', playlistId));
        showToast('Playlist deleted');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/playlists/${playlistId}`);
      }
    },
    [showToast, user]
  );

  const uploadToFirebaseStorage = (
    path: string,
    file: File | Blob,
    onProgress?: (pct: number) => void
  ): Promise<string> => {
    if (!storage) {
      return Promise.reject(new Error('Firebase Storage is not configured'));
    }
    const storageRef = ref(storage, path);
    const task = uploadBytesResumable(storageRef, file);
    return new Promise((resolve, reject) => {
      task.on(
        'state_changed',
        (snapshot) => {
          if (snapshot.totalBytes > 0) {
            const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
            onProgress?.(pct);
          }
        },
        (error) => reject(error),
        async () => {
          try {
            const url = await getDownloadURL(task.snapshot.ref);
            resolve(url);
          } catch (err) {
            reject(err);
          }
        }
      );
    });
  };

  const uploadThumbnail = useCallback(
    async (file: File | Blob): Promise<string> => {
      if (!user) {
        openAuthModal('Sign in to upload a thumbnail');
        throw new Error('Authentication required');
      }
      const rawName = file instanceof File ? file.name : 'thumbnail.jpg';
      const safeThumb = rawName.replace(/[^a-zA-Z0-9._-]/g, '_');
      return uploadToFirebaseStorage(
        `thumbnails/${user.uid}/${Date.now()}_${safeThumb}`,
        file
      );
    },
    [openAuthModal, user]
  );

  const uploadVideo = useCallback(
    async (payload: UploadVideoPayload): Promise<Video> => {
      if (!user) {
        openAuthModal('Sign in to upload and publish videos');
        throw new Error('Authentication required');
      }
      if (!db) {
        throw new Error('Firestore is not configured');
      }

      const activeChannel = userChannel || (await ensureUserChannelDoc(user));
      const timestamp = Date.now();
      let videoUrl = payload.directVideoUrl?.trim() || '';
      let thumbnailUrl = '';

      if (payload.videoFile) {
        const safeName = payload.videoFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        videoUrl = await uploadToFirebaseStorage(
          `videos/${user.uid}/${timestamp}_${safeName}`,
          payload.videoFile,
          (pct) => payload.onProgress?.(payload.thumbnailFile ? Math.round(pct * 0.85) : pct)
        );
      }

      if (!videoUrl) {
        throw new Error('Please upload a video file or provide a direct video URL');
      }

      if (payload.thumbnailFile) {
        const rawName =
          payload.thumbnailFile instanceof File ? payload.thumbnailFile.name : 'thumbnail.jpg';
        const safeThumb = rawName.replace(/[^a-zA-Z0-9._-]/g, '_');
        thumbnailUrl = await uploadToFirebaseStorage(
          `thumbnails/${user.uid}/${timestamp}_${safeThumb}`,
          payload.thumbnailFile,
          (pct) => payload.onProgress?.(85 + Math.round(pct * 0.15))
        );
      }
      payload.onProgress?.(100);

      const authorName = (activeChannel?.name || user.displayName || 'Creator').slice(0, 80);
      const authorAvatar = (activeChannel?.avatarUrl || user.photoURL || '').slice(0, 2048);

      try {
        const docRef = await addDoc(collection(db, 'videos'), {
          title: payload.title.trim().slice(0, 150),
          description: payload.description.trim().slice(0, 5000),
          category: payload.category || 'Tech',
          videoUrl,
          thumbnailUrl,
          type: payload.type,
          authorId: user.uid,
          authorName,
          authorAvatar,
          views: 0,
          likes: [],
          dislikes: [],
          tags: payload.tags.slice(0, 15),
          duration: Math.max(1, Math.round(payload.duration || 60)),
          visibility: payload.visibility,
          createdAt: serverTimestamp(),
        });

        const created: Video = {
          id: docRef.id,
          title: payload.title.trim(),
          description: payload.description.trim(),
          category: payload.category || 'Tech',
          videoUrl,
          thumbnailUrl,
          type: payload.type,
          authorId: user.uid,
          authorName,
          authorAvatar,
          views: 0,
          likes: [],
          dislikes: [],
          tags: payload.tags.slice(0, 15),
          duration: Math.max(1, Math.round(payload.duration || 60)),
          visibility: payload.visibility,
          createdAt: new Date().toISOString(),
        };

        setNotifications((prev) => [
          {
            id: `notif-${Date.now()}`,
            title: `Published "${created.title}" (${created.visibility})`,
            videoId: created.id,
            channelAvatar: authorAvatar,
            thumbnailUrl,
            createdAt: new Date().toISOString(),
            read: false,
          },
          ...prev,
        ]);

        showToast('Video published to your channel');
        return created;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'videos');
      }
    },
    [ensureUserChannelDoc, openAuthModal, showToast, user, userChannel]
  );

  const updateVideo = useCallback(
    async (
      videoId: string,
      patch: Partial<
        Pick<Video, 'title' | 'description' | 'thumbnailUrl' | 'category' | 'visibility' | 'tags'>
      >
    ) => {
      if (!user || !db) return;
      try {
        await updateDoc(doc(db, 'videos', videoId), patch);
        showToast('Video details saved');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `videos/${videoId}`);
      }
    },
    [showToast, user]
  );

  const deleteVideo = useCallback(
    async (videoId: string) => {
      if (!user || !db) return;
      try {
        await deleteDoc(doc(db, 'videos', videoId));
        setDownloadedVideoIds((prev) => prev.filter((id) => id !== videoId));
        showToast('Video deleted');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `videos/${videoId}`);
      }
    },
    [showToast, user]
  );

  const downloadVideo = useCallback(
    async (videoId: string) => {
      const target = videos.find((v) => v.id === videoId);
      if (!target) return;
      if (downloadingProgress[videoId] !== undefined) return;

      setDownloadingProgress((prev) => ({ ...prev, [videoId]: 5 }));
      try {
        const result = await downloadVideoFile(target, (pct) => {
          setDownloadingProgress((prev) => ({ ...prev, [videoId]: pct }));
        });
        setDownloadedVideoIds((prev) => (prev.includes(videoId) ? prev : [videoId, ...prev]));
        showToast(
          result === 'opened-url'
            ? 'Started video download & saved to Downloads'
            : 'Video downloaded to your device'
        );
      } catch {
        showToast('Unable to download this video file');
      } finally {
        setDownloadingProgress((prev) => {
          const next = { ...prev };
          delete next[videoId];
          return next;
        });
      }
    },
    [downloadingProgress, showToast, videos]
  );

  const removeDownloadedVideo = useCallback(
    (videoId: string) => {
      setDownloadedVideoIds((prev) => prev.filter((id) => id !== videoId));
      showToast('Removed from Downloads');
    },
    [showToast]
  );

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      view,
      navigateTo,
      theme,
      toggleTheme,
      user,
      authReady,
      userChannel,
      channelsById,
      videos,
      videosLoading,
      visiblePublicVideos,
      subscriptions,
      playlists,
      watchHistory,
      downloadedVideoIds,
      notifications,
      searchQuery,
      setSearchQuery,
      selectedCategory,
      setSelectedCategory,
      sidebarCollapsed,
      setSidebarCollapsed,
      mobileDrawerOpen,
      setMobileDrawerOpen,
      toastMessage,
      showToast,
      authModalOpen,
      authModalReason,
      openAuthModal,
      closeAuthModal,
      signOutUser,
      setupBannerVisible,
      dismissSetupBanner,
      downloadingProgress,
      downloadVideo,
      removeDownloadedVideo,
      toggleLikeVideo,
      toggleDislikeVideo,
      toggleSubscribe,
      recordWatch,
      clearWatchHistory,
      subscribeToVideoComments,
      addComment,
      toggleLikeComment,
      deleteComment,
      toggleVideoInPlaylist,
      createPlaylist,
      removePlaylist,
      uploadThumbnail,
      uploadVideo,
      updateVideo,
      deleteVideo,
      markNotificationRead,
      markAllNotificationsRead,
    }),
    [
      addComment,
      authModalOpen,
      authModalReason,
      authReady,
      channelsById,
      clearWatchHistory,
      closeAuthModal,
      createPlaylist,
      deleteComment,
      deleteVideo,
      dismissSetupBanner,
      downloadVideo,
      downloadedVideoIds,
      downloadingProgress,
      markAllNotificationsRead,
      markNotificationRead,
      mobileDrawerOpen,
      navigateTo,
      notifications,
      openAuthModal,
      playlists,
      recordWatch,
      removeDownloadedVideo,
      removePlaylist,
      searchQuery,
      selectedCategory,
      setupBannerVisible,
      showToast,
      sidebarCollapsed,
      signOutUser,
      subscribeToVideoComments,
      subscriptions,
      theme,
      toastMessage,
      toggleDislikeVideo,
      toggleLikeComment,
      toggleLikeVideo,
      toggleSubscribe,
      toggleTheme,
      toggleVideoInPlaylist,
      updateVideo,
      uploadThumbnail,
      uploadVideo,
      user,
      userChannel,
      videos,
      videosLoading,
      view,
      visiblePublicVideos,
      watchHistory,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
