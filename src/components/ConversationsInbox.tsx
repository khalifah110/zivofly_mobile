// Ported from the website: src/components/ConversationsInbox.tsx
import { Div, T, Btn, Input, Icon as ZIcon } from '@/components/web';
import { Img } from '@/components/webExtra';
import React, { useState, useEffect } from 'react';
import { Agent, ChatMessage, Conversation, PlatformType } from '@/shared/types';
import { apiFetch } from '@/shared/lib/api';
import { AgentResponseRating } from '@/components/AgentResponseRating';
import { TakeoverSlider } from '@/components/TakeoverSlider';
import { TikTokLogo } from '@/components/BrandLogos';
import {
  MessageSquare,
  Phone,
  PhoneCall,
  UserCheck,
  Bot,
  Star,
  Send,
  Sparkles,
  CheckCircle2,
  Volume2,
  Image as ImageIcon,
  User,
  ShieldCheck,
  RefreshCw,
  Clock,
  ArrowRight,
} from 'lucide-react-native';
import { Instagram, Facebook } from '@/components/brandIcons';
interface ConversationsInboxProps {
  agent: Agent;
}
export const ConversationsInbox: React.FC<ConversationsInboxProps> = ({ agent }) => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [filterPlatform, setFilterPlatform] = useState<string>('all');
  const [humanReplyText, setHumanReplyText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [catchUpNotification, setCatchUpNotification] = useState<string | null>(null);
  const fetchConversations = async () => {
    try {
      const res = await apiFetch(`/api/conversations?agentId=${agent.id}&platform=${filterPlatform}`);
      const data = await res.json();
      if (data.conversations) {
        setConversations(data.conversations);
        if (!selectedConvId && data.conversations.length > 0) {
          setSelectedConvId(data.conversations[0].id);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };
  useEffect(() => {
    fetchConversations();
  }, [agent.id, filterPlatform]);
  const activeConv = conversations.find((c) => c.id === selectedConvId);
  useEffect(() => {
    if (activeConv) {
      setCatchUpNotification(null);
    }
  }, [selectedConvId]);
  const handleToggleTakeover = async (target?: 'human' | 'agent') => {
    if (!activeConv) return;
    try {
      const res = await apiFetch(`/api/conversations/${activeConv.id}/takeover`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          target,
        }),
      });
      const data = await res.json();
      if (data.conversation) {
        setConversations((prev) => prev.map((c) => (c.id === data.conversation.id ? data.conversation : c)));
        if (data.resumed && data.catchUpNote) {
          setCatchUpNotification(data.catchUpNote);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };
  const handleSendHumanReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !humanReplyText.trim()) return;
    try {
      const res = await apiFetch(`/api/conversations/${activeConv.id}/reply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: humanReplyText,
          sender: 'human',
        }),
      });
      const data = await res.json();
      if (data.conversation) {
        setConversations((prev) => prev.map((c) => (c.id === data.conversation.id ? data.conversation : c)));
        setHumanReplyText('');
      }
    } catch (err) {
      console.error(err);
    }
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
      setConversations((prev) => prev.map((c) => (c.id === data.conversation.id ? data.conversation : c)));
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
    const updatedConv: Conversation = {
      ...activeConv,
      messages: updatedMessages,
    };
    setConversations((prev) => prev.map((c) => (c.id === updatedConv.id ? updatedConv : c)));
  };
  const renderPlatformIcon = (platform: PlatformType) => {
    switch (platform) {
      case 'whatsapp':
        return <ZIcon as={Phone} className="w-4 h-4 text-[#25D366]" />;
      case 'instagram':
        return <ZIcon as={Instagram} className="w-4 h-4 text-[#E1306C]" />;
      case 'tiktok':
        return <TikTokLogo className="w-4 h-4" />;
      case 'call':
        return <ZIcon as={PhoneCall} className="w-4 h-4 text-amber-500" />;
      case 'messenger':
        return <ZIcon as={Facebook} className="w-4 h-4 text-[#0866FF]" />;
    }
  };
  return (
    <Div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-300">
      {/* Top Header */}
      <Div className="bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Div>
          <Div className="flex items-center gap-2">
            <ZIcon as={MessageSquare} className="w-5 h-5 text-neutral-800" />
            <T className="text-xl font-bold text-neutral-900">Unified Conversation Inbox</T>
            <Div className="text-xs bg-emerald-50 text-emerald-700 font-semibold px-2 py-0.5 rounded-full border border-emerald-200">
              Live Monitoring
            </Div>
          </Div>
          <Div className="text-xs text-neutral-500 mt-1">
            Monitor real-time interactions across all channels. Take over mid-conversation anytime, and rate responses
            to train accuracy.
          </Div>
        </Div>

        <Div className="flex items-center gap-2 flex-wrap">
          {[
            {
              key: 'all',
              label: 'All',
            },
            {
              key: 'whatsapp',
              label: 'WhatsApp',
            },
            {
              key: 'instagram',
              label: 'Instagram',
            },
            {
              key: 'tiktok',
              label: 'TikTok',
            },
            {
              key: 'call',
              label: 'Phone call',
            },
            {
              key: 'messenger',
              label: 'Messenger',
            },
          ].map((p) => (
            <Btn
              key={p.key}
              onPress={() => setFilterPlatform(p.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${filterPlatform === p.key ? 'bg-neutral-900 text-white shadow-2xs' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'}`}
            >
              {p.label}
            </Btn>
          ))}
        </Div>
      </Div>

      {/* Main Inbox Workspace */}
      <Div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[640px]">
        {/* Left: Conversation Thread List */}
        <Div className="lg:col-span-4 bg-white rounded-3xl border border-neutral-200/80 shadow-xs flex flex-col overflow-hidden">
          <Div className="p-4 border-b border-neutral-100 flex items-center justify-between">
            <T className="text-xs font-bold text-neutral-900">Conversations ({conversations.length})</T>
            <Btn
              onPress={fetchConversations}
              className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg hover:bg-neutral-100 transition-colors"
            >
              <ZIcon as={RefreshCw} className="w-3.5 h-3.5" />
            </Btn>
          </Div>

          <Div className="flex-1 overflow-y-auto divide-y divide-neutral-100">
            {conversations.length === 0 ? (
              <Div className="p-8 text-center text-neutral-400 text-xs">
                No active conversations yet. Send a test message in the Test Simulator to see it here!
              </Div>
            ) : (
              conversations.map((conv) => {
                const isSelected = conv.id === selectedConvId;
                return (
                  <Div
                    key={conv.id}
                    onPress={() => setSelectedConvId(conv.id)}
                    className={`p-4 cursor-pointer transition-all flex items-start gap-3 ${isSelected ? 'bg-neutral-50 border-l-4 border-neutral-900' : 'hover:bg-neutral-50/60'}`}
                  >
                    <Div className="relative shrink-0">
                      {conv.customerAvatar ? (
                        <Img
                          src={conv.customerAvatar}
                          alt={conv.customerName}
                          className="w-10 h-10 rounded-full object-cover border border-neutral-200"
                        />
                      ) : (
                        <Div className="w-10 h-10 rounded-full bg-neutral-200 flex items-center justify-center font-bold text-xs text-neutral-700">
                          {conv.customerName.slice(0, 1)}
                        </Div>
                      )}
                      <Div className="absolute -bottom-1 -right-1 bg-white p-0.5 rounded-full shadow-xs">
                        {renderPlatformIcon(conv.platform)}
                      </Div>
                    </Div>

                    <Div className="flex-1 min-w-0">
                      <Div className="flex items-center justify-between mb-0.5">
                        <T className="text-xs font-bold text-neutral-900 truncate">{conv.customerName}</T>
                        <T className="text-[10px] text-neutral-400">
                          {new Date(conv.lastMessageTime).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </T>
                      </Div>
                      <T className="text-[11px] text-neutral-500 truncate">{conv.lastMessageText || 'New inquiry'}</T>

                      <Div className="flex items-center gap-1.5 mt-2">
                        {conv.status === 'human_takeover' ? (
                          <Div className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                            Human Takeover
                          </Div>
                        ) : (
                          <Div className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                            AI Active
                          </Div>
                        )}
                      </Div>
                    </Div>
                  </Div>
                );
              })
            )}
          </Div>
        </Div>

        {/* Right: Active Conversation Thread & Takeover Controls */}
        <Div className="lg:col-span-8 bg-white rounded-3xl border border-neutral-200/80 shadow-xs flex flex-col overflow-hidden">
          {activeConv ? (
            <>
              {/* Conversation Top Header */}
              <Div className="p-4 px-6 border-b border-neutral-100 flex flex-wrap items-center justify-between gap-4 bg-neutral-50/50">
                <Div className="flex items-center gap-3">
                  <Div className="relative">
                    {activeConv.customerAvatar ? (
                      <Img
                        src={activeConv.customerAvatar}
                        alt={activeConv.customerName}
                        className="w-10 h-10 rounded-full object-cover border border-neutral-200"
                      />
                    ) : (
                      <Div className="w-10 h-10 rounded-full bg-neutral-200 flex items-center justify-center font-bold text-xs text-neutral-700">
                        {activeConv.customerName.slice(0, 1)}
                      </Div>
                    )}
                    <Div className="absolute -bottom-1 -right-1 bg-white p-0.5 rounded-full shadow-xs">
                      {renderPlatformIcon(activeConv.platform)}
                    </Div>
                  </Div>
                  <Div>
                    <Div className="text-sm font-bold text-neutral-900 flex items-center gap-2">
                      {activeConv.customerName}
                      <T className="text-[11px] font-normal text-neutral-500">{activeConv.customerHandle}</T>
                    </Div>
                    <T className="text-[11px] text-neutral-400 capitalize">
                      Channel: {activeConv.platform} · Handled by {agent.name}
                    </T>
                  </Div>
                </Div>

                {/* Human / Agent Takeover Slide Bar (Hidden for Call since human cannot take over while call is going) */}
                {activeConv.platform === 'call' ? (
                  <Div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold select-none">
                    <ZIcon as={PhoneCall} className="w-3.5 h-3.5 text-amber-600 animate-pulse shrink-0" />
                    <T>Voice Call · Handled by AI Agent</T>
                  </Div>
                ) : (
                  <TakeoverSlider status={activeConv.status} onChange={(target) => handleToggleTakeover(target)} />
                )}
              </Div>

              {/* Catch-Up / Takeover Notification Banner */}
              {catchUpNotification && (
                <Div className="bg-blue-50 border-b border-blue-200 p-3 px-6 text-xs text-blue-900 flex items-center gap-2 animate-in fade-in">
                  <ZIcon as={Sparkles} className="w-4 h-4 text-blue-600 shrink-0" />
                  <T>
                    <T className="font-semibold">Context Catch-Up Complete:</T> {catchUpNotification}
                  </T>
                </Div>
              )}

              {activeConv.platform !== 'call' && activeConv.status === 'human_takeover' && (
                <Div className="bg-amber-50 border-b border-amber-200 p-2.5 px-6 text-xs text-amber-800 flex items-center gap-2">
                  <Div className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                  <T>
                    <T className="font-semibold">Human Takeover Active:</T> Automated AI responses are paused for this
                    customer. Type below to reply directly.
                  </T>
                </Div>
              )}

              {/* Message History Feed */}
              <Div className="flex-1 p-6 overflow-y-auto space-y-4 max-h-[460px]">
                {activeConv.messages.map((msg) => {
                  const isCustomer = msg.sender === 'customer';
                  const isHuman = msg.sender === 'human';
                  return (
                    <Div key={msg.id} className={`flex flex-col ${isCustomer ? 'items-start' : 'items-end'}`}>
                      <Div className="flex items-center gap-1.5 mb-1 px-1">
                        <T className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">
                          {isCustomer ? activeConv.customerName : isHuman ? 'Human Owner' : agent.name}
                        </T>
                        <T className="text-[10px] text-neutral-400">
                          {new Date(msg.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </T>
                      </Div>

                      {!isCustomer && !isHuman ? (
                        <AgentResponseRating
                          messageId={msg.id}
                          messageText={msg.text}
                          rating={msg.rating}
                          feedback={msg.feedback}
                          feedbackTags={msg.feedbackTags}
                          feedbackCreatedAt={msg.feedbackCreatedAt}
                          onUpdateFeedback={handleMessageFeedback}
                          align="right"
                          className="max-w-md"
                        >
                          <Div className="p-3.5 rounded-2xl rounded-tr-xs bg-neutral-900 text-white dark:bg-neutral-800 text-xs leading-relaxed shadow-2xs w-full">
                            {/* Audio voice note indicator */}
                            {msg.mediaType === 'audio' && (
                              <Div className="flex items-center gap-2 mb-2 p-2 bg-white/10 rounded-lg">
                                <ZIcon as={Volume2} className="w-4 h-4 shrink-0" />
                                <T className="text-[11px] font-medium">Voice Note / Audio Inquiry</T>
                              </Div>
                            )}

                            {/* Image attachment */}
                            {msg.mediaType === 'image' && msg.mediaUrl && (
                              <Div className="mb-2">
                                <Img
                                  src={msg.mediaUrl}
                                  alt="Attached"
                                  className="rounded-lg max-h-48 w-full object-cover border border-white/20"
                                />
                              </Div>
                            )}

                            <Div className="whitespace-pre-wrap">{msg.text}</Div>

                            {/* Multi-message referenced reply tag */}
                            {msg.referencedMessageIds && msg.referencedMessageIds.length > 1 && (
                              <Div className="mt-2 pt-2 border-t border-white/20 text-[10px] text-white/80 flex items-center gap-1">
                                <ZIcon as={Sparkles} className="w-3 h-3 text-amber-300" />
                                <T>Referenced {msg.referencedMessageIds.length} customer messages simultaneously</T>
                              </Div>
                            )}
                          </Div>
                        </AgentResponseRating>
                      ) : (
                        <Div
                          className={`max-w-md p-3.5 rounded-2xl text-xs leading-relaxed ${isCustomer ? 'bg-neutral-100 text-neutral-900 rounded-tl-xs' : 'bg-amber-500 text-white rounded-tr-xs'}`}
                        >
                          {/* Audio voice note indicator */}
                          {msg.mediaType === 'audio' && (
                            <Div className="flex items-center gap-2 mb-2 p-2 bg-neutral-200/50 dark:bg-white/10 rounded-lg">
                              <ZIcon as={Volume2} className="w-4 h-4 shrink-0" />
                              <T className="text-[11px] font-medium">Voice Note / Audio Inquiry</T>
                            </Div>
                          )}

                          {/* Image attachment */}
                          {msg.mediaType === 'image' && msg.mediaUrl && (
                            <Div className="mb-2">
                              <Img
                                src={msg.mediaUrl}
                                alt="Attached"
                                className="rounded-lg max-h-48 w-full object-cover border border-neutral-300"
                              />
                            </Div>
                          )}

                          <Div className="whitespace-pre-wrap">{msg.text}</Div>
                        </Div>
                      )}
                    </Div>
                  );
                })}
              </Div>

              {/* Human Direct Reply Box (Disabled for active voice calls) */}
              {activeConv.platform === 'call' ? (
                <Div className="p-3.5 px-6 border-t border-neutral-100 bg-neutral-50/80 text-xs text-neutral-500 flex items-center justify-between">
                  <Div className="flex items-center gap-2">
                    <ZIcon as={PhoneCall} className="w-4 h-4 text-amber-600 shrink-0" />
                    <T>Live phone call log · Human takeover is unavailable while call is active.</T>
                  </Div>
                  <Div className="text-[11px] font-medium text-neutral-700 bg-white px-2 py-0.5 rounded-md border border-neutral-200 shadow-2xs">
                    AI Voice Active
                  </Div>
                </Div>
              ) : (
                <Div className="p-4 border-t border-neutral-100 bg-neutral-50/50">
                  <Div className="flex items-center gap-2">
                    <Input
                      value={humanReplyText}
                      onChangeText={(v: string) =>
                        ((e) => setHumanReplyText(e.target.value))({
                          target: {
                            value: v,
                          },
                        } as any)
                      }
                      placeholder={
                        activeConv.status === 'human_takeover'
                          ? 'Type a human reply to the customer...'
                          : 'Take over first, or send an owner message...'
                      }
                      className="flex-1 px-4 py-2.5 text-xs bg-white border border-neutral-300 rounded-xl focus:ring-1 focus:ring-neutral-900 focus:outline-none"
                    />
                    <Btn
                      disabled={!humanReplyText.trim()}
                      className="px-4 py-2.5 bg-neutral-900 text-white rounded-xl text-xs font-semibold hover:bg-neutral-800 disabled:opacity-50 transition-colors flex items-center gap-1.5"
                      onPress={() =>
                        handleSendHumanReply({
                          preventDefault: () => {},
                        } as any)
                      }
                    >
                      <T>Send</T>
                      <ZIcon as={Send} className="w-3 h-3" />
                    </Btn>
                  </Div>
                </Div>
              )}
            </>
          ) : (
            <Div className="flex-1 flex items-center justify-center p-12 text-center text-neutral-400 text-xs">
              Select a conversation on the left to review message logs.
            </Div>
          )}
        </Div>
      </Div>
    </Div>
  );
};
