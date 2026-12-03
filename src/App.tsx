import React from 'react';
import { AlertCircle, X } from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { CreatorStudio } from './components/CreatorStudio';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeFeed } from './components/HomeFeed';
import {
  ChannelView,
  DownloadsView,
  ExploreView,
  HistoryView,
  HubView,
  LikedVideosView,
  PlaylistsView,
  SubscriptionsView,
} from './components/LibraryViews';
import { ShortsFeed } from './components/ShortsFeed';
import { Sidebar } from './components/Sidebar';
import { TopNav } from './components/TopNav';
import { WatchPage } from './components/WatchPage';
import { AppProvider, useApp } from './context/AppContext';

const MainShell: React.FC = () => {
  const {
    view,
    toastMessage,
    authModalOpen,
    authModalReason,
    closeAuthModal,
    setupBannerVisible,
    dismissSetupBanner,
  } = useApp();

  const renderView = () => {
    switch (view.name) {
      case 'home':
        return <HomeFeed />;
      case 'watch':
        return <WatchPage videoId={view.videoId} />;
      case 'shorts':
        return <ShortsFeed initialShortId={view.shortId} />;
      case 'studio':
        return <CreatorStudio initialTab={view.tab} />;
      case 'channel':
        return <ChannelView channelId={view.channelId} />;
      case 'subscriptions':
        return <SubscriptionsView />;
      case 'history':
        return <HistoryView />;
      case 'playlists':
        return <PlaylistsView initialPlaylistId={view.playlistId} />;
      case 'liked':
        return <LikedVideosView />;
      case 'downloads':
        return <DownloadsView />;
      case 'explore':
        return <ExploreView topic={view.topic} />;
      case 'hub':
        return <HubView section={view.section} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F0F0F] dark:bg-[#0F0F0F] dark:text-[#F1F1F1] transition-colors duration-150">
      {setupBannerVisible && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-2 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-500" />
            <span>
              Firebase keys are missing. Add{' '}
              <code className="font-mono">VITE_FIREBASE_API_KEY</code>,{' '}
              <code className="font-mono">VITE_FIREBASE_AUTH_DOMAIN</code>,{' '}
              <code className="font-mono">VITE_FIREBASE_PROJECT_ID</code>,{' '}
              <code className="font-mono">VITE_FIREBASE_STORAGE_BUCKET</code>,{' '}
              <code className="font-mono">VITE_FIREBASE_MESSAGING_SENDER_ID</code>, and{' '}
              <code className="font-mono">VITE_FIREBASE_APP_ID</code> to <code className="font-mono">.env</code>.
            </span>
          </div>
          <button
            type="button"
            onClick={dismissSetupBanner}
            aria-label="Dismiss setup banner"
            className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <TopNav />
      <div className="flex flex-1 min-h-0">
        <Sidebar />
        <main className="flex-1 min-w-0 flex flex-col">{renderView()}</main>
      </div>

      <AuthModal open={authModalOpen} reason={authModalReason} onClose={closeAuthModal} />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-5 z-50 px-4 py-2.5 rounded-xl bg-[#0F0F0F] text-white dark:bg-[#F1F1F1] dark:text-[#0F0F0F] text-sm font-medium shadow-2xl border border-white/10 dark:border-black/10"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <MainShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
