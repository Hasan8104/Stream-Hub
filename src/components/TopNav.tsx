import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  CheckCheck,
  LogOut,
  Menu,
  Mic,
  MicOff,
  Moon,
  Plus,
  Search,
  Sun,
  Upload,
  UserCircle2,
  UserSquare2,
  X,
} from 'lucide-react';
import { BRAND_CONFIG } from '../config/brand';
import { useApp } from '../context/AppContext';
import { formatRelativeTime } from '../utils/formatters';
import { ChannelAvatar } from './ChannelAvatar';

export const TopNav: React.FC = () => {
  const {
    view,
    navigateTo,
    theme,
    toggleTheme,
    user,
    userChannel,
    channelsById,
    visiblePublicVideos,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    searchQuery,
    setSearchQuery,
    setSelectedCategory,
    setSidebarCollapsed,
    setMobileDrawerOpen,
    openAuthModal,
    signOutUser,
    showToast,
  } = useApp();

  const [inputValue, setInputValue] = useState(searchQuery);
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<{ stop: () => void; abort: () => void } | null>(null);
  const hasSubmittedVoiceRef = useRef(false);

  useEffect(() => {
    setInputValue(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchContainerRef.current && !searchContainerRef.current.contains(target)) {
        setSearchFocused(false);
      }
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const suggestions = React.useMemo(() => {
    const q = inputValue.trim().toLowerCase();
    if (!q) return [];
    const videoMatches = visiblePublicVideos
      .filter(
        (v) =>
          v.title.toLowerCase().includes(q) ||
          v.category.toLowerCase().includes(q) ||
          v.tags.some((t) => t.toLowerCase().includes(q))
      )
      .slice(0, 5)
      .map((v) => ({ id: v.id, label: v.title, type: 'video' as const }));

    const channelMatches = Object.values(channelsById)
      .filter((c) => c.name.toLowerCase().includes(q))
      .slice(0, 2)
      .map((c) => ({ id: c.uid, label: c.name, type: 'channel' as const }));

    return [...videoMatches, ...channelMatches];
  }, [channelsById, inputValue, visiblePublicVideos]);

  const handleMenuClick = () => {
    const isDesktop = window.innerWidth >= 1024;
    if (isDesktop && view.name !== 'watch') {
      setSidebarCollapsed((prev) => !prev);
    } else {
      setMobileDrawerOpen((prev) => !prev);
    }
  };

  const submitSearch = (queryToUse: string) => {
    setSearchQuery(queryToUse);
    setSearchFocused(false);
    if (view.name !== 'home') {
      navigateTo({ name: 'home' });
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitSearch(inputValue);
  };

  const stopVoiceSession = () => {
    try {
      recognitionRef.current?.abort();
    } catch {
      // Ignore
    }
    recognitionRef.current = null;
    setIsListening(false);
  };

  useEffect(() => {
    return () => stopVoiceSession();
  }, []);

  const handleVoiceSearch = () => {
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        stopVoiceSession();
      }
      return;
    }

    stopVoiceSession();
    hasSubmittedVoiceRef.current = false;
    setVoiceTranscript('');
    setVoiceError(null);
    setVoiceModalOpen(true);

    type SpeechRecInstance = {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      continuous: boolean;
      onresult: (e: {
        results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }>;
      }) => void;
      onerror: (e: { error?: string }) => void;
      onend: () => void;
      start: () => void;
      stop: () => void;
      abort: () => void;
    };

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecInstance;
      webkitSpeechRecognition?: new () => SpeechRecInstance;
    };

    const Recognition = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Recognition) {
      setIsListening(false);
      setVoiceError('Web Speech API is not supported in this browser.');
      return;
    }

    try {
      setIsListening(true);
      const recognition = new Recognition();
      recognitionRef.current = recognition;
      recognition.lang = navigator.language || 'en-US';
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.continuous = false;

      let latestText = '';
      recognition.onresult = (event) => {
        let combined = '';
        let hasFinal = false;
        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i];
          combined += result[0]?.transcript || '';
          if (result.isFinal) hasFinal = true;
        }
        latestText = combined.trim();
        setVoiceTranscript(latestText);
        setInputValue(latestText);
        setSearchQuery(latestText);

        if (hasFinal && latestText && !hasSubmittedVoiceRef.current) {
          hasSubmittedVoiceRef.current = true;
          submitSearch(latestText);
          stopVoiceSession();
          setVoiceModalOpen(false);
        }
      };

      recognition.onerror = (event) => {
        const code = event?.error || 'unknown';
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setVoiceError('Microphone permission was blocked. Allow microphone access in your browser and try again.');
        } else if (code === 'no-speech') {
          setVoiceError('No speech detected. Tap the microphone to try again.');
        } else if (code === 'audio-capture') {
          setVoiceError('No microphone device found or microphone is busy.');
        } else if (code === 'network') {
          setVoiceError('Speech recognition service is unreachable in this environment.');
        } else if (code !== 'aborted') {
          setVoiceError('Unable to capture voice input.');
        }
        stopVoiceSession();
      };

      recognition.onend = () => {
        if (latestText && !hasSubmittedVoiceRef.current) {
          hasSubmittedVoiceRef.current = true;
          setInputValue(latestText);
          submitSearch(latestText);
          setVoiceModalOpen(false);
        }
        stopVoiceSession();
      };

      recognition.start();
    } catch {
      stopVoiceSession();
      setVoiceError('Could not start voice recognition.');
    }
  };

  const displayName = userChannel?.name || user?.displayName || user?.email?.split('@')[0] || 'Creator';
  const displayHandle = userChannel?.handle || '@creator';
  const avatarSrc = userChannel?.avatarUrl || user?.photoURL || '';

  return (
    <>
      <header className="sticky top-0 z-40 h-14 w-full bg-white/95 dark:bg-[#0F0F0F]/95 backdrop-blur-md border-b border-black/5 dark:border-white/5 px-3 sm:px-4 flex items-center justify-between gap-3">
        {/* Left: Hamburger + Brand Logo */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={handleMenuClick}
            aria-label="Toggle navigation menu"
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-black/5 dark:hover:bg-[#272727] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF0000]"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
              navigateTo({ name: 'home' });
            }}
            className="flex items-center gap-2 group whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF0000] rounded-lg px-1 py-1"
          >
            <span className="w-8 h-6 rounded-md bg-[#FF0000] flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4 fill-white ml-0.5"
                aria-hidden="true"
              >
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
            <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0F0F0F] dark:text-[#F1F1F1]">
              {BRAND_CONFIG.name}
            </span>
          </button>
        </div>

        {/* Center: Search Bar + Autocomplete + Voice Search */}
        <div
          ref={searchContainerRef}
          className="relative flex-1 max-w-2xl flex items-center gap-2"
        >
          <form onSubmit={handleFormSubmit} className="flex-1 flex items-center">
            <div className="relative flex-1 flex items-center h-10 rounded-l-full border border-neutral-300 dark:border-[#303030] bg-white dark:bg-[#121212] focus-within:border-blue-500 dark:focus-within:border-blue-500 pl-4 pr-2">
              <Search className="w-4 h-4 text-neutral-500 dark:text-neutral-400 mr-2.5 shrink-0 hidden sm:block" />
              <input
                type="text"
                value={inputValue}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setInputValue(e.target.value);
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder="Search"
                aria-label="Search videos"
                className="w-full bg-transparent text-sm text-[#0F0F0F] dark:text-[#F1F1F1] placeholder:text-neutral-500 dark:placeholder:text-neutral-400 focus:outline-none"
              />
              {inputValue && (
                <button
                  type="button"
                  onClick={() => {
                    setInputValue('');
                    setSearchQuery('');
                  }}
                  aria-label="Clear search"
                  className="p-1.5 rounded-full text-neutral-500 hover:text-[#0F0F0F] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="submit"
              aria-label="Submit search"
              className="h-10 px-4 sm:px-5 rounded-r-full border border-l-0 border-neutral-300 dark:border-[#303030] bg-neutral-100 dark:bg-[#222222] hover:bg-neutral-200 dark:hover:bg-[#303030] text-[#0F0F0F] dark:text-[#F1F1F1] flex items-center justify-center transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>

          <button
            type="button"
            onClick={handleVoiceSearch}
            aria-label="Search with your voice"
            title="Search with your voice"
            className={`flex w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-full items-center justify-center transition-colors ${
              isListening
                ? 'bg-[#FF0000] text-white'
                : 'bg-neutral-100 dark:bg-[#272727] hover:bg-neutral-200 dark:hover:bg-[#3A3A3A] text-[#0F0F0F] dark:text-[#F1F1F1]'
            }`}
          >
            <Mic className="w-4 h-4" />
          </button>

          {/* Live Autocomplete Dropdown */}
          {searchFocused && suggestions.length > 0 && (
            <div className="absolute left-0 right-12 top-11 bg-white dark:bg-[#212121] border border-neutral-200 dark:border-[#383838] rounded-xl shadow-2xl py-2 z-50 overflow-hidden">
              {suggestions.map((item) => (
                <button
                  key={`${item.type}-${item.id}`}
                  type="button"
                  onClick={() => {
                    if (item.type === 'video') {
                      setSearchFocused(false);
                      navigateTo({ name: 'watch', videoId: item.id });
                    } else {
                      setInputValue(item.label);
                      submitSearch(item.label);
                    }
                  }}
                  className="w-full px-4 py-2 text-left text-sm flex items-center gap-3 text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-neutral-100 dark:hover:bg-[#303030] transition-colors"
                >
                  <Search className="w-4 h-4 text-neutral-400 shrink-0" />
                  <span className="truncate flex-1">{item.label}</span>
                  <span className="text-xs text-neutral-500 shrink-0">
                    {item.type === 'channel' ? 'Channel' : 'Video'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Create + Theme + Notifications + Sign In / User Avatar */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (!user) {
                openAuthModal('Sign in to upload videos to StreamHub');
              } else {
                navigateTo({ name: 'studio', tab: 'upload' });
              }
            }}
            className="h-9 px-3 sm:px-3.5 rounded-full bg-neutral-100 dark:bg-[#272727] hover:bg-neutral-200 dark:hover:bg-[#3A3A3A] text-[#0F0F0F] dark:text-[#F1F1F1] text-sm font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            title="Create"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden md:inline">Create</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-neutral-100 dark:hover:bg-[#272727] transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {user && (
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className="relative w-9 h-9 rounded-full flex items-center justify-center text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-neutral-100 dark:hover:bg-[#272727] transition-colors"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF0000] text-white text-[11px] font-semibold tabular-nums flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-11 w-80 sm:w-96 bg-white dark:bg-[#212121] border border-neutral-200 dark:border-[#383838] rounded-xl shadow-2xl z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-neutral-200 dark:border-[#333333] flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#0F0F0F] dark:text-[#F1F1F1]">
                      Notifications
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-96 overflow-y-auto divide-y divide-neutral-100 dark:divide-[#2D2D2D]">
                    {notifications.length === 0 ? (
                      <div className="px-4 py-8 text-center text-sm text-neutral-500">
                        Your notifications live here
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id);
                            setNotifOpen(false);
                            if (n.videoId) {
                              navigateTo({ name: 'watch', videoId: n.videoId });
                            }
                          }}
                          className={`w-full px-4 py-3 text-left flex items-start gap-3 hover:bg-neutral-50 dark:hover:bg-[#2C2C2C] transition-colors ${
                            !n.read ? 'bg-blue-50/40 dark:bg-white/[0.03]' : ''
                          }`}
                        >
                          <ChannelAvatar src={n.channelAvatar} name={displayName} sizeClass="w-9 h-9" />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-[#0F0F0F] dark:text-[#F1F1F1] line-clamp-2">
                              {n.title}
                            </p>
                            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">
                              {formatRelativeTime(n.createdAt)}
                            </p>
                          </div>
                          {n.thumbnailUrl && (
                            <img
                              src={n.thumbnailUrl}
                              alt=""
                              referrerPolicy="no-referrer"
                              className="w-16 h-9 rounded object-cover shrink-0 bg-neutral-800"
                            />
                          )}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Signed Out: Authentic Blue Outlined "Sign in" Pill Button; Signed In: Real Profile Menu */}
          {!user ? (
            <button
              type="button"
              onClick={() => openAuthModal()}
              className="h-9 px-3.5 rounded-full border border-neutral-300 dark:border-white/20 hover:bg-[#3EA6FF]/10 hover:border-[#3EA6FF]/40 text-[#065FD4] dark:text-[#3EA6FF] text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <UserCircle2 className="w-5 h-5" />
              <span>Sign in</span>
            </button>
          ) : (
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                aria-label="Open account menu"
                className="rounded-full ring-1 ring-black/10 dark:ring-white/15 hover:ring-[#FF0000] transition-all shrink-0"
              >
                <ChannelAvatar src={avatarSrc} name={displayName} sizeClass="w-8 h-8" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-11 w-64 bg-white dark:bg-[#212121] border border-neutral-200 dark:border-[#383838] rounded-xl shadow-2xl z-50 overflow-hidden">
                  <div className="p-4 border-b border-neutral-200 dark:border-[#333333] flex items-center gap-3">
                    <ChannelAvatar src={avatarSrc} name={displayName} sizeClass="w-10 h-10" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0F0F0F] dark:text-[#F1F1F1] truncate">
                        {displayName}
                      </p>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                        {displayHandle}
                      </p>
                    </div>
                  </div>
                  <div className="py-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigateTo({ name: 'channel', channelId: user.uid });
                      }}
                      className="w-full px-4 py-2.5 text-left text-sm text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-neutral-100 dark:hover:bg-[#303030] flex items-center gap-3"
                    >
                      <UserSquare2 className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                      View your channel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigateTo({ name: 'studio', tab: 'content' });
                      }}
                      className="w-full px-4 py-2.5 text-left text-sm text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-neutral-100 dark:hover:bg-[#303030] flex items-center gap-3"
                    >
                      <Upload className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                      Creator Studio
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        toggleTheme();
                        showToast(
                          theme === 'dark' ? 'Switched to Light appearance' : 'Switched to Dark appearance'
                        );
                      }}
                      className="w-full px-4 py-2.5 text-left text-sm text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-neutral-100 dark:hover:bg-[#303030] flex items-center justify-between"
                    >
                      <span className="flex items-center gap-3">
                        {theme === 'dark' ? (
                          <Moon className="w-4 h-4 text-neutral-400" />
                        ) : (
                          <Sun className="w-4 h-4 text-neutral-500" />
                        )}
                        Appearance: {theme === 'dark' ? 'Dark' : 'Light'}
                      </span>
                    </button>
                    <div className="my-1 border-t border-neutral-200 dark:border-white/10" />
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        void signOutUser();
                      }}
                      className="w-full px-4 py-2.5 text-left text-sm text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-neutral-100 dark:hover:bg-[#303030] flex items-center gap-3"
                    >
                      <LogOut className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Voice Search Modal */}
      {voiceModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => {
            stopVoiceSession();
            setVoiceModalOpen(false);
          }}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-[#212121] rounded-2xl p-6 shadow-2xl border border-neutral-200 dark:border-[#383838]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-[#0F0F0F] dark:text-[#F1F1F1]">
                {isListening ? 'Listening...' : 'Voice Search'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  stopVoiceSession();
                  setVoiceModalOpen(false);
                }}
                aria-label="Close voice search"
                className="p-1.5 rounded-full hover:bg-neutral-100 dark:hover:bg-[#303030]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col items-center py-4 text-center">
              <button
                type="button"
                onClick={() => {
                  if (isListening) {
                    try {
                      recognitionRef.current?.stop();
                    } catch {
                      stopVoiceSession();
                    }
                  } else {
                    handleVoiceSearch();
                  }
                }}
                aria-label={isListening ? 'Stop listening' : 'Start listening'}
                className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 transition-transform ${
                  isListening
                    ? 'bg-[#FF0000] text-white shadow-lg shadow-[#FF0000]/30 scale-105 animate-pulse'
                    : 'bg-neutral-100 dark:bg-[#272727] text-neutral-600 dark:text-neutral-200 hover:bg-neutral-200 dark:hover:bg-[#3A3A3A]'
                }`}
              >
                {isListening ? <Mic className="w-7 h-7" /> : <MicOff className="w-7 h-7" />}
              </button>

              <p className="text-sm font-medium text-[#0F0F0F] dark:text-[#F1F1F1] min-h-[20px]">
                {voiceTranscript
                  ? `"${voiceTranscript}"`
                  : isListening
                  ? 'Speak now — transcribing directly into the search bar...'
                  : voiceError || 'Tap the microphone to speak your search query.'}
              </p>

              {isListening && voiceTranscript && (
                <button
                  type="button"
                  onClick={() => {
                    hasSubmittedVoiceRef.current = true;
                    setInputValue(voiceTranscript);
                    submitSearch(voiceTranscript);
                    stopVoiceSession();
                    setVoiceModalOpen(false);
                  }}
                  className="mt-3 px-4 py-1.5 rounded-full bg-[#FF0000] text-white text-xs font-semibold hover:bg-[#CC0000] transition-colors"
                >
                  Search "{voiceTranscript}"
                </button>
              )}

              {!isListening && (
                <button
                  type="button"
                  onClick={handleVoiceSearch}
                  className="mt-3 px-4 py-1.5 rounded-full bg-[#FF0000] text-white text-xs font-semibold hover:bg-[#CC0000] transition-colors"
                >
                  Tap to speak again
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
