// Ported from the website: src/components/ChannelHub.tsx
import { Div, T, Btn, Input, Icon as ZIcon } from '@/components/web';
import React, { useState } from 'react';
import { Agent, PlatformType } from '@/shared/types';
import { apiFetch } from '@/shared/lib/api';
import {
  Phone,
  PhoneCall,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  Layers,
  Settings,
  ShieldCheck,
  Power,
  Play,
  ArrowUpRight,
  Database,
  Sliders,
  Volume2,
  MessageSquareText,
  Filter,
} from 'lucide-react-native';
import { Instagram, Facebook } from '@/components/brandIcons';
interface ChannelHubProps {
  agent: Agent;
  onUpdateAgent: (updated: Agent) => void;
  onOpenMetaOAuth: (platform: 'instagram' | 'messenger') => void;
  onOpenWhatsAppWizard: () => void;
  onOpenCallSetup: () => void;
  onOpenSimulator: (platform: PlatformType) => void;
  onRequestManualPause: () => void;
}
export const ChannelHub: React.FC<ChannelHubProps> = ({
  agent,
  onUpdateAgent,
  onOpenMetaOAuth,
  onOpenWhatsAppWizard,
  onOpenCallSetup,
  onOpenSimulator,
  onRequestManualPause,
}) => {
  const [editingKeywords, setEditingKeywords] = useState(false);
  const [keywordInput, setKeywordInput] = useState(
    agent.platformConfig.instagram?.commentKeywords?.join(', ') || 'price, cost, link, buy, book, hours',
  );
  const handleToggleInstagramSetting = async (key: 'replyDMs' | 'replyComments' | 'replyTags') => {
    const currentIg = agent.platformConfig.instagram || {
      connected: false,
      replyDMs: true,
      replyComments: true,
      replyTags: true,
      commentKeywords: ['price', 'link', 'info'],
      tagAllowedAccounts: ['*'],
      trainedOnBioAndPosts: false,
    };
    const updated = {
      ...agent,
      platformConfig: {
        ...agent.platformConfig,
        instagram: {
          ...currentIg,
          [key]: !currentIg[key],
        },
      },
    };
    onUpdateAgent(updated);
    try {
      await apiFetch(`/api/agents/${agent.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updated),
      });
    } catch (err) {
      console.error(err);
    }
  };
  const handleSaveKeywords = async () => {
    const keywords = keywordInput
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);
    const updated = {
      ...agent,
      platformConfig: {
        ...agent.platformConfig,
        instagram: {
          ...(agent.platformConfig.instagram || {
            connected: false,
            replyDMs: true,
            replyComments: true,
            replyTags: true,
            tagAllowedAccounts: ['*'],
            trainedOnBioAndPosts: false,
          }),
          commentKeywords: keywords,
        },
      },
    };
    onUpdateAgent(updated);
    setEditingKeywords(false);
    try {
      await apiFetch(`/api/agents/${agent.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updated),
      });
    } catch (err) {
      console.error(err);
    }
  };
  const igConfig = agent.platformConfig.instagram;
  const waConfig = agent.platformConfig.whatsapp;
  const msConfig = agent.platformConfig.messenger;
  const callConfig = agent.platformConfig.call;
  return (
    <Div className="space-y-8 animate-in fade-in duration-300">
      {/* Top Banner & Quick Controls */}
      <Div className="bg-white rounded-3xl p-6 md:p-8 border border-neutral-200/80 shadow-xs relative overflow-hidden">
        <Div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <Div className="space-y-2">
            <Div className="flex items-center gap-2">
              <Div className="text-[11px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-md bg-neutral-100 text-neutral-700 border border-neutral-200">
                Multi-Platform Automation Hub
              </Div>
              <Div
                className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md ${agent.status === 'active' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}
              >
                <Div
                  className={`w-1.5 h-1.5 rounded-full ${agent.status === 'active' ? 'bg-emerald-500 animate-ping' : 'bg-amber-500'}`}
                />
                {agent.status === 'active' ? 'Agent Live 24/7' : 'Agent Paused'}
              </Div>
            </Div>
            <T className="text-2xl md:text-3xl font-bold tracking-tight text-neutral-900">
              Deploy AI across WhatsApp, Instagram, Messenger & Calls
            </T>
            <Div className="text-sm text-neutral-500 max-w-2xl leading-relaxed">
              Build and orchestrate enterprise-grade agents without code or complex Meta settings. Trained on your
              business knowledge base, social bio, and previous customer inquiries.
            </Div>
          </Div>

          <Div className="flex flex-wrap items-center gap-2.5">
            {agent.status === 'active' ? (
              <Btn
                onPress={onRequestManualPause}
                className="px-4 py-2.5 text-xs font-semibold text-neutral-700 hover:text-neutral-900 bg-neutral-100 hover:bg-neutral-200 border border-neutral-200 rounded-xl flex items-center gap-2 transition-colors"
              >
                <ZIcon as={Power} className="w-3.5 h-3.5 text-neutral-500" />
                <T>Pause Agent</T>
              </Btn>
            ) : (
              <Btn
                onPress={async () => {
                  try {
                    const res = await apiFetch(`/api/agents/${agent.id}/toggle-status`, {
                      method: 'POST',
                    });
                    const data = await res.json();
                    if (data.agent) onUpdateAgent(data.agent);
                  } catch (e) {
                    console.error(e);
                  }
                }}
                className="px-4 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl flex items-center gap-2 shadow-sm transition-colors"
              >
                <ZIcon as={Power} className="w-3.5 h-3.5" />
                <T>Resume Agent</T>
              </Btn>
            )}

            <Btn
              onPress={() => onOpenSimulator('instagram')}
              className="px-4 py-2.5 text-xs font-semibold text-white bg-neutral-900 hover:bg-neutral-800 rounded-xl flex items-center gap-2 shadow-sm transition-colors"
            >
              <ZIcon as={Play} className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
              <T>Launch Test Sandbox</T>
            </Btn>
          </Div>
        </Div>
      </Div>

      {/* 4 Channels Bento Grid */}
      <Div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* 1. INSTAGRAM AUTOMATION */}
        <Div className="bg-white rounded-3xl p-6 border border-neutral-200/80 shadow-xs flex flex-col justify-between hover:border-neutral-300 transition-all group">
          <Div className="space-y-4">
            <Div className="flex items-start justify-between">
              <Div className="flex items-center gap-3">
                <Div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] flex items-center justify-center text-white shadow-sm">
                  <ZIcon as={Instagram} className="w-6 h-6" />
                </Div>
                <Div>
                  <Div className="text-base font-bold text-neutral-900 flex items-center gap-2">
                    Instagram Automation
                    {igConfig?.connected ? (
                      <Div className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        Meta OAuth Connected
                      </Div>
                    ) : (
                      <Div className="text-[10px] font-semibold text-neutral-500 bg-neutral-100 px-2 py-0.5 rounded-full">
                        Not Connected
                      </Div>
                    )}
                  </Div>
                  <Div className="text-xs text-neutral-500 mt-0.5">
                    {igConfig?.connected
                      ? `${igConfig.igUsername || '@lumina_spa'} · 34.8K Followers`
                      : 'Connect via Meta OAuth 2.0 without technical setup'}
                  </Div>
                </Div>
              </Div>

              <Btn
                onPress={() => onOpenSimulator('instagram')}
                className="p-2 rounded-xl text-neutral-400 hover:text-neutral-800 hover:bg-neutral-100 transition-colors"
              >
                <ZIcon as={Play} className="w-4 h-4" />
              </Btn>
            </Div>

            {/* Instagram Specific Toggles (DMs, Comments, Tags) */}
            <Div className="p-4 bg-neutral-50/70 rounded-2xl border border-neutral-200/60 space-y-3 text-xs">
              <Div className="flex items-center justify-between">
                <Div className="space-y-0.5">
                  <T className="font-semibold text-neutral-800">Reply to Direct Messages (DMs)</T>
                  <T className="text-[11px] text-neutral-500">
                    Understands text, images, and voice notes with multi-message referencing.
                  </T>
                </Div>
                <Btn
                  onPress={() => handleToggleInstagramSetting('replyDMs')}
                  className={`w-10 h-6 rounded-full transition-colors relative cursor-pointer ${igConfig?.replyDMs ? 'bg-neutral-900' : 'bg-neutral-300'}`}
                >
                  <Div
                    className={`block w-4 h-4 rounded-full bg-white transition-transform transform absolute top-1 ${igConfig?.replyDMs ? 'translate-x-5' : 'translate-x-1'}`}
                  />
                </Btn>
              </Div>

              <Div className="border-t border-neutral-200/60 pt-3 flex items-start justify-between">
                <Div className="space-y-0.5 flex-1 pr-3">
                  <Div className="flex items-center gap-1.5">
                    <T className="font-semibold text-neutral-800">Reply to Comments</T>
                    <Btn
                      onPress={() => setEditingKeywords(!editingKeywords)}
                      className="text-[10px] text-indigo-600 hover:underline font-semibold"
                    >
                      {editingKeywords ? 'Done' : 'Edit Keywords'}
                    </Btn>
                  </Div>
                  <T className="text-[11px] text-neutral-500">
                    Replies only when comments contain specific keywords (e.g. price, link, book).
                  </T>
                  {!editingKeywords ? (
                    <Div className="flex flex-wrap gap-1 mt-1.5">
                      {(igConfig?.commentKeywords || ['price', 'link', 'cost']).map((kw) => (
                        <Div
                          key={kw}
                          className="px-2 py-0.5 bg-white border border-neutral-200 rounded text-[10px] text-neutral-600 font-mono"
                        >
                          #{kw}
                        </Div>
                      ))}
                    </Div>
                  ) : (
                    <Div className="mt-2 space-y-1.5">
                      <Input
                        value={keywordInput}
                        onChangeText={(v: string) =>
                          ((e) => setKeywordInput(e.target.value))({
                            target: {
                              value: v,
                            },
                          } as any)
                        }
                        placeholder="price, cost, link, buy, discount"
                        className="w-full px-2.5 py-1 text-xs border border-neutral-300 rounded-lg bg-white"
                      />
                      <Btn
                        onPress={handleSaveKeywords}
                        className="px-2 py-1 text-[11px] font-semibold bg-neutral-900 text-white rounded-md"
                      >
                        Save Trigger Keywords
                      </Btn>
                    </Div>
                  )}
                </Div>
                <Btn
                  onPress={() => handleToggleInstagramSetting('replyComments')}
                  className={`w-10 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${igConfig?.replyComments ? 'bg-neutral-900' : 'bg-neutral-300'}`}
                >
                  <Div
                    className={`block w-4 h-4 rounded-full bg-white transition-transform transform absolute top-1 ${igConfig?.replyComments ? 'translate-x-5' : 'translate-x-1'}`}
                  />
                </Btn>
              </Div>

              <Div className="border-t border-neutral-200/60 pt-3 flex items-center justify-between">
                <Div className="space-y-0.5">
                  <T className="font-semibold text-neutral-800">Reply to Story & Post Tags</T>
                  <T className="text-[11px] text-neutral-500">
                    Instantly engages when followers or partner brands tag your account.
                  </T>
                </Div>
                <Btn
                  onPress={() => handleToggleInstagramSetting('replyTags')}
                  className={`w-10 h-6 rounded-full transition-colors relative cursor-pointer ${igConfig?.replyTags ? 'bg-neutral-900' : 'bg-neutral-300'}`}
                >
                  <Div
                    className={`block w-4 h-4 rounded-full bg-white transition-transform transform absolute top-1 ${igConfig?.replyTags ? 'translate-x-5' : 'translate-x-1'}`}
                  />
                </Btn>
              </Div>
            </Div>

            {/* Profile RAG Status */}
            <Div className="flex items-center gap-2 text-[11px] text-neutral-600 bg-neutral-100/60 p-2.5 rounded-xl">
              <ZIcon as={Database} className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <T>
                {igConfig?.trainedOnBioAndPosts
                  ? 'Trained on Bio, recent posts & past DM FAQs (Vector database indexed)'
                  : 'Vector training ready upon Meta OAuth connection'}
              </T>
            </Div>
          </Div>

          <Div className="pt-4 border-t border-neutral-100 flex items-center justify-between gap-3">
            <Btn
              onPress={() => onOpenMetaOAuth('instagram')}
              className="flex-1 py-2.5 px-4 text-xs font-semibold rounded-xl bg-neutral-900 text-white hover:bg-neutral-800 flex items-center justify-center gap-2 shadow-2xs transition-colors"
            >
              <ZIcon as={Instagram} className="w-3.5 h-3.5" />
              <T>{igConfig?.connected ? 'Reconnect Meta OAuth' : 'Connect Instagram via Meta'}</T>
            </Btn>
            <Btn
              onPress={() => onOpenSimulator('instagram')}
              className="py-2.5 px-3.5 text-xs font-semibold rounded-xl border border-neutral-200 hover:bg-neutral-50 text-neutral-700 transition-colors"
            >
              Test Live
            </Btn>
          </Div>
        </Div>

        {/* 2. WHATSAPP AUTOMATION */}
        <Div className="bg-white rounded-3xl p-6 border border-neutral-200/80 shadow-xs flex flex-col justify-between hover:border-neutral-300 transition-all group">
          <Div className="space-y-4">
            <Div className="flex items-start justify-between">
              <Div className="flex items-center gap-3">
                <Div className="w-12 h-12 rounded-2xl bg-[#25D366] flex items-center justify-center text-white shadow-sm">
                  <ZIcon as={Phone} className="w-6 h-6" />
                </Div>
                <Div>
                  <Div className="text-base font-bold text-neutral-900 flex items-center gap-2">
                    WhatsApp Business
                    {waConfig?.connected ? (
                      <Div className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        Cloud API Active
                      </Div>
                    ) : (
                      <Div className="text-[10px] font-semibold text-neutral-500 bg-neutral-100 px-2 py-0.5 rounded-full">
                        Setup Required
                      </Div>
                    )}
                  </Div>
                  <Div className="text-xs text-neutral-500 mt-0.5">
                    {waConfig?.connected
                      ? `${waConfig.phoneNumber} · ${waConfig.businessName}`
                      : 'Jotform-style 4-step embedded phone connection'}
                  </Div>
                </Div>
              </Div>

              <Btn
                onPress={() => onOpenSimulator('whatsapp')}
                className="p-2 rounded-xl text-neutral-400 hover:text-neutral-800 hover:bg-neutral-100 transition-colors"
              >
                <ZIcon as={Play} className="w-4 h-4" />
              </Btn>
            </Div>

            {/* WhatsApp Features Showcase */}
            <Div className="p-4 bg-neutral-50/70 rounded-2xl border border-neutral-200/60 space-y-3 text-xs">
              <Div className="flex items-center justify-between">
                <T className="font-semibold text-neutral-800">4-Step Embedded Setup</T>
                <Div className="text-emerald-700 font-medium text-[11px] flex items-center gap-1">
                  <ZIcon as={CheckCircle2} className="w-3.5 h-3.5 text-emerald-600" />
                  Verified Webhook
                </Div>
              </Div>
              <T className="text-[11px] text-neutral-500 leading-relaxed">
                Connects phone numbers without complex Meta developer app management. Auto-provisions webhooks and token
                verification.
              </T>

              <Div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                <Div className="p-2.5 bg-white rounded-xl border border-neutral-200 space-y-0.5">
                  <Div className="font-semibold text-neutral-800 block">Multimodal AI</Div>
                  <T className="text-neutral-500">Text, Images, Audio Voice Notes</T>
                </Div>
                <Div className="p-2.5 bg-white rounded-xl border border-neutral-200 space-y-0.5">
                  <Div className="font-semibold text-neutral-800 block">Multi-Message Sync</Div>
                  <T className="text-neutral-500">References 2+ inquiries simultaneously</T>
                </Div>
              </Div>
            </Div>

            <Div className="flex items-center gap-2 text-[11px] text-neutral-600 bg-neutral-100/60 p-2.5 rounded-xl">
              <ZIcon as={Clock} className="w-3.5 h-3.5 text-neutral-700 shrink-0" />
              <T>
                Availability: <T className="font-semibold">24/7</T> default with instant human takeover toggle in chat.
              </T>
            </Div>
          </Div>

          <Div className="pt-4 border-t border-neutral-100 flex items-center justify-between gap-3">
            <Btn
              onPress={onOpenWhatsAppWizard}
              className="flex-1 py-2.5 px-4 text-xs font-semibold rounded-xl bg-neutral-900 text-white hover:bg-neutral-800 flex items-center justify-center gap-2 shadow-2xs transition-colors"
            >
              <ZIcon as={Phone} className="w-3.5 h-3.5" />
              <T>{waConfig?.connected ? 'Manage WhatsApp Portal' : 'Launch 4-Step Portal'}</T>
            </Btn>
            <Btn
              onPress={() => onOpenSimulator('whatsapp')}
              className="py-2.5 px-3.5 text-xs font-semibold rounded-xl border border-neutral-200 hover:bg-neutral-50 text-neutral-700 transition-colors"
            >
              Test Live
            </Btn>
          </Div>
        </Div>

        {/* 3. FACEBOOK MESSENGER AUTOMATION */}
        <Div className="bg-white rounded-3xl p-6 border border-neutral-200/80 shadow-xs flex flex-col justify-between hover:border-neutral-300 transition-all group">
          <Div className="space-y-4">
            <Div className="flex items-start justify-between">
              <Div className="flex items-center gap-3">
                <Div className="w-12 h-12 rounded-2xl bg-[#0866FF] flex items-center justify-center text-white shadow-sm">
                  <ZIcon as={Facebook} className="w-6 h-6" />
                </Div>
                <Div>
                  <Div className="text-base font-bold text-neutral-900 flex items-center gap-2">
                    Facebook Messenger
                    {msConfig?.connected ? (
                      <Div className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        Page Linked
                      </Div>
                    ) : (
                      <Div className="text-[10px] font-semibold text-neutral-500 bg-neutral-100 px-2 py-0.5 rounded-full">
                        Not Connected
                      </Div>
                    )}
                  </Div>
                  <Div className="text-xs text-neutral-500 mt-0.5">
                    {msConfig?.connected
                      ? `${msConfig.pageName || 'Connected Page'}`
                      : 'Meta OAuth 2.0 with instant Bio & Chat training'}
                  </Div>
                </Div>
              </Div>

              <Btn
                onPress={() => onOpenSimulator('messenger')}
                className="p-2 rounded-xl text-neutral-400 hover:text-neutral-800 hover:bg-neutral-100 transition-colors"
              >
                <ZIcon as={Play} className="w-4 h-4" />
              </Btn>
            </Div>

            {/* Messenger Feature Parity Showcase */}
            <Div className="p-4 bg-neutral-50/70 rounded-2xl border border-neutral-200/60 space-y-3 text-xs">
              <Div className="flex items-center justify-between">
                <T className="font-semibold text-neutral-800">Feature Parity with Instagram</T>
                <Div className="text-blue-700 font-medium text-[11px] bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                  Full RAG Ingestion
                </Div>
              </Div>
              <T className="text-[11px] text-neutral-500 leading-relaxed">
                Trained on page description, past FAQs, and posts. Supports text, voice notes, and image recognition.
              </T>

              <Div className="p-2.5 bg-amber-50/70 border border-amber-200/80 rounded-xl text-[11px] text-amber-800 flex items-start gap-2">
                <ZIcon as={Power} className="w-3.5 h-3.5 text-amber-600 mt-0.5 shrink-0" />
                <T>
                  <T className="font-semibold">Manual Switch Off Guard:</T> If paused manually, chats are held for human
                  takeover. When re-enabled, knowledge auto-syncs with all missed conversations.
                </T>
              </Div>
            </Div>

            <Div className="flex items-center gap-2 text-[11px] text-neutral-600 bg-neutral-100/60 p-2.5 rounded-xl">
              <ZIcon as={ShieldCheck} className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <T>Human Takeover & RLHF Star Rating enabled for every conversation.</T>
            </Div>
          </Div>

          <Div className="pt-4 border-t border-neutral-100 flex items-center justify-between gap-3">
            <Btn
              onPress={() => onOpenMetaOAuth('messenger')}
              className="flex-1 py-2.5 px-4 text-xs font-semibold rounded-xl bg-neutral-900 text-white hover:bg-neutral-800 flex items-center justify-center gap-2 shadow-2xs transition-colors"
            >
              <ZIcon as={Facebook} className="w-3.5 h-3.5" />
              <T>{msConfig?.connected ? 'Reconnect Facebook Page' : 'Connect via Meta OAuth'}</T>
            </Btn>
            <Btn
              onPress={() => onOpenSimulator('messenger')}
              className="py-2.5 px-3.5 text-xs font-semibold rounded-xl border border-neutral-200 hover:bg-neutral-50 text-neutral-700 transition-colors"
            >
              Test Live
            </Btn>
          </Div>
        </Div>

        {/* 4. CALL (PHONE VOICE AI AGENT) */}
        <Div className="bg-white rounded-3xl p-6 border border-neutral-200/80 shadow-xs flex flex-col justify-between hover:border-neutral-300 transition-all group">
          <Div className="space-y-4">
            <Div className="flex items-start justify-between">
              <Div className="flex items-center gap-3">
                <Div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-neutral-900 to-neutral-700 flex items-center justify-center text-white shadow-sm">
                  <ZIcon as={PhoneCall} className="w-6 h-6 text-amber-400" />
                </Div>
                <Div>
                  <Div className="text-base font-bold text-neutral-900 flex items-center gap-2">
                    Inbound Phone Call Agent
                    {callConfig?.connected ? (
                      <Div className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        Line Active
                      </Div>
                    ) : (
                      <Div className="text-[10px] font-semibold text-neutral-500 bg-neutral-100 px-2 py-0.5 rounded-full">
                        Configure Line
                      </Div>
                    )}
                  </Div>
                  <Div className="text-xs text-neutral-500 mt-0.5">
                    {callConfig?.connected
                      ? `${callConfig.phoneNumber || '+1 (800) 842-LUMI'} · Voice: ${callConfig.voiceName}`
                      : 'Connect your business line or assign dedicated SIP line'}
                  </Div>
                </Div>
              </Div>

              <Btn
                onPress={() => onOpenSimulator('call')}
                className="p-2 rounded-xl text-neutral-400 hover:text-neutral-800 hover:bg-neutral-100 transition-colors"
              >
                <ZIcon as={Play} className="w-4 h-4" />
              </Btn>
            </Div>

            {/* Phone Agent Details */}
            <Div className="p-4 bg-neutral-50/70 rounded-2xl border border-neutral-200/60 space-y-3 text-xs">
              <Div className="flex items-center justify-between">
                <T className="font-semibold text-neutral-800">Voice Receptionist Engine</T>
                <Div className="text-neutral-600 font-mono text-[11px] bg-white px-2 py-0.5 rounded border border-neutral-200">
                  {callConfig?.voiceName || 'Kore'} ({callConfig?.speechSpeed || 1.0}x)
                </Div>
              </Div>
              <T className="text-[11px] text-neutral-500 leading-relaxed italic">
                "{callConfig?.greetingMessage || 'Thank you for calling. How may I assist you today?'}"
              </T>

              <Div className="p-2.5 bg-white rounded-xl border border-neutral-200 flex items-center justify-between text-[11px]">
                <T className="text-neutral-500">Human Transfer Line:</T>
                <T className="font-medium text-neutral-800">{callConfig?.transferNumber || '+1 (305) 555-0199'}</T>
              </Div>
            </Div>

            <Div className="flex items-center gap-2 text-[11px] text-neutral-600 bg-neutral-100/60 p-2.5 rounded-xl">
              <ZIcon as={Volume2} className="w-3.5 h-3.5 text-neutral-700 shrink-0" />
              <T>Real-time voice synthesis and interactive telephony call testing.</T>
            </Div>
          </Div>

          <Div className="pt-4 border-t border-neutral-100 flex items-center justify-between gap-3">
            <Btn
              onPress={onOpenCallSetup}
              className="flex-1 py-2.5 px-4 text-xs font-semibold rounded-xl bg-neutral-900 text-white hover:bg-neutral-800 flex items-center justify-center gap-2 shadow-2xs transition-colors"
            >
              <ZIcon as={PhoneCall} className="w-3.5 h-3.5" />
              <T>{callConfig?.connected ? 'Configure Phone Agent' : 'Set Up Business Line'}</T>
            </Btn>
            <Btn
              onPress={() => onOpenSimulator('call')}
              className="py-2.5 px-3.5 text-xs font-semibold rounded-xl border border-neutral-200 hover:bg-neutral-50 text-neutral-700 transition-colors"
            >
              Test Call
            </Btn>
          </Div>
        </Div>
      </Div>
    </Div>
  );
};
