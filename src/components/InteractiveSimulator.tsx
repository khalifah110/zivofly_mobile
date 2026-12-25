// Ported from the website: src/components/InteractiveSimulator.tsx
import { Div, T, Btn, Input, Icon as ZIcon } from '@/components/web';
import { Img } from '@/components/webExtra';
import React, { useState, useRef } from 'react';
import { Agent, ChatMessage, PlatformType } from '@/shared/types';
import { apiFetch } from '@/shared/lib/api';
import { AgentResponseRating } from '@/components/AgentResponseRating';
import { TikTokLogo } from '@/components/BrandLogos';
import {
  Phone,
  PhoneCall,
  Send,
  Mic,
  Image as ImageIcon,
  Sparkles,
  Volume2,
  VolumeX,
  Play,
  RotateCcw,
  Bot,
  User,
  CheckCircle2,
  Tag,
  MessageSquare,
  Radio,
  Layers,
  PhoneIncoming,
  PhoneOff,
} from 'lucide-react-native';
import { Instagram, Facebook } from '@/components/brandIcons';
interface InteractiveSimulatorProps {
  agent: Agent;
  initialPlatform?: PlatformType;
}
export const InteractiveSimulator: React.FC<InteractiveSimulatorProps> = ({ agent, initialPlatform = 'instagram' }) => {
  const [platform, setPlatform] = useState<PlatformType>(initialPlatform);
  const [contextType, setContextType] = useState<'dm' | 'comment' | 'tag' | 'call'>('dm');
  const [inputText, setInputText] = useState('');
  const [inputText2, setInputText2] = useState('');
  const [isMultiMessageMode, setIsMultiMessageMode] = useState(false);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [isCalling, setIsCalling] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [callTimerId, setCallTimerId] = useState<any>(null);
  const [ttsAudioMuted, setTtsAudioMuted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Messages in current simulation
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init_1',
      sender: 'agent',
      text:
        platform === 'call'
          ? agent.platformConfig.call?.greetingMessage || 'Thank you for calling! How may I assist you today?'
          : `Hello! Welcome to ${agent.name}. How can I help you with our services, appointments, or products today?`,
      timestamp: new Date().toISOString(),
    },
  ]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({
      behavior: 'smooth',
    });
  };
  const handleSendSingleOrMulti = async () => {
    if (!inputText.trim() && !attachedImage) return;
    const outgoingPayload: Array<{
      text: string;
      mediaType?: 'text' | 'image' | 'audio';
      mediaBase64?: string;
    }> = [];

    // Message 1
    outgoingPayload.push({
      text: inputText,
      mediaType: attachedImage ? 'image' : isRecordingVoice ? 'audio' : 'text',
      mediaBase64: attachedImage || undefined,
    });

    // If multi-message mode is on and second message has text
    if (isMultiMessageMode && inputText2.trim()) {
      outgoingPayload.push({
        text: inputText2,
        mediaType: 'text',
      });
    }

    // Add customer messages to local view
    const newCustMsgs: ChatMessage[] = outgoingPayload.map((m, idx) => ({
      id: `sim_cust_${Date.now()}_${idx}`,
      sender: 'customer',
      text: m.text,
      timestamp: new Date().toISOString(),
      mediaType: m.mediaType,
      mediaUrl: m.mediaBase64,
    }));
    setMessages((prev) => [...prev, ...newCustMsgs]);
    setInputText('');
    setInputText2('');
    setAttachedImage(null);
    setIsRecordingVoice(false);
    setIsLoading(true);
    try {
      const res = await apiFetch('/api/chat/simulate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          agentId: agent.id,
          platform,
          customerName: 'Alex Mercer',
          customerHandle: platform === 'instagram' ? '@alex_m' : '+1 (305) 991-8822',
          messages: outgoingPayload,
          contextType: platform === 'call' ? 'call' : contextType,
        }),
      });
      const data = await res.json();
      if (data.skipped) {
        setMessages((prev) => [
          ...prev,
          {
            id: `sys_${Date.now()}`,
            sender: 'agent',
            text: `[Automated Comment Filter]: ${data.reason}`,
            timestamp: new Date().toISOString(),
          },
        ]);
      } else if (data.paused) {
        setMessages((prev) => [
          ...prev,
          {
            id: `sys_${Date.now()}`,
            sender: 'agent',
            text: `[Agent Paused]: ${data.message}`,
            timestamp: new Date().toISOString(),
          },
        ]);
      } else if (data.reply) {
        setMessages((prev) => [
          ...prev,
          {
            id: `sim_agent_${Date.now()}`,
            sender: 'agent',
            text: data.reply,
            timestamp: new Date().toISOString(),
            referencedMessageIds: data.referencedMessageIds,
          },
        ]);

        // Voice playback for Call mode or unmuted audio
        if ((platform === 'call' || !ttsAudioMuted) && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(data.reply.replace(/[*#]/g, ''));
          utterance.rate = agent.platformConfig.call?.speechSpeed || 1.0;
          window.speechSynthesis.speak(utterance);
        }
      }
    } catch (err) {
      console.error('Simulation error', err);
    } finally {
      setIsLoading(false);
      setTimeout(scrollToBottom, 100);
    }
  };
  const handleStartCall = () => {
    setIsCalling(true);
    setCallDuration(0);
    const interval = setInterval(() => {
      setCallDuration((prev) => prev + 1);
    }, 1000);
    setCallTimerId(interval);
    const greeting =
      agent.platformConfig.call?.greetingMessage ||
      `Thank you for calling ${agent.name || 'our support desk'}. How may I assist you today?`;
    setMessages([
      {
        id: `call_init_${Date.now()}`,
        sender: 'agent',
        text: greeting,
        timestamp: new Date().toISOString(),
      },
    ]);
    if (!ttsAudioMuted && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(greeting);
      utterance.rate = agent.platformConfig.call?.speechSpeed || 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };
  const handleEndCall = () => {
    setIsCalling(false);
    if (callTimerId) clearInterval(callTimerId);
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  };
  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const s = sec % 60;
    return `${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };
  return (
    <Div className="max-w-5xl mx-auto space-y-6 animate-in fade-in duration-300">
      {/* Top Header & Channel Switcher */}
      <Div className="bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <Div>
          <Div className="flex items-center gap-2">
            <ZIcon as={Radio} className="w-5 h-5 text-indigo-600 animate-pulse" />
            <T className="text-xl font-bold text-neutral-900">Interactive Channel Simulator</T>
          </Div>
          <Div className="text-xs text-neutral-500 mt-1">
            Test multi-message handling, voice notes, images, comment keyword triggers, and live voice calls.
          </Div>
        </Div>

        {/* Channel Selector */}
        <Div className="flex items-center gap-1.5 bg-muted p-1.5 rounded-2xl border border-border flex-wrap">
          {[
            {
              id: 'whatsapp' as PlatformType,
              name: 'WhatsApp',
              icon: Phone,
              color: 'text-[#25D366]',
            },
            {
              id: 'instagram' as PlatformType,
              name: 'Instagram',
              icon: Instagram,
              color: 'text-[#E1306C]',
            },
            {
              id: 'tiktok' as PlatformType,
              name: 'TikTok',
              icon: TikTokLogo,
              color: 'text-foreground',
            },
            {
              id: 'call' as PlatformType,
              name: 'Phone call',
              icon: PhoneCall,
              color: 'text-amber-500',
            },
            {
              id: 'messenger' as PlatformType,
              name: 'Messenger',
              icon: Facebook,
              color: 'text-[#0866FF]',
            },
          ].map((item) => {
            const isSelected = platform === item.id;
            const Icon = item.icon;
            return (
              <Btn
                key={item.id}
                onPress={() => {
                  setPlatform(item.id);
                  if (item.id === 'call') {
                    setContextType('call');
                  } else {
                    setContextType('dm');
                  }
                  setMessages([
                    {
                      id: `init_${Date.now()}`,
                      sender: 'agent',
                      text:
                        item.id === 'call'
                          ? agent.platformConfig.call?.greetingMessage ||
                            'Thank you for calling! How may I assist you today?'
                          : `Hello! Welcome to ${agent.name} on ${item.name}. How may I help you today?`,
                      timestamp: new Date().toISOString(),
                    },
                  ]);
                }}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${isSelected ? 'bg-card text-foreground shadow-xs border border-border' : 'text-muted-foreground hover:text-foreground'}`}
              >
                <ZIcon as={Icon} className={`w-3.5 h-3.5 ${isSelected ? item.color : ''}`} />
                <T>{item.name}</T>
              </Btn>
            );
          })}
        </Div>
      </Div>

      {/* Simulator Device Frame */}
      <Div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Device Mockup */}
        <Div className="lg:col-span-8 bg-card rounded-3xl border border-border shadow-xs flex flex-col overflow-hidden">
          {/* Device Header Bar */}
          <Div
            className={`p-4 px-6 text-white flex items-center justify-between transition-colors ${platform === 'instagram' ? 'bg-gradient-to-r from-[#F58529] via-[#DD2A7B] to-[#8134AF]' : platform === 'whatsapp' ? 'bg-[#075E54]' : platform === 'messenger' ? 'bg-[#0866FF]' : 'bg-neutral-900'}`}
          >
            <Div className="flex items-center gap-3">
              <Div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center font-bold text-xs">
                {platform === 'instagram' ? (
                  <ZIcon as={Instagram} className="w-5 h-5" />
                ) : platform === 'whatsapp' ? (
                  <ZIcon as={Phone} className="w-5 h-5" />
                ) : platform === 'messenger' ? (
                  <ZIcon as={Facebook} className="w-5 h-5" />
                ) : (
                  <ZIcon as={PhoneCall} className="w-5 h-5" />
                )}
              </Div>
              <Div>
                <T className="text-xs font-bold leading-tight">{agent.name}</T>
                <Div className="text-[10px] text-white/80 leading-none mt-0.5 flex items-center gap-1">
                  <Div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  {platform === 'call'
                    ? isCalling
                      ? `In Call · ${formatSeconds(callDuration)}`
                      : 'Voice Line Ready'
                    : 'Online · Automated by Zivofly'}
                </Div>
              </Div>
            </Div>

            <Div className="flex items-center gap-2">
              <Btn
                onPress={() => setTtsAudioMuted(!ttsAudioMuted)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                {ttsAudioMuted ? (
                  <ZIcon as={VolumeX} className="w-4 h-4" />
                ) : (
                  <ZIcon as={Volume2} className="w-4 h-4" />
                )}
              </Btn>
              <Btn
                onPress={() =>
                  setMessages([
                    {
                      id: `init_${Date.now()}`,
                      sender: 'agent',
                      text: `Hello! I'm ${agent.name}. Feel free to ask about our hours, pricing, bookings, or services!`,
                      timestamp: new Date().toISOString(),
                    },
                  ])
                }
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                <ZIcon as={RotateCcw} className="w-4 h-4" />
              </Btn>
            </Div>
          </Div>

          {/* Special Context Toggles for Instagram */}
          {platform === 'instagram' && (
            <Div className="bg-muted p-2.5 px-6 border-b border-border flex items-center gap-3 text-xs">
              <T className="font-semibold text-muted-foreground">Simulate:</T>
              <Btn
                onPress={() => setContextType('dm')}
                className={`px-3 py-1 rounded-lg font-medium transition-all ${contextType === 'dm' ? 'bg-card text-foreground shadow-2xs border border-border' : 'text-muted-foreground hover:text-foreground'}`}
              >
                Direct Message (DM)
              </Btn>
              <Btn
                onPress={() => setContextType('comment')}
                className={`px-3 py-1 rounded-lg font-medium transition-all ${contextType === 'comment' ? 'bg-card text-foreground shadow-2xs border border-border' : 'text-muted-foreground hover:text-foreground'}`}
              >
                Comment (Keyword Filtered)
              </Btn>
              <Btn
                onPress={() => setContextType('tag')}
                className={`px-3 py-1 rounded-lg font-medium transition-all ${contextType === 'tag' ? 'bg-card text-foreground shadow-2xs border border-border' : 'text-muted-foreground hover:text-foreground'}`}
              >
                Account Tag
              </Btn>
            </Div>
          )}

          {/* Call Screen Interface when platform === 'call' */}
          {platform === 'call' && (
            <Div className="p-6 bg-neutral-950 text-white flex flex-col items-center justify-center space-y-4 border-b border-border">
              <Div className="relative">
                <Div
                  className={`w-20 h-20 rounded-full flex items-center justify-center border-2 ${isCalling ? 'border-emerald-500 bg-emerald-500/20 animate-pulse' : 'border-neutral-700 bg-neutral-800'}`}
                >
                  <ZIcon as={PhoneCall} className={`w-8 h-8 ${isCalling ? 'text-emerald-400' : 'text-neutral-400'}`} />
                </Div>
              </Div>

              <Div className="text-center">
                <T className="text-base font-bold">{agent.platformConfig.call?.phoneNumber || '+1 (800) 842-LUMI'}</T>
                <Div className="text-xs text-neutral-400 mt-0.5">
                  {isCalling
                    ? agent.customVoice?.enabled && agent.customVoice?.authorized
                      ? `Connected · Speaking with Custom Voice (${agent.customVoice.voiceName || 'Your Voice'})`
                      : `Connected · Voice: ${agent.platformConfig.call?.voiceName || 'Kore'}`
                    : agent.customVoice?.enabled && agent.customVoice?.authorized
                      ? `Ready · Custom Voice (${agent.customVoice.voiceName || 'Your Voice'}) Enabled`
                      : 'Press Call to Dial'}
                </Div>
              </Div>

              {/* Call Controls */}
              <Div className="flex items-center gap-4 pt-2">
                {!isCalling ? (
                  <Btn
                    onPress={handleStartCall}
                    className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-neutral-950 rounded-full text-xs font-bold flex items-center gap-2 shadow-lg shadow-emerald-500/30 transition-all"
                  >
                    <ZIcon as={PhoneIncoming} className="w-4 h-4" />
                    <T>Dial / Call Agent</T>
                  </Btn>
                ) : (
                  <Btn
                    onPress={handleEndCall}
                    className="px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-full text-xs font-bold flex items-center gap-2 shadow-lg shadow-red-600/30 transition-all"
                  >
                    <ZIcon as={PhoneOff} className="w-4 h-4" />
                    <T>Hang Up</T>
                  </Btn>
                )}
              </Div>
            </Div>
          )}

          {/* Message Thread Feed */}
          <Div className="flex-1 p-6 overflow-y-auto space-y-4 max-h-[400px] min-h-[300px] bg-background/50">
            {messages.map((msg) => {
              const isCust = msg.sender === 'customer';
              return (
                <Div key={msg.id} className={`flex flex-col ${isCust ? 'items-end' : 'items-start'}`}>
                  <Div className="text-[10px] text-muted-foreground mb-1 px-1">
                    {isCust ? 'Alex Mercer (Customer)' : agent.name}
                  </Div>

                  {!isCust ? (
                    <AgentResponseRating
                      messageId={msg.id}
                      messageText={msg.text}
                      rating={msg.rating}
                      feedback={msg.feedback}
                      feedbackTags={msg.feedbackTags}
                      feedbackCreatedAt={msg.feedbackCreatedAt}
                      onUpdateFeedback={(msgId, rating, feedback, tags) => {
                        setMessages((prev) =>
                          prev.map((m) =>
                            m.id === msgId
                              ? {
                                  ...m,
                                  rating,
                                  feedback,
                                  feedbackTags: tags,
                                  feedbackCreatedAt: new Date().toISOString(),
                                }
                              : m,
                          ),
                        );
                      }}
                      align="left"
                      className="max-w-md"
                    >
                      <Div className="p-3.5 rounded-2xl rounded-tl-xs bg-card border border-border text-foreground text-xs leading-relaxed shadow-2xs w-full">
                        {/* Media attachments */}
                        {msg.mediaType === 'image' && msg.mediaUrl && (
                          <Div className="mb-2">
                            <Img src={msg.mediaUrl} alt="Inquiry" className="rounded-lg max-h-40 w-full object-cover" />
                          </Div>
                        )}
                        {msg.mediaType === 'audio' && (
                          <Div className="flex items-center gap-2 mb-1.5 p-1.5 bg-muted text-foreground rounded-lg border border-border">
                            <ZIcon as={Volume2} className="w-3.5 h-3.5 text-primary shrink-0" />
                            <T className="text-[11px] font-semibold">Voice Note Audio</T>
                          </Div>
                        )}

                        <Div className="whitespace-pre-wrap">{msg.text}</Div>

                        {/* Referenced Message Highlight */}
                        {msg.referencedMessageIds && msg.referencedMessageIds.length > 1 && (
                          <Div className="mt-2 pt-2 border-t border-border text-[10px] text-primary font-semibold flex items-center gap-1">
                            <ZIcon as={Sparkles} className="w-3 h-3" />
                            <T>Referenced & answered multiple messages simultaneously</T>
                          </Div>
                        )}
                      </Div>
                    </AgentResponseRating>
                  ) : (
                    <Div className="max-w-md p-3.5 rounded-2xl rounded-tr-xs bg-primary text-primary-foreground shadow-2xs font-medium text-xs leading-relaxed">
                      {/* Media attachments */}
                      {msg.mediaType === 'image' && msg.mediaUrl && (
                        <Div className="mb-2">
                          <Img src={msg.mediaUrl} alt="Inquiry" className="rounded-lg max-h-40 w-full object-cover" />
                        </Div>
                      )}
                      {msg.mediaType === 'audio' && (
                        <Div className="flex items-center gap-2 mb-1.5 p-1.5 bg-white/20 text-white rounded-lg">
                          <ZIcon as={Volume2} className="w-3.5 h-3.5 shrink-0" />
                          <T className="text-[11px] font-semibold">Voice Note Audio</T>
                        </Div>
                      )}

                      <Div className="whitespace-pre-wrap">{msg.text}</Div>
                    </Div>
                  )}
                </Div>
              );
            })}

            {isLoading && (
              <Div className="flex items-center gap-2 text-xs text-muted-foreground p-2">
                <Div className="w-2 h-2 rounded-full bg-primary animate-ping" />
                <T>{agent.name} is typing...</T>
              </Div>
            )}
            <Div ref={messagesEndRef} />
          </Div>

          {/* Interactive Input Form */}
          <Div className="p-4 border-t border-border bg-card space-y-3">
            {/* Multi-message mode toggle */}
            <Div className="flex items-center justify-between text-xs">
              <Btn
                onPress={() => setIsMultiMessageMode(!isMultiMessageMode)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-semibold transition-all ${isMultiMessageMode ? 'bg-primary/10 text-primary border border-primary/20' : 'text-muted-foreground hover:text-foreground'}`}
              >
                <ZIcon as={Layers} className="w-3.5 h-3.5" />
                <T>{isMultiMessageMode ? 'Multi-Message Test: Active (2 Messages)' : '+ Test 2 Messages at Once'}</T>
              </Btn>

              <Div className="flex items-center gap-2">
                {attachedImage && (
                  <Div className="text-[11px] text-emerald-500 font-semibold flex items-center gap-1">
                    <ZIcon as={CheckCircle2} className="w-3 h-3" /> Photo Attached
                  </Div>
                )}
                {isRecordingVoice && (
                  <Div className="text-[11px] text-amber-500 font-semibold flex items-center gap-1">
                    <ZIcon as={Volume2} className="w-3 h-3 animate-pulse" /> Voice Mode Active
                  </Div>
                )}
              </Div>
            </Div>

            {/* First Message Box */}
            <Div className="flex items-center gap-2">
              <Input
                value={inputText}
                onChangeText={(v: string) =>
                  ((e) => setInputText(e.target.value))({
                    target: {
                      value: v,
                    },
                  } as any)
                }
                placeholder={
                  platform === 'call'
                    ? 'Speak or type what the caller says...'
                    : contextType === 'comment'
                      ? 'Type a post comment (e.g. "What is the price of the facial?")...'
                      : 'Type first customer message (e.g. "Do you have free parking?")...'
                }
                className="flex-1 px-4 py-2.5 text-xs border border-border bg-background text-foreground rounded-xl focus:border-primary focus:outline-none"
              />

              {/* Photo attach button */}
              <Btn
                onPress={() => {
                  setAttachedImage(
                    'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=400&q=80',
                  );
                }}
                className="p-2.5 rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-accent"
              >
                <ZIcon as={ImageIcon} className="w-4 h-4" />
              </Btn>

              {/* Voice Note toggle */}
              <Btn
                onPress={() => {
                  setIsRecordingVoice(!isRecordingVoice);
                  if (!inputText) {
                    setInputText('Hello! Inquiring about your weekend hours and cancellation policy.');
                  }
                }}
                className={`p-2.5 rounded-xl border transition-colors ${isRecordingVoice ? 'bg-amber-500/10 border-amber-500/20 text-amber-500' : 'border-border text-muted-foreground hover:text-foreground hover:bg-accent'}`}
              >
                <ZIcon as={Mic} className="w-4 h-4" />
              </Btn>

              {!isMultiMessageMode && (
                <Btn
                  disabled={isLoading || (!inputText.trim() && !attachedImage)}
                  onPress={handleSendSingleOrMulti}
                  className="px-4 py-2.5 bg-primary text-primary-foreground rounded-xl text-xs font-semibold hover:opacity-95 disabled:opacity-50 transition-opacity flex items-center gap-1.5"
                >
                  <ZIcon as={Send} className="w-3.5 h-3.5" />
                </Btn>
              )}
            </Div>

            {/* Second Message Box (for Multi-Message Testing) */}
            {isMultiMessageMode && (
              <Div className="flex items-center gap-2 pt-1 animate-in fade-in">
                <Input
                  value={inputText2}
                  onChangeText={(v: string) =>
                    ((e) => setInputText2(e.target.value))({
                      target: {
                        value: v,
                      },
                    } as any)
                  }
                  placeholder='Type second consecutive message (e.g. "What are your business hours?")...'
                  className="flex-1 px-4 py-2 text-xs border border-primary/40 bg-primary/5 text-foreground rounded-xl focus:border-primary focus:outline-none"
                />
                <Btn
                  disabled={isLoading || (!inputText.trim() && !inputText2.trim())}
                  onPress={handleSendSingleOrMulti}
                  className="px-5 py-2 bg-primary text-primary-foreground rounded-xl text-xs font-semibold hover:opacity-95 disabled:opacity-50 transition-opacity flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <T>Send Both at Once</T>
                  <ZIcon as={Send} className="w-3.5 h-3.5" />
                </Btn>
              </Div>
            )}
          </Div>
        </Div>

        {/* Right: Quick Scenario Presets */}
        <Div className="lg:col-span-4 bg-card rounded-3xl p-6 border border-border shadow-xs space-y-4">
          <Div className="flex items-center gap-2">
            <ZIcon as={Sparkles} className="w-4 h-4 text-amber-500" />
            <T className="text-sm font-bold text-foreground">1-Click Test Scenarios</T>
          </Div>
          <T className="text-xs text-muted-foreground">
            Click any scenario to immediately demonstrate agent reasoning, RAG facts, and multimodal handling.
          </T>

          <Div className="space-y-2.5">
            <Btn
              onPress={() => {
                setIsMultiMessageMode(true);
                setInputText('Hi! Where are you located?');
                setInputText2('And what are your operating hours?');
              }}
              className="w-full text-left p-3 rounded-2xl border border-border bg-background/50 hover:border-primary/40 hover:bg-accent transition-all text-xs space-y-1 group"
            >
              <Div className="font-bold text-foreground block group-hover:text-primary">
                1. Multi-Message Test (Parking + Price)
              </Div>
              <T className="text-[11px] text-muted-foreground">
                Sends 2 consecutive questions. Agent will reply referencing both 1 & 2 sequentially.
              </T>
            </Btn>

            <Btn
              onPress={() => {
                setIsMultiMessageMode(false);
                setContextType('comment');
                setInputText('Can you send me the link and price for your massage?');
              }}
              className="w-full text-left p-3 rounded-2xl border border-border bg-background/50 hover:border-pink-500/40 hover:bg-accent transition-all text-xs space-y-1 group"
            >
              <Div className="font-bold text-foreground block group-hover:text-pink-500">
                2. Instagram Comment with Keyword Match
              </Div>
              <T className="text-[11px] text-muted-foreground">
                Matches "price" and "link" keyword filters, prompting an auto-reply.
              </T>
            </Btn>

            <Btn
              onPress={() => {
                setIsMultiMessageMode(false);
                setIsRecordingVoice(true);
                setInputText('Hello, what are your cancellation policies for bridal parties?');
              }}
              className="w-full text-left p-3 rounded-2xl border border-border bg-background/50 hover:border-amber-500/40 hover:bg-accent transition-all text-xs space-y-1 group"
            >
              <Div className="font-bold text-foreground block group-hover:text-amber-500">
                3. Voice Note Simulation (Audio Inquiry)
              </Div>
              <T className="text-[11px] text-muted-foreground">
                Simulates incoming voice memo and synthesizes audio voice response.
              </T>
            </Btn>

            <Btn
              onPress={() => {
                setIsMultiMessageMode(false);
                setAttachedImage(
                  'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=400&q=80',
                );
                setInputText('Do you have this specific botanical skincare line in stock?');
              }}
              className="w-full text-left p-3 rounded-2xl border border-border bg-background/50 hover:border-emerald-500/40 hover:bg-accent transition-all text-xs space-y-1 group"
            >
              <Div className="font-bold text-foreground block group-hover:text-emerald-500">
                4. Image Attachment (Skincare Bottle)
              </Div>
              <T className="text-[11px] text-muted-foreground">
                Attaches a treatment photo to test visual comprehension.
              </T>
            </Btn>
          </Div>
        </Div>
      </Div>
    </Div>
  );
};
