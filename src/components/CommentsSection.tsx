import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDownWideNarrow, MessageSquareReply, ThumbsUp, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { VideoComment } from '../types/video';
import { formatRelativeTime } from '../utils/formatters';
import { ChannelAvatar } from './ChannelAvatar';

interface CommentsSectionProps {
  videoId: string;
}

export const CommentsSection: React.FC<CommentsSectionProps> = ({ videoId }) => {
  const {
    user,
    userChannel,
    subscribeToVideoComments,
    addComment,
    toggleLikeComment,
    deleteComment,
    openAuthModal,
  } = useApp();

  const [allComments, setAllComments] = useState<VideoComment[]>([]);
  const [sortBy, setSortBy] = useState<'top' | 'newest'>('top');
  const [newText, setNewText] = useState('');
  const [inputFocused, setInputFocused] = useState(false);
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [expandedReplies, setExpandedReplies] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const unsub = subscribeToVideoComments(videoId, setAllComments);
    return () => unsub();
  }, [subscribeToVideoComments, videoId]);

  const topLevelComments = useMemo(() => {
    const filtered = allComments.filter((c) => !c.parentId);
    return [...filtered].sort((a, b) => {
      if (sortBy === 'top') return b.likes.length - a.likes.length;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [allComments, sortBy]);

  const repliesByParent = useMemo(() => {
    const map: Record<string, VideoComment[]> = {};
    allComments
      .filter((c) => Boolean(c.parentId))
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      .forEach((rep) => {
        if (!rep.parentId) return;
        if (!map[rep.parentId]) map[rep.parentId] = [];
        map[rep.parentId].push(rep);
      });
    return map;
  }, [allComments]);

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('Sign in to post a comment');
      return;
    }
    if (!newText.trim()) return;
    await addComment(videoId, newText);
    setNewText('');
    setInputFocused(false);
  };

  const handleSubmitReply = async (e: React.FormEvent, commentId: string) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('Sign in to reply to comments');
      return;
    }
    if (!replyText.trim()) return;
    await addComment(videoId, replyText, commentId);
    setReplyText('');
    setReplyTargetId(null);
    setExpandedReplies((prev) => ({ ...prev, [commentId]: true }));
  };

  const currentAvatar = userChannel?.avatarUrl || user?.photoURL || '';
  const currentName = userChannel?.name || user?.displayName || 'Guest';

  return (
    <section className="mt-6" aria-label="Comments">
      <div className="flex items-center gap-6 mb-5">
        <h2 className="text-lg font-bold text-[#0F0F0F] dark:text-[#F1F1F1] tabular-nums">
          {allComments.length} {allComments.length === 1 ? 'Comment' : 'Comments'}
        </h2>

        <div className="flex items-center gap-1.5">
          <ArrowDownWideNarrow className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
          <button
            type="button"
            onClick={() => setSortBy('top')}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
              sortBy === 'top'
                ? 'bg-neutral-200 dark:bg-[#272727] text-[#0F0F0F] dark:text-white'
                : 'text-neutral-500 hover:text-[#0F0F0F] dark:hover:text-white'
            }`}
          >
            Top
          </button>
          <button
            type="button"
            onClick={() => setSortBy('newest')}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
              sortBy === 'newest'
                ? 'bg-neutral-200 dark:bg-[#272727] text-[#0F0F0F] dark:text-white'
                : 'text-neutral-500 hover:text-[#0F0F0F] dark:hover:text-white'
            }`}
          >
            Newest
          </button>
        </div>
      </div>

      {/* Add Comment Input */}
      <form onSubmit={handleSubmitComment} className="flex items-start gap-3 mb-7">
        <ChannelAvatar src={currentAvatar} name={currentName} sizeClass="w-10 h-10" />
        <div className="flex-1 min-w-0">
          <input
            type="text"
            value={newText}
            onFocus={() => {
              if (!user) {
                openAuthModal('Sign in to post a comment');
                return;
              }
              setInputFocused(true);
            }}
            onChange={(e) => setNewText(e.target.value)}
            placeholder={user ? 'Add a comment...' : 'Sign in to add a comment...'}
            className="w-full bg-transparent border-b border-neutral-300 dark:border-white/20 focus:border-[#0F0F0F] dark:focus:border-white pb-1.5 text-sm text-[#0F0F0F] dark:text-[#F1F1F1] placeholder:text-neutral-500 focus:outline-none transition-colors"
          />
          {(inputFocused || newText.trim()) && (
            <div className="flex items-center justify-end gap-2 mt-2.5">
              <button
                type="button"
                onClick={() => {
                  setNewText('');
                  setInputFocused(false);
                }}
                className="px-3.5 py-1.5 rounded-full text-xs font-medium text-[#0F0F0F] dark:text-[#F1F1F1] hover:bg-neutral-100 dark:hover:bg-[#272727]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!newText.trim()}
                className="px-4 py-1.5 rounded-full text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Comment
              </button>
            </div>
          )}
        </div>
      </form>

      {/* Comments List */}
      <div className="space-y-5">
        {topLevelComments.length === 0 ? (
          <p className="text-sm text-neutral-500 dark:text-neutral-400 py-4">
            No comments yet. Be the first to comment!
          </p>
        ) : (
          topLevelComments.map((comment) => {
            const isLiked = Boolean(user && comment.likes.includes(user.uid));
            const isAuthor = Boolean(user && comment.userId === user.uid);
            const replies = repliesByParent[comment.id] || [];
            const showReplies = expandedReplies[comment.id] ?? true;

            return (
              <div key={comment.id} className="flex items-start gap-3">
                <ChannelAvatar
                  src={comment.userAvatar}
                  name={comment.userName}
                  sizeClass="w-10 h-10"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-[#0F0F0F] dark:text-[#F1F1F1]">
                      {comment.userName}
                    </span>
                    <span className="text-neutral-500 dark:text-neutral-400">
                      {formatRelativeTime(comment.createdAt)}
                    </span>
                  </div>

                  <p className="mt-1 text-sm text-[#0F0F0F] dark:text-[#F1F1F1] leading-relaxed whitespace-pre-wrap">
                    {comment.text}
                  </p>

                  <div className="mt-2 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => void toggleLikeComment(videoId, comment.id, comment.likes)}
                      className={`flex items-center gap-1.5 text-xs px-2 py-1 -ml-2 rounded-full hover:bg-neutral-100 dark:hover:bg-[#272727] transition-colors ${
                        isLiked
                          ? 'text-blue-600 dark:text-blue-400 font-semibold'
                          : 'text-neutral-600 dark:text-neutral-400'
                      }`}
                    >
                      <ThumbsUp className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`} />
                      <span className="tabular-nums">
                        {comment.likes.length > 0 ? comment.likes.length : ''}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (!user) {
                          openAuthModal('Sign in to reply to comments');
                          return;
                        }
                        setReplyTargetId((prev) => (prev === comment.id ? null : comment.id));
                      }}
                      className="text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-[#0F0F0F] dark:hover:text-white px-2.5 py-1 rounded-full hover:bg-neutral-100 dark:hover:bg-[#272727] transition-colors"
                    >
                      Reply
                    </button>

                    {isAuthor && (
                      <button
                        type="button"
                        onClick={() => void deleteComment(videoId, comment.id)}
                        aria-label="Delete comment"
                        className="text-xs text-neutral-500 hover:text-[#FF0000] p-1 rounded-full"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {replyTargetId === comment.id && (
                    <form
                      onSubmit={(e) => handleSubmitReply(e, comment.id)}
                      className="mt-3 flex items-start gap-2.5"
                    >
                      <ChannelAvatar src={currentAvatar} name={currentName} sizeClass="w-7 h-7" />
                      <div className="flex-1">
                        <input
                          type="text"
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder={`Reply to ${comment.userName}...`}
                          autoFocus
                          className="w-full bg-transparent border-b border-neutral-300 dark:border-white/20 focus:border-[#0F0F0F] dark:focus:border-white pb-1 text-xs text-[#0F0F0F] dark:text-[#F1F1F1] focus:outline-none"
                        />
                        <div className="flex justify-end gap-2 mt-2">
                          <button
                            type="button"
                            onClick={() => {
                              setReplyTargetId(null);
                              setReplyText('');
                            }}
                            className="px-3 py-1 rounded-full text-xs hover:bg-neutral-100 dark:hover:bg-[#272727]"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={!replyText.trim()}
                            className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40"
                          >
                            Reply
                          </button>
                        </div>
                      </div>
                    </form>
                  )}

                  {replies.length > 0 && (
                    <div className="mt-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedReplies((prev) => ({
                            ...prev,
                            [comment.id]: !showReplies,
                          }))
                        }
                        className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 px-2.5 py-1 -ml-2.5 rounded-full flex items-center gap-1.5"
                      >
                        <MessageSquareReply className="w-3.5 h-3.5" />
                        {showReplies ? 'Hide' : 'View'} {replies.length}{' '}
                        {replies.length === 1 ? 'reply' : 'replies'}
                      </button>

                      {showReplies && (
                        <div className="mt-2.5 space-y-3 pl-2">
                          {replies.map((reply) => (
                            <div key={reply.id} className="flex items-start gap-2.5">
                              <ChannelAvatar
                                src={reply.userAvatar}
                                name={reply.userName}
                                sizeClass="w-7 h-7"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 text-xs">
                                  <span className="font-semibold text-[#0F0F0F] dark:text-[#F1F1F1]">
                                    {reply.userName}
                                  </span>
                                  <span className="text-neutral-500 dark:text-neutral-400">
                                    {formatRelativeTime(reply.createdAt)}
                                  </span>
                                </div>
                                <p className="mt-0.5 text-sm text-[#0F0F0F] dark:text-[#F1F1F1]">
                                  {reply.text}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
