// Ported from the website: src/pages/InboxPage.tsx
import { Div, T, Btn, Input, Icon as ZIcon } from '@/components/web';
import { Img, openLink } from '@/components/webExtra';
import React, { useState, useEffect, useMemo } from 'react';
import {
  Send,
  Bot,
  User as UserIcon,
  ShieldAlert,
  PhoneCall,
  AlertTriangle,
  UserCheck,
  RotateCcw,
  MoreVertical,
  EyeOff,
  X,
  MessageCircle,
  MessagesSquare,
  ExternalLink,
  Globe,
  Mail,
  Trash2,
  Reply,
  Eye,
} from 'lucide-react-native';
import { toast } from 'sonner-native';
import { ChannelIcon } from '@/components/ChannelIcon';
import { ChatMessage, Conversation, ConversationStatus, PlatformType } from '@/shared/types';
import { apiFetch } from '@/shared/lib/api';
import { deleteSupabaseCommentReply, setSupabaseCommentHidden } from '@/shared/lib/supabaseService';
import { AgentResponseRating } from '@/components/AgentResponseRating';
import { TakeoverSlider } from '@/components/TakeoverSlider';
import {
  HiddenConversationsMap,
  applyHiddenConversationsFilter,
  getHiddenConversationsMap,
  hideConversationInInbox,
} from '@/shared/lib/hiddenInboxConversations';
import { getHiddenMessageIds, hideMessageInInbox } from '@/shared/lib/hiddenInboxMessages';
interface InboxPageProps {
  workspaceId?: string | null;
  conversations: Conversation[];
  onUpdateConversation: (updated: Conversation) => void;
  onHideConversation?: (conversationId: string) => void;
}
type InboxFilterType = 'all' | 'unread' | 'human_needed' | 'human_handling';
type InboxViewType = 'chats' | 'comments';
const isCommentConversation = (conv?: Conversation | null) => conv?.surface === 'comment';
const FRONTEND_CONVERSATION_STATUS_STORAGE_KEY = 'zivofly_inbox_conv_status_overrides_v1';
export function renderConversationStatusBadge(status: ConversationStatus) {
  switch (status) {
    case 'human_needed':
      return (
        <Div className="inline-flex items-center gap-1 rounded-full bg-orange-500/15 border border-orange-500/35 px-2 py-0.5 text-[10px] font-bold text-orange-700 dark:text-orange-300 shrink-0">
          <Div className="size-1.5 rounded-full bg-orange-500 animate-pulse" />
          <T>Human Needed</T>
        </Div>
      );
    case 'human_takeover':
      return (
        <Div className="inline-flex items-center gap-1 rounded-full bg-blue-500/15 border border-blue-500/30 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:text-blue-300 shrink-0">
          <Div className="size-1.5 rounded-full bg-blue-500" />
          <T>Human Handling</T>
        </Div>
      );
    case 'resolved':
      return (
        <Div className="inline-flex items-center gap-1 rounded-full bg-neutral-500/10 border border-neutral-500/25 px-2 py-0.5 text-[10px] font-semibold text-neutral-600 dark:text-neutral-300 shrink-0">
          <Div className="size-1.5 rounded-full bg-neutral-400" />
          <T>Resolved</T>
        </Div>
      );
    case 'agent_active':
    default:
      return (
        <Div className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
          <Div className="size-1.5 rounded-full bg-emerald-500" />
          <T>AI Handling</T>
        </Div>
      );
  }
}
export const InboxPage: React.FC<InboxPageProps> = ({
  workspaceId,
  conversations,
  onUpdateConversation,
  onHideConversation,
}) => {
  const [hiddenConvMap, setHiddenConvMap] = useState<HiddenConversationsMap>(() =>
    getHiddenConversationsMap(workspaceId),
  );
  const [openMenuConvId, setOpenMenuConvId] = useState<string | null>(null);
  const [convPendingRemoval, setConvPendingRemoval] = useState<Conversation | null>(null);

  // Sync hidden conversation cutoffs when switching workspaces
  useEffect(() => {
    setHiddenConvMap(getHiddenConversationsMap(workspaceId));
    setOpenMenuConvId(null);
    setConvPendingRemoval(null);
  }, [workspaceId]);

  // Close open conversation dropdown menu or confirmation modal on Escape / outside click
  useEffect(() => {
    if (!openMenuConvId && !convPendingRemoval) return;
    const handleMouseDown = (event: MouseEvent) => {
      if (!openMenuConvId) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('[data-inbox-conv-menu]')) return;
      setOpenMenuConvId(null);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenuConvId(null);
        setConvPendingRemoval(null);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenuConvId, convPendingRemoval]);

  // Frontend status/unread/reason overrides so status transitions work seamlessly
  const [statusOverrides, setStatusOverrides] = useState<
    Record<
      string,
      {
        status?: ConversationStatus;
        handoffReason?: string;
        unread?: boolean;
      }
    >
  >(() => {
    try {
      const raw = localStorage.getItem(FRONTEND_CONVERSATION_STATUS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  // Exclude messages sent on/before removal cutoff; reopen conversation if newer messages arrive
  const displayConversations = useMemo(() => {
    const baseList = applyHiddenConversationsFilter(conversations || [], hiddenConvMap);
    return baseList
      .map((conv) => {
        const override = statusOverrides[conv.id];
        if (!override) return conv;
        return {
          ...conv,
          status: override.status ?? conv.status,
          handoffReason: override.handoffReason !== undefined ? override.handoffReason : conv.handoffReason,
          unread: override.unread !== undefined ? override.unread : conv.unread,
        };
      })
      .sort((a, b) => {
        const aMs = new Date(a.lastMessageTime).getTime();
        const bMs = new Date(b.lastMessageTime).getTime();
        return (Number.isFinite(bMs) ? bMs : 0) - (Number.isFinite(aMs) ? aMs : 0);
      });
  }, [conversations, statusOverrides, hiddenConvMap]);
  const [activeView, setActiveView] = useState<InboxViewType>('chats');
  const [activeFilter, setActiveFilter] = useState<InboxFilterType>('all');
  const [selectedConvId, setSelectedConvId] = useState<string>(displayConversations[0]?.id || '');
  const [messageText, setMessageText] = useState('');
  // Comments: a human reply goes either publicly under the comment or as a private DM (one at a time)
  const [commentReplyMode, setCommentReplyMode] = useState<'public' | 'dm'>('public');
  // Comments: the specific comment staff chose to reply to (null = the latest comment)
  const [replyTarget, setReplyTarget] = useState<{
    commentId: string;
    text: string;
  } | null>(null);
  const [replyPendingPlatformDelete, setReplyPendingPlatformDelete] = useState<string | null>(null);
  const [deletingReplyId, setDeletingReplyId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  // Comments: hide / unhide a customer's comment on Instagram
  const [hidingCommentId, setHidingCommentId] = useState<string | null>(null);

  // Chats (DMs, calls) and Comments (replies to comments on posts) are shown separately
  const chatConversations = useMemo(
    () => displayConversations.filter((c) => !isCommentConversation(c)),
    [displayConversations],
  );
  const commentConversations = useMemo(
    () => displayConversations.filter((c) => isCommentConversation(c)),
    [displayConversations],
  );
  const viewConversations = activeView === 'comments' ? commentConversations : chatConversations;

  // Live filter counts
  const unreadCount = useMemo(() => viewConversations.filter((c) => c.unread).length, [viewConversations]);
  const humanNeededCount = useMemo(
    () => viewConversations.filter((c) => c.status === 'human_needed').length,
    [viewConversations],
  );
  const humanHandlingCount = useMemo(
    () => viewConversations.filter((c) => c.status === 'human_takeover').length,
    [viewConversations],
  );

  // Filtered conversations list
  const filteredConversations = useMemo(() => {
    return viewConversations.filter((conv) => {
      if (activeFilter === 'unread') return conv.unread;
      if (activeFilter === 'human_needed') return conv.status === 'human_needed';
      if (activeFilter === 'human_handling') return conv.status === 'human_takeover';
      return true;
    });
  }, [viewConversations, activeFilter]);
  const [hiddenMsgIds, setHiddenMsgIds] = useState<Set<string>>(() => getHiddenMessageIds(workspaceId));
  const [msgPendingDelete, setMsgPendingDelete] = useState<string | null>(null);
  useEffect(() => {
    setHiddenMsgIds(getHiddenMessageIds(workspaceId));
  }, [workspaceId]);
  const handleDeleteMessage = (messageId: string) => {
    if (msgPendingDelete !== messageId) {
      setMsgPendingDelete(messageId);
      return;
    }
    setHiddenMsgIds(hideMessageInInbox(workspaceId, messageId));
    setMsgPendingDelete(null);
    toast.success('Deleted from Inbox.');
  };
  const renderMessageText = (m: ChatMessage) =>
    m.unsent ? (
      <Div className="italic opacity-70">This message was unsent by the customer.</Div>
    ) : (
      <T className="whitespace-pre-line">{m.text}</T>
    );

  // On comments: the customer's comment and public replies (staff or AI) are deleted on Instagram/Facebook.
  // Everything else (DMs, already-deleted comments) can only be removed from the Inbox view.
  const canDeleteOnPlatform = (m: ChatMessage) =>
    activeIsComment &&
    !m.publicReplyDeleted &&
    !m.unsent &&
    ((m.sender === 'customer' && !!m.comment?.commentId) ||
      (m.sender !== 'customer' && (m.replyKind === 'public' || m.replyKind === 'both')));
  const renderDeleteButton = (m: ChatMessage) => {
    const messageId = m.id;
    if (canDeleteOnPlatform(m)) {
      const pending = replyPendingPlatformDelete === messageId;
      const busy = deletingReplyId === messageId;
      const what = m.sender === 'customer' ? 'comment' : 'reply';
      return (
        <Btn
          onPress={() => handleDeletePublicReply(messageId)}
          disabled={busy}
          className={`self-center shrink-0 inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-[10px] font-semibold transition-opacity cursor-pointer disabled:opacity-60 ${pending || busy ? 'opacity-100 bg-red-600 text-white' : 'opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-red-600'}`}
        >
          <ZIcon as={Trash2} className="size-3.5" />
          {busy ? <T>Deleting...</T> : pending && <T>Delete everywhere?</T>}
        </Btn>
      );
    }
    return (
      <Btn
        onPress={() => handleDeleteMessage(messageId)}
        className={`self-center shrink-0 inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-[10px] font-semibold transition-opacity cursor-pointer ${msgPendingDelete === messageId ? 'opacity-100 bg-red-600 text-white' : 'opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-red-600'}`}
      >
        <ZIcon as={Trash2} className="size-3.5" />
        {msgPendingDelete === messageId && <T>{m.publicReplyDeleted ? 'Delete?' : 'Delete from Inbox?'}</T>}
      </Btn>
    );
  };
  const activeConv =
    filteredConversations.find((c) => c.id === selectedConvId) ||
    viewConversations.find((c) => c.id === selectedConvId) ||
    filteredConversations[0] ||
    viewConversations[0];
  const activeIsComment = isCommentConversation(activeConv);

  // Every comment conversation starts on Public reply
  useEffect(() => {
    setCommentReplyMode('public');
    setReplyTarget(null);
    setReplyPendingPlatformDelete(null);
  }, [activeConv?.id]);

  // Text of a customer comment, by its Instagram/Facebook comment id
  const commentTextById = useMemo(() => {
    const map = new Map<string, string>();
    (activeConv?.messages || []).forEach((m) => {
      if (m.sender === 'customer' && m.comment?.commentId) map.set(m.comment.commentId, m.text);
    });
    return map;
  }, [activeConv?.messages]);
  const platformLabel = activeConv?.platform === 'messenger' ? 'Facebook' : 'Instagram';

  // Delete a public comment reply (staff or AI) from Instagram/Facebook; it stays in the Inbox, marked deleted
  const handleDeletePublicReply = async (messageId: string) => {
    if (!activeConv || deletingReplyId) return;
    if (replyPendingPlatformDelete !== messageId) {
      setReplyPendingPlatformDelete(messageId);
      return;
    }
    setDeletingReplyId(messageId);
    try {
      const relatedIds = await deleteSupabaseCommentReply(activeConv.id, messageId);
      // One delete: gone on Instagram/Facebook AND from the Inbox. Deleting a customer's comment
      // also deletes the replies under it on the platform, so remove those from the Inbox too.
      const target = activeConv.messages.find((m) => m.id === messageId);
      const parentCommentId = target?.sender === 'customer' ? target.comment?.commentId : undefined;
      const toHide = new Set<string>([messageId, ...relatedIds]);
      if (parentCommentId) {
        activeConv.messages.forEach((m) => {
          if (m.sender !== 'customer' && m.replyToCommentId === parentCommentId) toHide.add(m.id);
        });
      }
      let hidden = hiddenMsgIds;
      toHide.forEach((id) => {
        hidden = hideMessageInInbox(workspaceId, id);
      });
      setHiddenMsgIds(hidden);
      applyConversationUpdate({
        ...activeConv,
        messages: activeConv.messages.map((m) =>
          toHide.has(m.id)
            ? {
                ...m,
                publicReplyDeleted: true,
              }
            : m,
        ),
      });
      if (replyTarget && parentCommentId === replyTarget.commentId) setReplyTarget(null);
      toast.success(
        parentCommentId
          ? `Comment and its replies deleted from ${platformLabel} and the Inbox.`
          : `Deleted from ${platformLabel} and the Inbox.`,
      );
    } catch (err: any) {
      toast.error(err?.message || 'Could not delete it. Please try again.');
    } finally {
      setDeletingReplyId(null);
      setReplyPendingPlatformDelete(null);
    }
  };

  // Hide or unhide a customer's comment on Instagram (hidden comments stay visible only to the commenter)
  const handleToggleHidden = async (m: ChatMessage) => {
    if (!activeConv || hidingCommentId) return;
    const hide = !m.comment?.hidden;
    setHidingCommentId(m.id);
    try {
      await setSupabaseCommentHidden(activeConv.id, m.id, hide);
      applyConversationUpdate({
        ...activeConv,
        messages: activeConv.messages.map((x) =>
          x.id === m.id
            ? {
                ...x,
                comment: {
                  ...(x.comment || {}),
                  hidden: hide,
                },
              }
            : x,
        ),
      });
      toast.success(hide ? 'Comment hidden on Instagram.' : 'Comment is visible on Instagram again.');
    } catch (err: any) {
      toast.error(err?.message || 'Could not change the comment. Please try again.');
    } finally {
      setHidingCommentId(null);
    }
  };

  // Keep selectedConvId valid when switching filters or hiding conversations
  useEffect(() => {
    if (filteredConversations.length === 0) {
      if (selectedConvId) {
        setSelectedConvId('');
      }
      return;
    }
    if (!filteredConversations.some((c) => c.id === selectedConvId)) {
      setSelectedConvId(filteredConversations[0].id);
    }
  }, [activeView, activeFilter, filteredConversations, selectedConvId]);
  const saveOverride = (
    convId: string,
    patch: {
      status?: ConversationStatus;
      handoffReason?: string;
      unread?: boolean;
    },
  ) => {
    setStatusOverrides((prev) => {
      const next = {
        ...prev,
        [convId]: {
          ...(prev[convId] || {}),
          ...patch,
        },
      };
      try {
        localStorage.setItem(FRONTEND_CONVERSATION_STATUS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage error
      }
      return next;
    });
  };
  const applyConversationUpdate = (updated: Conversation) => {
    saveOverride(updated.id, {
      status: updated.status,
      handoffReason: updated.handoffReason,
      unread: updated.unread,
    });
    onUpdateConversation(updated);
  };
  const handleSelectConversation = (conv: Conversation) => {
    setOpenMenuConvId(null);
    setSelectedConvId(conv.id);
    if (conv.unread) {
      applyConversationUpdate({
        ...conv,
        unread: false,
      });
    }
  };
  const handleConfirmRemoveFromInbox = () => {
    if (!convPendingRemoval) return;
    const targetId = convPendingRemoval.id;
    const nextHiddenMap = hideConversationInInbox(workspaceId, convPendingRemoval);
    setHiddenConvMap(nextHiddenMap);
    onHideConversation?.(targetId);
    if (selectedConvId === targetId) {
      const nextRemaining = filteredConversations.find((c) => c.id !== targetId);
      setSelectedConvId(nextRemaining?.id || '');
    }
    setConvPendingRemoval(null);
    setOpenMenuConvId(null);
    toast.success('Conversation removed from Inbox.');
  };
  const handleStatusChange = async (nextStatus: ConversationStatus, reason?: string) => {
    if (!activeConv) return;
    const nextHandoffReason =
      nextStatus === 'human_needed'
        ? reason || activeConv.handoffReason || 'AI agent flagged this conversation for human review.'
        : activeConv.handoffReason;
    const optimisticConv: Conversation = {
      ...activeConv,
      status: nextStatus,
      handoffReason: nextHandoffReason,
      unread: false,
    };

    // Update frontend state immediately
    applyConversationUpdate(optimisticConv);
    try {
      const res = await apiFetch(`/api/conversations/${activeConv.id}/takeover`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: nextStatus,
          handoffReason: nextHandoffReason,
          conversation: optimisticConv,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.conversation) {
          applyConversationUpdate({
            ...optimisticConv,
            ...data.conversation,
            status: nextStatus,
            handoffReason: nextHandoffReason,
          });
        }
      }
    } catch {
      // Frontend state is already updated
    }
    if (nextStatus === 'human_takeover') {
      toast.success('Conversation status updated to Human Handling. AI auto-replies are paused.');
    } else if (nextStatus === 'agent_active') {
      toast.success('Conversation returned to AI Handling. Automatic replies resumed.');
    } else if (nextStatus === 'human_needed') {
      toast.warning('Conversation flagged as Human Needed. AI auto-replies paused.');
    } else if (nextStatus === 'resolved') {
      toast.info('Conversation marked as Resolved.');
    }
  };
  const handleTakeoverSwitch = async (target: 'human' | 'agent') => {
    await handleStatusChange(target === 'human' ? 'human_takeover' : 'agent_active');
  };
  const handleMessageFeedback = async (
    messageId: string,
    rating: number,
    feedback: string,
    tags: string[] = [],
  ): Promise<void> => {
    if (!activeConv) {
      throw new Error('No active conversation selected.');
    }
    const targetMsg = activeConv.messages.find((m) => m.id === messageId);
    const res = await apiFetch(`/api/conversations/${activeConv.id}/feedback`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        agentId: activeConv.agentId || null,
        messageId,
        feedbackId: targetMsg?.feedbackId || null,
        rating,
        feedbackComment: feedback,
        tags,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || `Failed to save feedback (HTTP ${res.status}).`);
    }
    if (data?.conversation) {
      applyConversationUpdate(data.conversation);
      return;
    }
    const savedFb = data?.feedback;
    const updatedMessages = activeConv.messages.map((m) =>
      m.id === messageId
        ? {
            ...m,
            rating: savedFb?.rating ?? rating,
            feedback: savedFb?.comment ?? feedback,
            feedbackTags: Array.isArray(savedFb?.tags) ? savedFb.tags : tags,
            feedbackId: savedFb?.id ?? m.feedbackId,
            feedbackCreatedAt: savedFb?.created_at ?? new Date().toISOString(),
          }
        : m,
    );
    applyConversationUpdate({
      ...activeConv,
      messages: updatedMessages,
    });
  };
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim() || !activeConv || sending) return;
    const content = messageText.trim();
    setMessageText('');
    setSending(true);
    const nowIso = new Date().toISOString();
    // Inbox replies always go out as the business's human staff
    const effectiveSender = 'human' as const;
    const newMsg = {
      id: `msg_${Date.now()}`,
      sender: effectiveSender,
      text: content,
      timestamp: nowIso,
    };
    try {
      const res = await apiFetch(`/api/conversations/${activeConv.id}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          role: effectiveSender,
          sender: effectiveSender,
          content,
          text: content,
          ...(activeIsComment && effectiveSender === 'human'
            ? {
                reply_mode: commentReplyMode,
              }
            : {}),
          ...(activeIsComment && replyTarget
            ? {
                comment_id: replyTarget.commentId,
              }
            : {}),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.conversation) {
          applyConversationUpdate({
            ...data.conversation,
            status: activeConv.status,
            handoffReason: activeConv.handoffReason,
          });
          setSending(false);
          return;
        }
        if (data?.message) {
          const savedMsg = {
            ...newMsg,
            ...data.message,
          };
          setReplyTarget(null);
          applyConversationUpdate({
            ...activeConv,
            messages: [...activeConv.messages, savedMsg],
            lastMessageText: savedMsg.text || content,
            lastMessageTime: savedMsg.timestamp || nowIso,
          });
          setSending(false);
          return;
        }
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData?.error || 'Failed to send message.');
        setSending(false);
        return;
      }
    } catch {
      // Fallback to local message append for frontend-only conversations
    }
    const nextMessages = [...activeConv.messages, newMsg];
    applyConversationUpdate({
      ...activeConv,
      messages: nextMessages,
      lastMessageText: content,
      lastMessageTime: nowIso,
    });
    setSending(false);
  };
  return (
    <Div className="space-y-6">
      {/* Top Header */}
      <Div className="flex flex-wrap items-center justify-between gap-4">
        <Div>
          <T className="text-4xl font-normal tracking-tight text-foreground">Inbox</T>
          <Div className="mt-1 text-sm text-muted-foreground">
            Every conversation your agent handled, across all channels.
          </Div>
        </Div>
      </Div>

      {/* Chats / Comments Tabs */}
      <Div className="flex w-fit rounded-xl border border-border bg-secondary/30 p-1">
        {(
          [
            {
              id: 'chats',
              label: 'Chats',
              Icon: MessagesSquare,
              count: chatConversations.length,
            },
            {
              id: 'comments',
              label: 'Comments',
              Icon: MessageCircle,
              count: commentConversations.length,
            },
          ] as const
        ).map(({ id, label, Icon, count }) => (
          <Btn
            key={id}
            onPress={() => {
              setActiveView(id);
              setActiveFilter('all');
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer ${activeView === id ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}
          >
            <ZIcon as={Icon} className="size-3.5" />
            <T>{label}</T>
            <Div
              className={`rounded-full px-1.5 py-0.2 text-[10px] font-mono ${activeView === id ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground'}`}
            >
              {count}
            </Div>
          </Btn>
        ))}
      </Div>

      {/* Inbox Status Filters Bar */}
      <Div className="flex flex-wrap items-center gap-2 border-b border-border pb-4">
        <Btn
          onPress={() => setActiveFilter('all')}
          className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${activeFilter === 'all' ? 'border-primary bg-primary text-primary-foreground shadow-2xs' : 'border-border bg-card text-foreground hover:bg-accent'}`}
        >
          <T>All</T>
          <Div
            className={`rounded-full px-1.5 py-0.2 text-[10px] font-mono ${activeFilter === 'all' ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
          >
            {viewConversations.length}
          </Div>
        </Btn>

        <Btn
          onPress={() => setActiveFilter('unread')}
          className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${activeFilter === 'unread' ? 'border-primary bg-primary text-primary-foreground shadow-2xs' : 'border-border bg-card text-foreground hover:bg-accent'}`}
        >
          <T>Unread</T>
          <Div
            className={`rounded-full px-1.5 py-0.2 text-[10px] font-mono ${activeFilter === 'unread' ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
          >
            {unreadCount}
          </Div>
        </Btn>

        <Btn
          onPress={() => setActiveFilter('human_needed')}
          className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${activeFilter === 'human_needed' ? 'border-orange-600 bg-orange-600 text-white shadow-2xs' : 'border-orange-500/35 bg-orange-500/10 text-orange-700 dark:text-orange-300 hover:bg-orange-500/20'}`}
        >
          <Div className={`size-2 rounded-full ${activeFilter === 'human_needed' ? 'bg-white' : 'bg-orange-500'}`} />
          <T>Human Needed</T>
          <Div
            className={`rounded-full px-1.5 py-0.2 text-[10px] font-mono font-bold ${activeFilter === 'human_needed' ? 'bg-white/20 text-white' : 'bg-orange-500/20 text-orange-800 dark:text-orange-200'}`}
          >
            {humanNeededCount}
          </Div>
        </Btn>

        <Btn
          onPress={() => setActiveFilter('human_handling')}
          className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${activeFilter === 'human_handling' ? 'border-blue-600 bg-blue-600 text-white shadow-2xs' : 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300 hover:bg-blue-500/20'}`}
        >
          <Div className={`size-2 rounded-full ${activeFilter === 'human_handling' ? 'bg-white' : 'bg-blue-500'}`} />
          <T>Human Handling</T>
          <Div
            className={`rounded-full px-1.5 py-0.2 text-[10px] font-mono font-bold ${activeFilter === 'human_handling' ? 'bg-white/20 text-white' : 'bg-blue-500/20 text-blue-800 dark:text-blue-200'}`}
          >
            {humanHandlingCount}
          </Div>
        </Btn>
      </Div>

      {/* Master Detail Split */}
      <Div className="grid gap-5 lg:grid-cols-[22rem_1fr]">
        {/* Left Column: Conversations List */}
        <Div className="space-y-2.5">
          {filteredConversations.length === 0 ? (
            <Div className="surface-card p-6 text-center text-sm text-muted-foreground">
              {viewConversations.length === 0
                ? activeView === 'comments'
                  ? 'No comments yet. When someone comments on your Instagram or Facebook posts, it will appear here. Comments with your keywords get an automatic reply; you can answer the rest yourself.'
                  : 'No conversations yet. Customer conversations from your connected channels will appear here.'
                : 'No conversations matching this filter.'}
            </Div>
          ) : (
            filteredConversations.map((conv) => {
              const isSelected = activeConv?.id === conv.id;
              const isHumanNeeded = conv.status === 'human_needed';
              const isMenuOpen = openMenuConvId === conv.id;
              return (
                <Div
                  key={conv.id}
                  onPress={() => handleSelectConversation(conv)}
                  className={`relative w-full rounded-2xl border p-4 text-left transition-all cursor-pointer ${isMenuOpen ? 'z-20' : ''} ${isHumanNeeded ? (isSelected ? 'border-orange-500 bg-orange-500/10 ring-1 ring-orange-500 shadow-xs' : 'border-orange-500/40 bg-orange-500/[0.06] dark:bg-orange-500/10 hover:border-orange-500/60') : isSelected ? 'surface-card border-primary ring-1 ring-primary' : 'surface-card hover:border-border/80'}`}
                >
                  {/* Top Row: Customer Name + Status Badge + Three-Dot Menu */}
                  <Div className="flex items-start justify-between gap-2">
                    <Div className="flex items-center gap-1.5 min-w-0">
                      {conv.unread && <Div className="size-2 rounded-full bg-primary shrink-0" />}
                      <T className="font-semibold text-sm text-foreground truncate">{conv.customerName}</T>
                    </Div>
                    <Div className="flex items-center gap-1 shrink-0">
                      {renderConversationStatusBadge(conv.status)}
                      <Div className="relative" onPress={(e) => e.stopPropagation()}>
                        <Btn
                          onPress={(e) => {
                            e.stopPropagation();
                            setOpenMenuConvId((prev) => (prev === conv.id ? null : conv.id));
                          }}
                          className={`inline-flex size-6 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground transition-colors cursor-pointer ${isMenuOpen ? 'bg-accent text-foreground' : ''}`}
                        >
                          <ZIcon as={MoreVertical} className="size-3.5" />
                        </Btn>

                        {isMenuOpen && (
                          <Div className="absolute right-0 top-full z-30 mt-1 w-48 rounded-xl border border-border bg-card p-1 shadow-lg">
                            <Btn
                              onPress={(e) => {
                                e.stopPropagation();
                                setOpenMenuConvId(null);
                                setConvPendingRemoval(conv);
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-foreground hover:bg-accent transition-colors cursor-pointer"
                            >
                              <ZIcon as={EyeOff} className="size-3.5 text-muted-foreground shrink-0" />
                              <T>Remove from Inbox</T>
                            </Btn>
                          </Div>
                        )}
                      </Div>
                    </Div>
                  </Div>

                  {/* Second Row: Channel Icon + Handle + Timestamp */}
                  <Div className="mt-1.5 flex items-center justify-between gap-2">
                    <Div className="flex items-center gap-1.5 min-w-0">
                      <ChannelIcon channel={conv.platform as PlatformType} size={14} />
                      <T className="text-xs text-muted-foreground truncate">{conv.customerHandle}</T>
                    </Div>
                    <Div className="text-[10px] font-mono text-muted-foreground shrink-0">
                      {new Date(conv.lastMessageTime).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Div>
                  </Div>

                  {/* Comment label (comments on posts, not chats) */}
                  {isCommentConversation(conv) && (
                    <Div className="mt-2 inline-flex items-center gap-1 rounded-full border border-border bg-secondary/40 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                      <ZIcon as={MessageCircle} className="size-3" />
                      <T>Comment on your post</T>
                    </Div>
                  )}

                  {/* Message Preview */}
                  <Div className="mt-2 text-xs text-muted-foreground line-clamp-1">
                    {conv.lastMessageText || 'No message yet'}
                  </Div>

                  {/* Handoff Reason (when Human Needed & reason available) */}
                  {isHumanNeeded && conv.handoffReason && (
                    <Div className="mt-2.5 flex items-start gap-1.5 rounded-lg border border-orange-500/30 bg-orange-500/10 px-2.5 py-1.5 text-[11px] text-orange-800 dark:text-orange-200">
                      <ZIcon
                        as={AlertTriangle}
                        className="size-3.5 text-orange-600 dark:text-orange-400 shrink-0 mt-0.5"
                      />
                      <T className="line-clamp-2 leading-snug">
                        <T className="font-semibold font-semibold">Reason:</T> {conv.handoffReason}
                      </T>
                    </Div>
                  )}
                </Div>
              );
            })
          )}
        </Div>

        {/* Right Column: Active Conversation */}
        {activeConv ? (
          <Div className="surface-card flex flex-col h-[640px] overflow-hidden">
            {/* Header */}
            <Div className="border-b border-border bg-secondary/20 p-4 flex flex-wrap items-center justify-between gap-3">
              <Div className="flex items-center gap-3">
                <Div className="size-10 rounded-full bg-accent flex items-center justify-center shrink-0">
                  <ChannelIcon channel={activeConv.platform as PlatformType} size={20} />
                </Div>
                <Div>
                  <Div className="flex flex-wrap items-center gap-2">
                    <T className="text-base font-semibold text-foreground">{activeConv.customerName}</T>
                    {renderConversationStatusBadge(activeConv.status)}
                  </Div>
                  <Div className="text-xs text-muted-foreground mt-0.5">
                    {activeConv.customerHandle} • {activeConv.platform}
                    {activeIsComment && ' • Comments on your posts'}
                  </Div>
                </Div>
              </Div>

              {/* Conversation Status Actions & Takeover Controls */}
              <Div className="flex flex-wrap items-center gap-2">
                {activeConv.platform === 'call' ? (
                  <Div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 text-xs font-semibold select-none">
                    <ZIcon
                      as={PhoneCall}
                      className="size-3.5 text-amber-600 dark:text-amber-400 animate-pulse shrink-0"
                    />
                    <T>Voice Call • Handled by AI Agent</T>
                  </Div>
                ) : (
                  <>
                    {activeConv.status === 'resolved' && (
                      <Btn
                        onPress={() => handleStatusChange('agent_active')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 transition-colors cursor-pointer"
                      >
                        <ZIcon as={RotateCcw} className="size-3.5" />
                        <T>Return to AI Handling</T>
                      </Btn>
                    )}

                    <TakeoverSlider status={activeConv.status} onChange={handleTakeoverSwitch} />
                  </>
                )}
              </Div>
            </Div>

            {/* PROMINENT BANNER FOR HUMAN NEEDED CONVERSATIONS */}
            {activeConv.platform !== 'call' && activeConv.status === 'human_needed' && (
              <Div className="bg-orange-500/10 border-b border-orange-500/30 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <Div className="flex items-start gap-3">
                  <Div className="flex size-9 items-center justify-center rounded-xl bg-orange-500/20 text-orange-600 dark:text-orange-400 border border-orange-500/30 shrink-0 mt-0.5">
                    <ZIcon as={AlertTriangle} className="size-4.5" />
                  </Div>
                  <Div className="space-y-0.5">
                    <Div className="text-sm font-bold text-orange-900 dark:text-orange-200">
                      Human assistance required
                    </Div>
                    <T className="text-xs text-orange-800/90 dark:text-orange-300/90">
                      The AI has paused automatic replies in this conversation. Take over to respond to the customer.
                    </T>
                    {activeConv.handoffReason && (
                      <Div className="text-[11px] font-medium text-orange-900/80 dark:text-orange-200/80 pt-0.5">
                        Reason: {activeConv.handoffReason}
                      </Div>
                    )}
                  </Div>
                </Div>

                <Div className="flex items-center gap-2 shrink-0">
                  <Btn
                    onPress={() => handleStatusChange('human_takeover')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 text-xs font-bold shadow-xs transition-colors cursor-pointer"
                  >
                    <ZIcon as={UserCheck} className="size-3.5" />
                    <T>Take Over Conversation</T>
                  </Btn>
                  <Btn
                    onPress={() => handleStatusChange('agent_active')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-orange-500/30 bg-background/80 hover:bg-background px-3 py-2 text-xs font-semibold text-foreground transition-colors cursor-pointer"
                  >
                    <ZIcon as={Bot} className="size-3.5 text-emerald-600" />
                    <T>Return to AI Handling</T>
                  </Btn>
                </Div>
              </Div>
            )}

            {/* BANNER FOR HUMAN HANDLING CONVERSATIONS */}
            {activeConv.platform !== 'call' && activeConv.status === 'human_takeover' && (
              <Div className="bg-blue-500/10 border-b border-blue-500/25 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <Div className="flex items-center gap-2.5 text-xs text-blue-900 dark:text-blue-200">
                  <ZIcon as={ShieldAlert} className="size-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <Div>
                    <T className="font-bold">Human Handling:</T>{' '}
                    <T>
                      You are handling this conversation. The AI agent will not automatically respond while you are
                      active.
                    </T>
                  </Div>
                </Div>

                <Btn
                  onPress={() => handleStatusChange('agent_active')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-1.5 text-xs font-semibold shadow-2xs transition-colors cursor-pointer shrink-0"
                >
                  <ZIcon as={Bot} className="size-3.5" />
                  <T>Return to AI Handling</T>
                </Btn>
              </Div>
            )}

            {/* Messages Thread */}
            <Div className="flex-1 overflow-y-auto p-4 space-y-3.5">
              {activeConv.messages
                // Comments and public replies that still exist on Instagram/Facebook are always shown
                // (older versions of the app could only hide them), so they can be deleted for real.
                .filter((m) => !hiddenMsgIds.has(m.id) || canDeleteOnPlatform(m))
                .map((m) => {
                  const isCustomer = m.sender === 'customer';
                  const isAgent = m.sender === 'agent';
                  const replyTag =
                    activeIsComment && !isCustomer ? (
                      <Div className="mt-1.5 flex flex-wrap gap-1">
                        {(m.replyKind === 'public' || m.replyKind === 'both') && (
                          <Div className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-semibold">
                            <ZIcon as={Globe} className="size-3" />
                            <T>Public reply</T>
                          </Div>
                        )}
                        {(m.replyKind === 'dm' || m.replyKind === 'both') && (
                          <Div className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-semibold">
                            <ZIcon as={Mail} className="size-3" />
                            <T>Sent as DM</T>
                          </Div>
                        )}
                        {m.publicReplyDeleted && (
                          <Div className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-semibold">
                            <ZIcon as={Trash2} className="size-3" />
                            <T>Public reply deleted from {platformLabel}</T>
                          </Div>
                        )}
                      </Div>
                    ) : null;
                  const replyRef =
                    activeIsComment && !isCustomer && m.replyToCommentId && commentTextById.get(m.replyToCommentId) ? (
                      <Div className="mb-1.5 rounded-lg border-l-2 border-white/60 bg-white/15 px-2 py-1 text-[11px] opacity-90">
                        <Div className="flex items-center gap-1 font-semibold">
                          <ZIcon as={Reply} className="size-3" />
                          <T>Reply to {activeConv.customerName}'s comment</T>
                        </Div>
                        <T className="line-clamp-2">{commentTextById.get(m.replyToCommentId)}</T>
                      </Div>
                    ) : null;
                  if (isCustomer && activeIsComment) {
                    const c = m.comment;
                    return (
                      <Div key={m.id} className="group flex gap-2.5 justify-start">
                        <Div className="size-7 rounded-full bg-accent flex items-center justify-center shrink-0 mt-0.5">
                          <ZIcon as={MessageCircle} className="size-3.5 text-muted-foreground" />
                        </Div>
                        <Div className="max-w-[78%] rounded-2xl rounded-tl-none border border-border bg-secondary/60 p-3 text-sm leading-relaxed text-foreground">
                          <Div className="flex items-center gap-1.5 mb-2 text-[10px] font-semibold text-muted-foreground">
                            <ZIcon as={MessageCircle} className="size-3" />
                            <T>Comment on your post</T>
                            <T>•</T>
                            <T className="font-normal">
                              {new Date(m.timestamp).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </T>
                          </Div>
                          <Div className="flex items-start gap-3">
                            {c?.postThumbnailUrl && (
                              <Img
                                src={c.postThumbnailUrl}
                                alt="Post"
                                className="size-12 rounded-lg object-cover border border-border shrink-0"
                                onError={(e) => {
                                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                                }}
                              />
                            )}
                            <Div className="min-w-0">
                              <Div className="text-[11px] text-muted-foreground">
                                {activeConv.customerName} commented:
                              </Div>
                              {c?.hidden && !m.publicReplyDeleted && (
                                <Div className="mb-1 inline-flex items-center gap-1 rounded-full bg-background px-2 py-0.5 text-[10px] font-semibold text-muted-foreground border border-border">
                                  <ZIcon as={EyeOff} className="size-3" />
                                  <T>Hidden on Instagram</T>
                                </Div>
                              )}
                              {m.publicReplyDeleted && (
                                <Div className="mb-1 inline-flex items-center gap-1 rounded-full bg-background px-2 py-0.5 text-[10px] font-semibold text-muted-foreground border border-border">
                                  <ZIcon as={Trash2} className="size-3" />
                                  <T>Deleted from {platformLabel}</T>
                                </Div>
                              )}
                              {renderMessageText(m)}
                            </Div>
                          </Div>
                          <Div className="mt-2 flex flex-wrap items-center gap-3">
                            {c?.commentId && !m.unsent && !m.publicReplyDeleted && (
                              <Btn
                                onPress={() =>
                                  setReplyTarget({
                                    commentId: c.commentId!,
                                    text: m.text,
                                  })
                                }
                                className={`inline-flex items-center gap-1 text-[11px] font-semibold hover:underline cursor-pointer ${replyTarget?.commentId === c.commentId ? 'text-foreground' : 'text-primary'}`}
                              >
                                <ZIcon as={Reply} className="size-3" />
                                <T>{replyTarget?.commentId === c.commentId ? 'Replying to this' : 'Reply'}</T>
                              </Btn>
                            )}
                            {c?.commentId &&
                              activeConv.platform === 'instagram' &&
                              !m.unsent &&
                              !m.publicReplyDeleted && (
                                <Btn
                                  onPress={() => handleToggleHidden(m)}
                                  disabled={hidingCommentId === m.id}
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground hover:underline cursor-pointer disabled:opacity-60"
                                >
                                  {c.hidden ? (
                                    <ZIcon as={Eye} className="size-3" />
                                  ) : (
                                    <ZIcon as={EyeOff} className="size-3" />
                                  )}
                                  <T>{hidingCommentId === m.id ? 'Saving...' : c.hidden ? 'Unhide' : 'Hide'}</T>
                                </Btn>
                              )}
                            {c?.postPermalink && (
                              <Btn
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                                onPress={() => openLink(c.postPermalink)}
                              >
                                <ZIcon as={ExternalLink} className="size-3" />
                                <T>View on {activeConv.platform === 'messenger' ? 'Facebook' : 'Instagram'}</T>
                              </Btn>
                            )}
                          </Div>
                        </Div>
                        {renderDeleteButton(m)}
                      </Div>
                    );
                  }
                  return (
                    <Div key={m.id} className={`group flex gap-2.5 ${isCustomer ? 'justify-start' : 'justify-end'}`}>
                      {!isCustomer && renderDeleteButton(m)}
                      {isCustomer && (
                        <Div className="size-7 rounded-full bg-accent flex items-center justify-center shrink-0 mt-0.5">
                          <ZIcon as={UserIcon} className="size-3.5 text-muted-foreground" />
                        </Div>
                      )}

                      {isAgent && activeIsComment ? (
                        // Comments section: no rating stars on AI replies (ratings stay in Chats)
                        <Div className="max-w-[78%]">
                          <Div className="rounded-2xl rounded-tr-none px-4 py-2.5 text-sm leading-relaxed bg-primary text-primary-foreground shadow-xs">
                            <Div className="flex items-center gap-1.5 mb-1 text-[10px] opacity-75">
                              <T className="font-semibold">{activeConv.agentName || 'AI Agent'}</T>
                              <T>•</T>
                              <T>
                                {new Date(m.timestamp).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </T>
                            </Div>
                            {replyRef}
                            {renderMessageText(m)}
                            {replyTag}
                          </Div>
                        </Div>
                      ) : isAgent ? (
                        <AgentResponseRating
                          messageId={m.id}
                          messageText={m.text}
                          rating={m.rating}
                          feedback={m.feedback}
                          feedbackTags={m.feedbackTags}
                          feedbackCreatedAt={m.feedbackCreatedAt}
                          onUpdateFeedback={handleMessageFeedback}
                          align="right"
                          className="max-w-[78%]"
                        >
                          <Div className="rounded-2xl rounded-tr-none px-4 py-2.5 text-sm leading-relaxed bg-primary text-primary-foreground shadow-xs">
                            <Div className="flex items-center gap-1.5 mb-1 text-[10px] opacity-75">
                              <T className="font-semibold">{activeConv.agentName || 'AI Agent'}</T>
                              <T>•</T>
                              <T>
                                {new Date(m.timestamp).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </T>
                            </Div>
                            {replyRef}
                            {renderMessageText(m)}
                            {replyTag}
                          </Div>
                        </AgentResponseRating>
                      ) : (
                        <Div
                          className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${isCustomer ? 'bg-secondary text-foreground rounded-tl-none' : 'bg-blue-600 text-white rounded-tr-none'}`}
                        >
                          <Div className="flex items-center gap-1.5 mb-1 text-[10px] opacity-75">
                            <T>{isCustomer ? activeConv.customerName : 'You (Human Staff)'}</T>
                            <T>•</T>
                            <T>
                              {new Date(m.timestamp).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </T>
                          </Div>
                          {replyRef}
                          {renderMessageText(m)}
                          {replyTag}
                        </Div>
                      )}

                      {isCustomer && renderDeleteButton(m)}

                      {!isCustomer && (
                        <Div
                          className={`size-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${isAgent ? 'bg-primary/20 text-primary' : 'bg-blue-500/20 text-blue-700 dark:text-blue-300'}`}
                        >
                          {isAgent ? (
                            <ZIcon as={Bot} className="size-3.5" />
                          ) : (
                            <ZIcon as={UserIcon} className="size-3.5" />
                          )}
                        </Div>
                      )}
                    </Div>
                  );
                })}
            </Div>

            {/* Composer Bar */}
            {activeConv.platform === 'call' ? (
              <Div className="border-t border-border p-3.5 px-4 bg-muted/30 text-xs text-muted-foreground flex items-center justify-between">
                <Div className="flex items-center gap-2">
                  <ZIcon as={PhoneCall} className="size-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <T>
                    Live voice call session • The AI Voice Agent handles the call in real time. Human takeover is
                    unavailable during voice calls.
                  </T>
                </Div>
                <Div className="text-[11px] font-medium text-foreground/80 bg-background px-2 py-0.5 rounded-md border border-border shrink-0">
                  AI Voice Active
                </Div>
              </Div>
            ) : (
              <Div className="border-t border-border p-3 bg-background">
                {activeIsComment && replyTarget && (
                  <Div className="mb-2 flex items-start justify-between gap-2 rounded-lg border-l-2 border-primary bg-secondary/40 px-3 py-1.5">
                    <Div className="min-w-0 text-[11px]">
                      <Div className="flex items-center gap-1 font-semibold text-foreground">
                        <ZIcon as={Reply} className="size-3" />
                        <T>Replying to {activeConv.customerName}'s comment</T>
                      </Div>
                      <T className="text-muted-foreground line-clamp-2">{replyTarget.text}</T>
                    </Div>
                    <Btn
                      onPress={() => setReplyTarget(null)}
                      className="shrink-0 inline-flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition-colors cursor-pointer"
                    >
                      <ZIcon as={X} className="size-3.5" />
                    </Btn>
                  </Div>
                )}
                {activeIsComment && (
                  <Div className="flex items-center justify-between gap-2 mb-2 px-1">
                    <T className="text-[11px] text-muted-foreground">Reply as:</T>
                    <Div className="flex rounded-md border border-border p-0.5 bg-secondary/30">
                      <Btn
                        onPress={() => setCommentReplyMode('public')}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded transition-colors cursor-pointer ${commentReplyMode === 'public' ? 'bg-background font-medium text-foreground shadow-xs' : 'text-muted-foreground'}`}
                      >
                        <ZIcon as={Globe} className="size-3" />
                        Public reply
                      </Btn>
                      <Btn
                        onPress={() => setCommentReplyMode('dm')}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded transition-colors cursor-pointer ${commentReplyMode === 'dm' ? 'bg-background font-medium text-foreground shadow-xs' : 'text-muted-foreground'}`}
                      >
                        <ZIcon as={Mail} className="size-3" />
                        Private DM
                      </Btn>
                    </Div>
                  </Div>
                )}
                {activeIsComment && commentReplyMode === 'dm' && (
                  <Div className="mb-2 px-1 text-[11px] text-muted-foreground">
                    Sends a private message to the commenter. Meta allows only one private DM per comment, within 7 days
                    of the comment.
                  </Div>
                )}

                <Div className="flex items-center gap-2">
                  <Input
                    value={messageText}
                    onChangeText={(v: string) =>
                      ((e) => setMessageText(e.target.value))({
                        target: {
                          value: v,
                        },
                      } as any)
                    }
                    placeholder={
                      activeIsComment
                        ? commentReplyMode === 'dm'
                          ? 'Type a private DM to the person who commented...'
                          : replyTarget
                            ? 'Type a public reply to this comment...'
                            : 'Type a public reply to their latest comment...'
                        : 'Type your reply...'
                    }
                    className="flex-1 rounded-lg border border-border bg-background px-3.5 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                  />
                  <Btn
                    disabled={sending || !messageText.trim()}
                    className="size-9 rounded-lg bg-primary text-primary-foreground flex items-center justify-center hover:opacity-95 transition-opacity disabled:opacity-40 shrink-0 cursor-pointer"
                    onPress={() =>
                      handleSendMessage({
                        preventDefault: () => {},
                      } as any)
                    }
                  >
                    <ZIcon as={Send} className="size-4" />
                  </Btn>
                </Div>
              </Div>
            )}
          </Div>
        ) : (
          <Div className="surface-card p-12 text-center text-sm text-muted-foreground">
            {displayConversations.length === 0
              ? 'Your inbox is empty. Messages from connected channels will appear here automatically.'
              : 'Select a conversation to inspect messages.'}
          </Div>
        )}
      </Div>

      {/* Remove from Inbox Confirmation Dialog */}
      {convPendingRemoval && (
        <Div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          onPress={() => setConvPendingRemoval(null)}
        >
          <Div
            className="surface-card w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-4"
            onPress={(e) => e.stopPropagation()}
          >
            <Div className="flex items-start justify-between gap-3">
              <Div className="flex items-center gap-3">
                <Div className="size-10 rounded-xl bg-secondary border border-border flex items-center justify-center text-foreground shrink-0">
                  <ZIcon as={EyeOff} className="size-5" />
                </Div>
                <Div>
                  <T className="text-base font-semibold text-foreground">Remove from Inbox</T>
                  <T className="text-xs text-muted-foreground">
                    {convPendingRemoval.customerName} • {convPendingRemoval.customerHandle}
                  </T>
                </Div>
              </Div>
              <Btn
                onPress={() => setConvPendingRemoval(null)}
                className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground transition-colors cursor-pointer"
              >
                <ZIcon as={X} className="size-4" />
              </Btn>
            </Div>

            <T className="text-sm text-foreground leading-relaxed">
              Remove this conversation from your Inbox? This will hide it from your view, but its messages and
              conversation history will remain stored.
            </T>

            <Div className="rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5 text-xs text-muted-foreground leading-relaxed">
              This is not a permanent database deletion. The conversation record, customer details, and messages remain
              preserved in your database and are only hidden from the Inbox view on this device for the current
              workspace. If the customer sends a new message later, this conversation will reappear showing only
              messages sent after removal.
            </Div>

            <Div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
              <Btn
                onPress={() => setConvPendingRemoval(null)}
                className="inline-flex items-center justify-center rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:bg-accent transition-colors cursor-pointer"
              >
                Cancel
              </Btn>
              <Btn
                onPress={handleConfirmRemoveFromInbox}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-95 transition-opacity cursor-pointer"
              >
                <ZIcon as={EyeOff} className="size-3.5" />
                <T>Remove from Inbox</T>
              </Btn>
            </Div>
          </Div>
        </Div>
      )}
    </Div>
  );
};
