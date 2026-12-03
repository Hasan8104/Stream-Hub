import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Camera,
  CheckCircle2,
  Eye,
  Film,
  ImagePlus,
  Link2,
  Loader2,
  Lock,
  Pencil,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { BRAND_CONFIG, VIDEO_CATEGORIES } from '../config/brand';
import { useApp } from '../context/AppContext';
import { Video, VideoType, VideoVisibility } from '../types/video';
import {
  formatDuration,
  formatExactNumber,
  formatSubscribers,
  formatUploadDate,
  formatWatchHours,
} from '../utils/formatters';
import { ChannelAvatar } from './ChannelAvatar';

interface CreatorStudioProps {
  initialTab?: 'content' | 'upload' | 'analytics';
}

export const CreatorStudio: React.FC<CreatorStudioProps> = ({ initialTab = 'content' }) => {
  const {
    user,
    authReady,
    userChannel,
    videos,
    uploadThumbnail,
    uploadVideo,
    updateVideo,
    deleteVideo,
    navigateTo,
    openAuthModal,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'content' | 'upload' | 'analytics'>(initialTab);
  const [contentFilter, setContentFilter] = useState('');

  // Upload Form State
  const [sourceMode, setSourceMode] = useState<'file' | 'url'>('file');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [previewVideoUrl, setPreviewVideoUrl] = useState<string>('');
  const [directUrl, setDirectUrl] = useState('');
  const [dragActive, setDragActive] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>('Tech');
  const [tagsInput, setTagsInput] = useState('');
  const [visibility, setVisibility] = useState<VideoVisibility>('public');
  const [videoType, setVideoType] = useState<VideoType>('video');
  const [duration, setDuration] = useState<number>(60);
  const [thumbnailFile, setThumbnailFile] = useState<File | Blob | null>(null);
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);

  // Edit Modal State
  const [editingVideo, setEditingVideo] = useState<Video | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editCat, setEditCat] = useState('Tech');
  const [editVis, setEditVis] = useState<VideoVisibility>('public');
  const [editThumbUrl, setEditThumbUrl] = useState('');
  const [editThumbFile, setEditThumbFile] = useState<File | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const hiddenVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    return () => {
      if (previewVideoUrl.startsWith('blob:')) URL.revokeObjectURL(previewVideoUrl);
      if (thumbnailPreviewUrl.startsWith('blob:')) URL.revokeObjectURL(thumbnailPreviewUrl);
      if (editThumbUrl.startsWith('blob:')) URL.revokeObjectURL(editThumbUrl);
    };
  }, [editThumbUrl, previewVideoUrl, thumbnailPreviewUrl]);

  const ownerVideos = useMemo(() => {
    if (!user) return [];
    return videos.filter((v) => v.authorId === user.uid);
  }, [user, videos]);

  const filteredOwnerVideos = useMemo(() => {
    const q = contentFilter.trim().toLowerCase();
    if (!q) return ownerVideos;
    return ownerVideos.filter(
      (v) =>
        v.title.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q) ||
        v.visibility.toLowerCase().includes(q)
    );
  }, [contentFilter, ownerVideos]);

  const totalViews = useMemo(
    () => ownerVideos.reduce((sum, v) => sum + v.views, 0),
    [ownerVideos]
  );
  const totalLikes = useMemo(
    () => ownerVideos.reduce((sum, v) => sum + v.likes.length, 0),
    [ownerVideos]
  );
  const avgDuration = useMemo(() => {
    if (ownerVideos.length === 0) return 0;
    return ownerVideos.reduce((sum, v) => sum + v.duration, 0) / ownerVideos.length;
  }, [ownerVideos]);

  const channelDisplayName =
    userChannel?.name || user?.displayName || user?.email?.split('@')[0] || 'Creator';
  const channelAvatarUrl = userChannel?.avatarUrl || user?.photoURL || '';
  const channelSubscribers = userChannel?.subscriberCount || 0;

  const handleVideoFileSelect = (file: File) => {
    if (!file.type.startsWith('video/')) {
      showToast('Please select a valid .mp4 or .webm video file');
      return;
    }
    if (previewVideoUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewVideoUrl);
    }
    const objUrl = URL.createObjectURL(file);
    setVideoFile(file);
    setPreviewVideoUrl(objUrl);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '));
    }
    showToast(`Loaded "${file.name}"`);
  };

  const captureFrameBlob = (): Promise<Blob | null> => {
    return new Promise((resolve) => {
      const vid = hiddenVideoRef.current;
      if (!vid || vid.readyState < 2) {
        resolve(null);
        return;
      }
      try {
        const canvas = document.createElement('canvas');
        canvas.width = vid.videoWidth || 1280;
        canvas.height = vid.videoHeight || 720;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => resolve(blob),
          'image/jpeg',
          0.85
        );
      } catch {
        resolve(null);
      }
    });
  };

  const handleCaptureFrame = async () => {
    const vid = hiddenVideoRef.current;
    if (!vid || (!previewVideoUrl && !directUrl)) {
      showToast('Load a video file or direct video URL first');
      return;
    }
    const blob = await captureFrameBlob();
    if (!blob) {
      showToast('Unable to capture frame from this video source');
      return;
    }
    if (thumbnailPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(thumbnailPreviewUrl);
    }
    setThumbnailFile(blob);
    setThumbnailPreviewUrl(URL.createObjectURL(blob));
    showToast('Captured thumbnail frame from video');
  };

  const handleThumbnailUpload = (file: File, forEdit = false) => {
    if (!file.type.startsWith('image/')) {
      showToast('Please choose an image file (.jpg, .png, .webp)');
      return;
    }
    const objUrl = URL.createObjectURL(file);
    if (forEdit) {
      if (editThumbUrl.startsWith('blob:')) URL.revokeObjectURL(editThumbUrl);
      setEditThumbFile(file);
      setEditThumbUrl(objUrl);
    } else {
      if (thumbnailPreviewUrl.startsWith('blob:')) URL.revokeObjectURL(thumbnailPreviewUrl);
      setThumbnailFile(file);
      setThumbnailPreviewUrl(objUrl);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('Sign in to upload and publish videos');
      return;
    }
    if (!title.trim()) {
      showToast('Please enter a video title');
      return;
    }
    if (sourceMode === 'file' && !videoFile) {
      showToast('Please select a .mp4 or .webm video file to upload');
      return;
    }
    if (sourceMode === 'url' && !directUrl.trim()) {
      showToast('Please enter a valid video URL');
      return;
    }

    setIsSubmitting(true);
    setUploadProgress(0);
    try {
      let thumbToUpload: File | Blob | undefined = thumbnailFile || undefined;
      if (!thumbToUpload && sourceMode === 'file') {
        const autoBlob = await captureFrameBlob();
        if (autoBlob) thumbToUpload = autoBlob;
      }

      const parsedTags = tagsInput
        .split(',')
        .map((t) => t.trim().replace(/^#/, ''))
        .filter(Boolean);

      const created = await uploadVideo({
        title,
        description:
          description.trim() ||
          `Published via ${BRAND_CONFIG.name} Creator Studio.\n\n#${category}`,
        category,
        tags: parsedTags.length > 0 ? parsedTags : [category],
        visibility,
        type: videoType,
        duration,
        videoFile: sourceMode === 'file' ? videoFile || undefined : undefined,
        directVideoUrl: sourceMode === 'url' ? directUrl.trim() || undefined : undefined,
        thumbnailFile: thumbToUpload,
        onProgress: (pct) => setUploadProgress(pct),
      });

      if (previewVideoUrl.startsWith('blob:')) URL.revokeObjectURL(previewVideoUrl);
      if (thumbnailPreviewUrl.startsWith('blob:')) URL.revokeObjectURL(thumbnailPreviewUrl);

      setTitle('');
      setDescription('');
      setTagsInput('');
      setThumbnailFile(null);
      setThumbnailPreviewUrl('');
      setVideoFile(null);
      setDirectUrl('');
      setPreviewVideoUrl('');
      setUploadProgress(0);
      setActiveTab('content');

      if (created.type === 'short') {
        navigateTo({ name: 'shorts', shortId: created.id });
      } else {
        navigateTo({ name: 'watch', videoId: created.id });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to publish video';
      showToast(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditModal = (v: Video) => {
    setEditingVideo(v);
    setEditTitle(v.title);
    setEditDesc(v.description);
    setEditCat(v.category);
    setEditVis(v.visibility);
    setEditThumbUrl(v.thumbnailUrl);
    setEditThumbFile(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVideo || !editTitle.trim()) return;
    setIsSavingEdit(true);
    try {
      let nextThumbUrl = editingVideo.thumbnailUrl;
      if (editThumbFile) {
        nextThumbUrl = await uploadThumbnail(editThumbFile);
      }
      await updateVideo(editingVideo.id, {
        title: editTitle.trim(),
        description: editDesc.trim(),
        category: editCat,
        visibility: editVis,
        thumbnailUrl: nextThumbUrl,
      });
      setEditingVideo(null);
      setEditThumbFile(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save changes';
      showToast(msg);
    } finally {
      setIsSavingEdit(false);
    }
  };

  if (!authReady) {
    return (
      <div className="flex-1 flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-neutral-400" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-24 px-4 text-center max-w-md mx-auto">
        <div className="w-16 h-16 rounded-full bg-neutral-100 dark:bg-[#212121] border border-neutral-200 dark:border-white/10 flex items-center justify-center mb-5 text-neutral-600 dark:text-neutral-300">
          <Lock className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-bold text-[#0F0F0F] dark:text-[#F1F1F1]">
          Creator Studio
        </h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-2 mb-6 leading-relaxed">
          Sign in with your Google or email account to upload videos, manage your library, and track analytics.
        </p>
        <button
          type="button"
          onClick={() => openAuthModal('Sign in to access Creator Studio')}
          className="h-10 px-6 rounded-full border border-neutral-300 dark:border-white/20 hover:bg-[#3EA6FF]/10 text-[#065FD4] dark:text-[#3EA6FF] text-sm font-semibold transition-colors"
        >
          Sign in to Studio
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 min-w-0 px-4 sm:px-8 py-6 max-w-[1440px] mx-auto pb-16">
      {/* Studio Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-neutral-200 dark:border-white/10">
        <div className="flex items-center gap-3.5">
          <ChannelAvatar
            src={channelAvatarUrl}
            name={channelDisplayName}
            sizeClass="w-12 h-12"
          />
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0F0F0F] dark:text-[#F1F1F1]">
              Creator Studio
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 tabular-nums">
              {channelDisplayName} · {formatSubscribers(channelSubscribers)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('upload')}
          className="h-10 px-5 rounded-full bg-[#FF0000] hover:bg-[#CC0000] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <Upload className="w-4 h-4" />
          Upload Video
        </button>
      </div>

      {/* Studio Sub-Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-neutral-200 dark:border-white/10 mt-4">
        {[
          { id: 'content' as const, label: 'Content', icon: Film },
          { id: 'upload' as const, label: 'Upload & Publish', icon: Upload },
          { id: 'analytics' as const, label: 'Analytics', icon: BarChart3 },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
                active
                  ? 'border-[#FF0000] text-[#FF0000]'
                  : 'border-transparent text-neutral-600 dark:text-neutral-400 hover:text-[#0F0F0F] dark:hover:text-[#F1F1F1]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: CONTENT MANAGEMENT TABLE */}
      {activeTab === 'content' && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[#0F0F0F] dark:text-[#F1F1F1]">
              Channel videos ({filteredOwnerVideos.length})
            </h2>
            <input
              type="text"
              value={contentFilter}
              onChange={(e) => setContentFilter(e.target.value)}
              placeholder="Filter your videos..."
              className="w-full sm:w-72 h-9 px-3.5 rounded-lg bg-neutral-100 dark:bg-[#1E1E1E] border border-neutral-200 dark:border-[#333333] text-sm text-[#0F0F0F] dark:text-[#F1F1F1] focus:outline-none focus:border-blue-500"
            />
          </div>

          {filteredOwnerVideos.length === 0 ? (
            <div className="py-16 text-center rounded-2xl border border-dashed border-neutral-300 dark:border-white/15">
              <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-4">
                {ownerVideos.length === 0
                  ? 'You have not uploaded any videos yet. Upload your first video to get started.'
                  : 'No videos match your filter.'}
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('upload')}
                className="px-4 py-2 rounded-full bg-[#FF0000] text-white text-sm font-medium hover:bg-[#CC0000]"
              >
                Upload Video
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#161616]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-neutral-200 dark:border-white/10 text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                    <th className="py-3 px-4">Video</th>
                    <th className="py-3 px-3">Visibility</th>
                    <th className="py-3 px-3">Type</th>
                    <th className="py-3 px-3">Date</th>
                    <th className="py-3 px-3 text-right">Views</th>
                    <th className="py-3 px-3 text-right">Likes</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 dark:divide-white/5 text-sm">
                  {filteredOwnerVideos.map((v) => (
                    <tr
                      key={v.id}
                      className="hover:bg-neutral-50 dark:hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="py-3 px-4 max-w-md">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              v.type === 'short'
                                ? navigateTo({ name: 'shorts', shortId: v.id })
                                : navigateTo({ name: 'watch', videoId: v.id })
                            }
                            className="relative w-28 aspect-video rounded-lg overflow-hidden bg-neutral-200 dark:bg-[#272727] shrink-0"
                          >
                            {v.thumbnailUrl ? (
                              <img
                                src={v.thumbnailUrl}
                                alt={v.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <video
                                src={v.videoUrl}
                                muted
                                playsInline
                                preload="metadata"
                                className="w-full h-full object-cover"
                              />
                            )}
                            <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/80 text-white text-[10px] tabular-nums">
                              {formatDuration(v.duration)}
                            </span>
                          </button>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() =>
                                v.type === 'short'
                                  ? navigateTo({ name: 'shorts', shortId: v.id })
                                  : navigateTo({ name: 'watch', videoId: v.id })
                              }
                              className="font-semibold text-[#0F0F0F] dark:text-[#F1F1F1] hover:text-[#FF0000] text-left line-clamp-1"
                            >
                              {v.title}
                            </button>
                            <p className="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-1 mt-0.5">
                              {v.category}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <select
                          value={v.visibility}
                          aria-label={`Visibility for ${v.title}`}
                          onChange={(e) =>
                            void updateVideo(v.id, {
                              visibility: e.target.value as VideoVisibility,
                            })
                          }
                          className="px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-[#272727] text-xs font-medium capitalize text-[#0F0F0F] dark:text-[#F1F1F1] border border-transparent focus:border-blue-500 focus:outline-none"
                        >
                          <option value="public">Public</option>
                          <option value="unlisted">Unlisted</option>
                          <option value="private">Private</option>
                        </select>
                      </td>
                      <td className="py-3 px-3 text-xs text-neutral-600 dark:text-neutral-300">
                        {v.type === 'short' ? 'Short (9:16)' : 'Video (16:9)'}
                      </td>
                      <td className="py-3 px-3 text-xs text-neutral-600 dark:text-neutral-400 whitespace-nowrap tabular-nums">
                        {formatUploadDate(v.createdAt)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums">
                        {formatExactNumber(v.views)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums">
                        {formatExactNumber(v.likes.length)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              v.type === 'short'
                                ? navigateTo({ name: 'shorts', shortId: v.id })
                                : navigateTo({ name: 'watch', videoId: v.id })
                            }
                            title="Watch video"
                            className="p-2 rounded-lg hover:bg-neutral-200 dark:hover:bg-[#2E2E2E] text-neutral-600 dark:text-neutral-300"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(v)}
                            title="Edit details"
                            className="p-2 rounded-lg hover:bg-neutral-200 dark:hover:bg-[#2E2E2E] text-neutral-600 dark:text-neutral-300"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteVideo(v.id)}
                            title="Delete video"
                            className="p-2 rounded-lg hover:bg-red-500/15 text-red-600 dark:text-red-400"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: UPLOAD & PUBLISH */}
      {activeTab === 'upload' && (
        <form onSubmit={handlePublish} className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Form Column */}
          <div className="lg:col-span-7 space-y-5">
            {/* Source Toggle */}
            <div className="flex items-center gap-2 p-1 rounded-xl bg-neutral-100 dark:bg-[#1E1E1E] w-fit">
              <button
                type="button"
                onClick={() => setSourceMode('file')}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors ${
                  sourceMode === 'file'
                    ? 'bg-white dark:bg-[#2D2D2D] text-[#0F0F0F] dark:text-white shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                Video File (.mp4 / .webm)
              </button>
              <button
                type="button"
                onClick={() => setSourceMode('url')}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors ${
                  sourceMode === 'url'
                    ? 'bg-white dark:bg-[#2D2D2D] text-[#0F0F0F] dark:text-white shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400'
                }`}
              >
                <Link2 className="w-3.5 h-3.5" />
                Direct Video URL
              </button>
            </div>

            {sourceMode === 'file' ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleVideoFileSelect(file);
                }}
                className={`rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
                  dragActive
                    ? 'border-[#FF0000] bg-[#FF0000]/5'
                    : 'border-neutral-300 dark:border-white/15 bg-neutral-50 dark:bg-[#161616]'
                }`}
              >
                <div className="w-12 h-12 rounded-full bg-neutral-200 dark:bg-[#272727] flex items-center justify-center mx-auto mb-3 text-neutral-700 dark:text-neutral-200">
                  <Upload className="w-5 h-5" />
                </div>
                {videoFile ? (
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      {videoFile.name} ({(videoFile.size / (1024 * 1024)).toFixed(1)} MB)
                    </p>
                    <p className="text-xs text-neutral-500">
                      Ready to upload directly to Firebase Storage
                    </p>
                  </div>
                ) : (
                  <>
                    <p className="text-sm font-medium text-[#0F0F0F] dark:text-[#F1F1F1]">
                      Drag and drop video file to upload
                    </p>
                    <p className="text-xs text-neutral-500 mt-1">
                      Supports MP4, WebM, MOV hosted securely in Firebase Storage
                    </p>
                  </>
                )}
                <label className="mt-4 inline-flex items-center px-4 py-2 rounded-full bg-[#0F0F0F] dark:bg-[#F1F1F1] text-white dark:text-[#0F0F0F] text-xs font-semibold cursor-pointer hover:opacity-90">
                  Select File
                  <input
                    type="file"
                    accept="video/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleVideoFileSelect(f);
                    }}
                    className="hidden"
                  />
                </label>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
                  Direct Video URL (.mp4 / .webm)
                </label>
                <input
                  type="url"
                  value={directUrl}
                  onChange={(e) => setDirectUrl(e.target.value)}
                  placeholder="https://example.com/video.mp4"
                  className="w-full h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-[#1A1A1A] border border-neutral-300 dark:border-[#333333] text-sm text-[#0F0F0F] dark:text-[#F1F1F1] focus:outline-none focus:border-blue-500"
                />
              </div>
            )}

            {/* Metadata Inputs */}
            <div>
              <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
                Title (required)
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Add a title that describes your video"
                className="w-full h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-[#1A1A1A] border border-neutral-300 dark:border-[#333333] text-sm text-[#0F0F0F] dark:text-[#F1F1F1] focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
                Description
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tell viewers about your video, chapters, gear, or links..."
                className="w-full p-3.5 rounded-xl bg-neutral-100 dark:bg-[#1A1A1A] border border-neutral-300 dark:border-[#333333] text-sm text-[#0F0F0F] dark:text-[#F1F1F1] focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-neutral-100 dark:bg-[#1A1A1A] border border-neutral-300 dark:border-[#333333] text-sm text-[#0F0F0F] dark:text-[#F1F1F1]"
                >
                  {VIDEO_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
                  Video Format
                </label>
                <select
                  value={videoType}
                  onChange={(e) => setVideoType(e.target.value as VideoType)}
                  className="w-full h-10 px-3 rounded-xl bg-neutral-100 dark:bg-[#1A1A1A] border border-neutral-300 dark:border-[#333333] text-sm text-[#0F0F0F] dark:text-[#F1F1F1]"
                >
                  <option value="video">Standard Video (16:9)</option>
                  <option value="short">Short (9:16)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
                  Visibility
                </label>
                <select
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as VideoVisibility)}
                  className="w-full h-10 px-3 rounded-xl bg-neutral-100 dark:bg-[#1A1A1A] border border-neutral-300 dark:border-[#333333] text-sm text-[#0F0F0F] dark:text-[#F1F1F1]"
                >
                  <option value="public">Public</option>
                  <option value="unlisted">Unlisted</option>
                  <option value="private">Private</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
                  Tags (comma separated)
                </label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="Tech, Tutorial, Setup"
                  className="w-full h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-[#1A1A1A] border border-neutral-300 dark:border-[#333333] text-sm text-[#0F0F0F] dark:text-[#F1F1F1]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
                  Duration (seconds)
                </label>
                <input
                  type="number"
                  min={1}
                  max={86400}
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value) || 60)}
                  className="w-full h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-[#1A1A1A] border border-neutral-300 dark:border-[#333333] text-sm font-mono tabular-nums text-[#0F0F0F] dark:text-[#F1F1F1]"
                />
              </div>
            </div>

            {/* Thumbnail Controls */}
            <div>
              <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-2">
                Thumbnail
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <label className="h-9 px-4 rounded-xl border border-neutral-300 dark:border-white/15 hover:bg-neutral-100 dark:hover:bg-[#272727] text-xs font-semibold flex items-center gap-2 cursor-pointer">
                  <ImagePlus className="w-4 h-4" />
                  Upload Thumbnail Image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleThumbnailUpload(f);
                    }}
                    className="hidden"
                  />
                </label>

                {(previewVideoUrl || directUrl) && (
                  <button
                    type="button"
                    onClick={() => void handleCaptureFrame()}
                    className="h-9 px-4 rounded-xl border border-neutral-300 dark:border-white/15 hover:bg-neutral-100 dark:hover:bg-[#272727] text-xs font-semibold flex items-center gap-2"
                  >
                    <Camera className="w-4 h-4" />
                    Capture Video Frame
                  </button>
                )}

                {thumbnailPreviewUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      if (thumbnailPreviewUrl.startsWith('blob:')) {
                        URL.revokeObjectURL(thumbnailPreviewUrl);
                      }
                      setThumbnailFile(null);
                      setThumbnailPreviewUrl('');
                    }}
                    className="text-xs text-neutral-500 hover:text-[#FF0000]"
                  >
                    Clear thumbnail
                  </button>
                )}
              </div>
            </div>

            {/* Real-time Upload Progress Bar */}
            {isSubmitting && (
              <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#161616] p-4 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-[#0F0F0F] dark:text-[#F1F1F1]">
                  <span className="flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FF0000]" />
                    {uploadProgress < 100
                      ? 'Uploading media to Firebase Storage...'
                      : 'Saving video details to Firestore...'}
                  </span>
                  <span className="tabular-nums font-mono">{uploadProgress}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-neutral-200 dark:bg-[#2A2A2A] overflow-hidden">
                  <div
                    className="h-full bg-[#FF0000] transition-all duration-150"
                    style={{ width: `${Math.min(100, Math.max(0, uploadProgress))}%` }}
                  />
                </div>
              </div>
            )}

            <div className="pt-2 flex items-center gap-3">
              <button
                type="submit"
                disabled={isSubmitting}
                className="h-10 px-6 rounded-full bg-[#FF0000] hover:bg-[#CC0000] text-white text-sm font-semibold disabled:opacity-50 transition-colors flex items-center gap-2"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {isSubmitting ? `Uploading ${uploadProgress}%...` : 'Publish Video'}
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setActiveTab('content')}
                className="h-10 px-5 rounded-full bg-neutral-200 dark:bg-[#272727] text-sm font-medium disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </div>

          {/* Right Live Preview Column */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#161616] p-5">
              <h3 className="text-sm font-semibold text-[#0F0F0F] dark:text-[#F1F1F1] mb-3">
                Feed & Player Preview
              </h3>

              {(previewVideoUrl || directUrl) && (
                <video
                  ref={hiddenVideoRef}
                  src={sourceMode === 'file' ? previewVideoUrl : directUrl}
                  controls
                  crossOrigin="anonymous"
                  onLoadedMetadata={(e) => {
                    const dur = e.currentTarget.duration;
                    if (dur && Number.isFinite(dur)) {
                      setDuration(Math.round(dur));
                    }
                  }}
                  className="w-full aspect-video rounded-xl bg-black mb-4"
                />
              )}

              <div
                className={`mx-auto overflow-hidden rounded-xl bg-neutral-200 dark:bg-[#272727] flex items-center justify-center ${
                  videoType === 'short' ? 'max-w-[240px] aspect-[9/16]' : 'w-full aspect-video'
                }`}
              >
                {thumbnailPreviewUrl ? (
                  <img
                    src={thumbnailPreviewUrl}
                    alt="Thumbnail preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center px-4 text-xs text-neutral-500 dark:text-neutral-400">
                    <ImagePlus className="w-6 h-6 mx-auto mb-1.5 opacity-60" />
                    <p>Upload a thumbnail or capture a frame from your video</p>
                  </div>
                )}
              </div>

              <div className="mt-3.5">
                <p className="font-semibold text-sm text-[#0F0F0F] dark:text-[#F1F1F1] line-clamp-2">
                  {title.trim() || 'Untitled video'}
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 tabular-nums">
                  {channelDisplayName} · {category} · {formatDuration(duration)} ·{' '}
                  <span className="capitalize">{visibility}</span>
                </p>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* TAB 3: ANALYTICS */}
      {activeTab === 'analytics' && (
        <div className="mt-6 space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#161616] p-5">
              <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                Total Channel Views
              </p>
              <p className="text-2xl font-bold text-[#0F0F0F] dark:text-[#F1F1F1] mt-1.5 tabular-nums">
                {formatExactNumber(totalViews)}
              </p>
            </div>
            <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#161616] p-5">
              <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                Estimated Watch Time
              </p>
              <p className="text-2xl font-bold text-[#0F0F0F] dark:text-[#F1F1F1] mt-1.5 tabular-nums">
                {formatWatchHours(totalViews, avgDuration)}
              </p>
            </div>
            <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#161616] p-5">
              <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                Total Likes
              </p>
              <p className="text-2xl font-bold text-[#0F0F0F] dark:text-[#F1F1F1] mt-1.5 tabular-nums">
                {formatExactNumber(totalLikes)}
              </p>
            </div>
            <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#161616] p-5">
              <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                Subscribers
              </p>
              <p className="text-2xl font-bold text-[#0F0F0F] dark:text-[#F1F1F1] mt-1.5 tabular-nums">
                {formatExactNumber(channelSubscribers)}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#161616] p-5">
            <h2 className="text-base font-semibold text-[#0F0F0F] dark:text-[#F1F1F1] mb-4">
              Top Content Performance
            </h2>
            {ownerVideos.length === 0 ? (
              <p className="text-sm text-neutral-500 dark:text-neutral-400 py-6 text-center">
                Upload and publish videos to track views and audience engagement.
              </p>
            ) : (
              <div className="space-y-4">
                {[...ownerVideos]
                  .sort((a, b) => b.views - a.views)
                  .map((v) => {
                    const pct = totalViews > 0 ? Math.round((v.views / totalViews) * 100) : 0;
                    return (
                      <div key={v.id} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-4 text-sm">
                          <span className="font-medium text-[#0F0F0F] dark:text-[#F1F1F1] truncate">
                            {v.title}
                          </span>
                          <span className="text-xs font-mono text-neutral-500 dark:text-neutral-400 tabular-nums shrink-0">
                            {formatExactNumber(v.views)} views ({pct}%)
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-neutral-100 dark:bg-[#272727] overflow-hidden">
                          <div
                            className="h-full bg-[#FF0000] rounded-full"
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit Video Modal */}
      {editingVideo && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !isSavingEdit && setEditingVideo(null)}
        >
          <form
            onSubmit={handleSaveEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white dark:bg-[#212121] border border-neutral-200 dark:border-[#383838] rounded-2xl p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0F0F0F] dark:text-[#F1F1F1]">
                Edit Video Details
              </h2>
              <button
                type="button"
                disabled={isSavingEdit}
                onClick={() => setEditingVideo(null)}
                className="p-1.5 rounded-full hover:bg-neutral-100 dark:hover:bg-[#303030]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-500 mb-1">Title</label>
              <input
                type="text"
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-neutral-100 dark:bg-[#141414] border border-neutral-300 dark:border-[#383838] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-500 mb-1">
                Description
              </label>
              <textarea
                rows={3}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="w-full p-3 rounded-xl bg-neutral-100 dark:bg-[#141414] border border-neutral-300 dark:border-[#383838] text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-neutral-500 mb-1">
                  Category
                </label>
                <select
                  value={editCat}
                  onChange={(e) => setEditCat(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-neutral-100 dark:bg-[#141414] border border-neutral-300 dark:border-[#383838] text-sm"
                >
                  {VIDEO_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-500 mb-1">
                  Visibility
                </label>
                <select
                  value={editVis}
                  onChange={(e) => setEditVis(e.target.value as VideoVisibility)}
                  className="w-full h-10 px-3 rounded-xl bg-neutral-100 dark:bg-[#141414] border border-neutral-300 dark:border-[#383838] text-sm"
                >
                  <option value="public">Public</option>
                  <option value="unlisted">Unlisted</option>
                  <option value="private">Private</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {editThumbUrl ? (
                <img
                  src={editThumbUrl}
                  alt="Edit thumbnail"
                  referrerPolicy="no-referrer"
                  className="w-28 aspect-video rounded-lg object-cover bg-neutral-800"
                />
              ) : (
                <div className="w-28 aspect-video rounded-lg bg-neutral-200 dark:bg-[#2E2E2E] flex items-center justify-center text-xs text-neutral-500">
                  No cover
                </div>
              )}
              <label className="px-3.5 py-2 rounded-xl border border-neutral-300 dark:border-white/15 text-xs font-semibold cursor-pointer hover:bg-neutral-100 dark:hover:bg-[#2E2E2E]">
                Replace Thumbnail
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleThumbnailUpload(f, true);
                  }}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isSavingEdit}
                onClick={() => setEditingVideo(null)}
                className="px-4 py-2 rounded-full text-sm hover:bg-neutral-100 dark:hover:bg-[#303030]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingEdit}
                className="px-5 py-2 rounded-full bg-[#FF0000] text-white text-sm font-semibold hover:bg-[#CC0000] disabled:opacity-50 flex items-center gap-2"
              >
                {isSavingEdit && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
