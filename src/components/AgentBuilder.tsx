// Ported from the website: src/components/AgentBuilder.tsx
import { Div, T, Btn, Input, Icon as ZIcon } from '@/components/web';
import { Select, Option } from '@/components/webExtra';
import React, { useState } from 'react';
import { Agent, AvailabilitySchedule, CustomVoiceConfig, PlatformType } from '@/shared/types';
import { apiFetch } from '@/shared/lib/api';
import { CustomAgentVoiceSection } from '@/components/CustomAgentVoiceSection';
import {
  Bot,
  Sparkles,
  Clock,
  Sliders,
  CheckCircle2,
  Phone,
  PhoneCall,
  Save,
  Globe,
  HelpCircle,
  Search,
  X,
} from 'lucide-react-native';
import { Instagram, Facebook } from '@/components/brandIcons';
import { TIMEZONE_GROUPS } from '@/shared/data/timezones';
import { TikTokLogo } from '@/components/BrandLogos';
interface AgentBuilderProps {
  agent: Agent;
  onUpdateAgent: (updated: Agent) => void;
  onRequestManualPause: () => void;
}
export const AgentBuilder: React.FC<AgentBuilderProps> = ({ agent, onUpdateAgent, onRequestManualPause }) => {
  const [name, setName] = useState(agent.name || '');
  const [description, setDescription] = useState(agent.description || '');
  const [roleAndDuties, setRoleAndDuties] = useState(agent.roleAndDuties || '');
  const [customVoice, setCustomVoice] = useState<CustomVoiceConfig | undefined>(agent.customVoice);
  const [platforms, setPlatforms] = useState<PlatformType[]>(agent.platforms || []);
  const [is24x7, setIs24x7] = useState(agent.availability?.is24x7 ?? true);
  const [timezone, setTimezone] = useState(agent.availability?.timezone || 'America/New_York');
  const [timezoneSearch, setTimezoneSearch] = useState('');
  const [startHour, setStartHour] = useState(agent.availability?.startHour || '08:00');
  const [endHour, setEndHour] = useState(agent.availability?.endHour || '20:00');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const togglePlatform = (p: PlatformType) => {
    const currentPlatforms = platforms || [];
    if (currentPlatforms.includes(p)) {
      setPlatforms(currentPlatforms.filter((item) => item !== p));
    } else {
      setPlatforms([...currentPlatforms, p]);
    }
  };
  const handleSave = async () => {
    setIsSaving(true);
    setSaveSuccess(false);
    const updated: Agent = {
      ...agent,
      name,
      description,
      roleAndDuties,
      customVoice,
      platforms,
      availability: {
        ...agent.availability,
        is24x7,
        timezone,
        startHour,
        endHour,
      },
      updatedAt: new Date().toISOString(),
    };
    try {
      const res = await apiFetch(`/api/agents/${agent.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updated),
      });
      const data = await res.json();
      if (data.agent) {
        onUpdateAgent(data.agent);
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 2500);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };
  return (
    <Div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <Div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-xs">
        <Div>
          <Div className="flex items-center gap-2">
            <ZIcon as={Bot} className="w-5 h-5 text-neutral-800" />
            <T className="text-xl font-bold text-neutral-900">Agent Persona & Operating Parameters</T>
          </Div>
          <Div className="text-xs text-neutral-500 mt-1">
            Configure agent duties, channel bindings, and active operational hours.
          </Div>
        </Div>

        <Div className="flex items-center gap-3">
          <Btn
            disabled={isSaving}
            onPress={handleSave}
            className="px-5 py-2.5 text-xs font-semibold text-white bg-neutral-900 hover:bg-neutral-800 rounded-xl flex items-center gap-2 shadow-sm transition-all"
          >
            {isSaving ? (
              <T>Saving...</T>
            ) : saveSuccess ? (
              <>
                <ZIcon as={CheckCircle2} className="w-4 h-4 text-emerald-400" />
                <T>Saved Successfully</T>
              </>
            ) : (
              <>
                <ZIcon as={Save} className="w-4 h-4" />
                <T>Save Changes</T>
              </>
            )}
          </Btn>
        </Div>
      </Div>

      {/* Basic Profile */}
      <Div className="bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-xs space-y-5">
        <Div className="text-sm font-bold text-neutral-900 flex items-center gap-2">
          <ZIcon as={Sparkles} className="w-4 h-4 text-amber-500" />
          Agent Identity
        </Div>

        <Div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Div>
            <Div className="block text-xs font-semibold text-neutral-700 mb-1">Agent Name</Div>
            <Input
              value={name}
              onChangeText={(v: string) =>
                ((e) => setName(e.target.value))({
                  target: {
                    value: v,
                  },
                } as any)
              }
              className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-xl focus:ring-1 focus:ring-neutral-900 focus:outline-none"
              placeholder="e.g. VIP Concierge Assistant"
            />
          </Div>

          <Div>
            <Div className="block text-xs font-semibold text-neutral-700 mb-1">Short Description / Title</Div>
            <Input
              value={description}
              onChangeText={(v: string) =>
                ((e) => setDescription(e.target.value))({
                  target: {
                    value: v,
                  },
                } as any)
              }
              className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-xl focus:ring-1 focus:ring-neutral-900 focus:outline-none"
              placeholder="e.g. Autonomous customer care across social & calls"
            />
          </Div>
        </Div>

        {/* Role & Duties Prompt */}
        <Div>
          <Div className="flex items-center justify-between mb-1">
            <Div className="block text-xs font-semibold text-neutral-700">
              Role & Duties Instructions (System Prompt)
            </Div>
            <T className="text-[11px] text-neutral-400">Instructs the AI how to behave and represent your business</T>
          </Div>
          <Input
            rows={5}
            value={roleAndDuties}
            onChangeText={(v: string) =>
              ((e) => setRoleAndDuties(e.target.value))({
                target: {
                  value: v,
                },
              } as any)
            }
            className="w-full px-3.5 py-2.5 text-xs border border-neutral-300 rounded-xl focus:ring-1 focus:ring-neutral-900 focus:outline-none leading-relaxed font-sans"
            placeholder="You are the friendly, polished luxury concierge for the business. You warmly assist customers with appointments, pricing, location directions, service inquiries, and product questions. Always keep a welcoming, helpful, and concise tone."
            multiline
          />
          <Div className="text-[11px] text-neutral-500 mt-1">
            Tip: Specific instructions on policies, cancellation rules, and pricing will be merged with your RAG
            Knowledge Base.
          </Div>

          {/* Custom Agent Voice Section */}
          <Div className="mt-4 pt-3 border-t border-neutral-100">
            <CustomAgentVoiceSection value={customVoice} onChange={setCustomVoice} />
          </Div>
        </Div>
      </Div>

      {/* Active Channels */}
      <Div className="bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-xs space-y-4">
        <Div className="text-sm font-bold text-neutral-900 flex items-center gap-2">
          <ZIcon as={Sliders} className="w-4 h-4 text-neutral-800" />
          Active Channels
        </Div>
        <T className="text-xs text-neutral-500">
          Select which communication channels this agent is authorized to handle.
        </T>

        <Div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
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
              color: 'text-neutral-900',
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
            const isSelected = (platforms || []).includes(item.id);
            const Icon = item.icon;
            return (
              <Div
                key={item.id}
                onPress={() => togglePlatform(item.id)}
                className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex flex-col items-center text-center gap-2 ${isSelected ? 'border-neutral-900 bg-neutral-50 shadow-2xs font-bold text-neutral-900' : 'border-neutral-200 bg-white text-neutral-400 hover:border-neutral-300'}`}
              >
                <Div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center ${isSelected ? item.color : 'text-neutral-400'}`}
                >
                  <ZIcon as={Icon} className="w-5 h-5" />
                </Div>
                <T className="text-xs">{item.name}</T>
                <Div
                  className={`text-[10px] px-2 py-0.5 rounded-full ${isSelected ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-400'}`}
                >
                  {isSelected ? 'Enabled' : 'Disabled'}
                </Div>
              </Div>
            );
          })}
        </Div>
      </Div>

      {/* Operational Hours & Timezone Schedule */}
      <Div className="bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-xs space-y-5">
        <Div className="flex items-center justify-between">
          <Div>
            <Div className="text-sm font-bold text-neutral-900 flex items-center gap-2">
              <ZIcon as={Clock} className="w-4 h-4 text-neutral-800" />
              Availability & Operating Schedule
            </Div>
            <Div className="text-xs text-neutral-500 mt-0.5">
              Control when the agent autonomously replies vs when inquiries are held. Default is 24/7.
            </Div>
          </Div>

          <Div className="flex items-center gap-2 bg-neutral-100 p-1 rounded-xl">
            <Btn
              onPress={() => setIs24x7(true)}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${is24x7 ? 'bg-white text-neutral-900 shadow-2xs' : 'text-neutral-500 hover:text-neutral-800'}`}
            >
              24/7 Autonomous
            </Btn>
            <Btn
              onPress={() => setIs24x7(false)}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${!is24x7 ? 'bg-white text-neutral-900 shadow-2xs' : 'text-neutral-500 hover:text-neutral-800'}`}
            >
              Custom Schedule
            </Btn>
          </Div>
        </Div>

        {!is24x7 && (
          <Div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200 space-y-4 animate-in fade-in">
            <Div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Div className="space-y-2">
                <Div className="block text-xs font-semibold text-neutral-700">Business Timezone</Div>
                <Div className="relative">
                  <ZIcon
                    as={Search}
                    className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  />
                  <Input
                    value={timezoneSearch}
                    onChangeText={(v: string) =>
                      ((e) => setTimezoneSearch(e.target.value))({
                        target: {
                          value: v,
                        },
                      } as any)
                    }
                    placeholder="Search timezone (e.g. Nigeria, London, UTC+1)..."
                    className="w-full pl-8 pr-7 py-1.5 text-xs border border-neutral-300 rounded-xl bg-white focus:outline-none"
                  />
                  {timezoneSearch && (
                    <Btn
                      onPress={() => setTimezoneSearch('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
                    >
                      <ZIcon as={X} className="w-3.5 h-3.5" />
                    </Btn>
                  )}
                </Div>
                <Div className="relative">
                  <ZIcon as={Globe} className="w-4 h-4 text-neutral-400 absolute left-3 top-2.5" />
                  <Select
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs border border-neutral-300 rounded-xl bg-white focus:outline-none"
                  >
                    {TIMEZONE_GROUPS.map((group) => {
                      const q = timezoneSearch.trim().toLowerCase();
                      const filteredOptions = q
                        ? group.options.filter(
                            (opt) =>
                              opt.value === timezone ||
                              opt.label.toLowerCase().includes(q) ||
                              opt.value.toLowerCase().includes(q) ||
                              group.label.toLowerCase().includes(q) ||
                              opt.keywords.toLowerCase().includes(q),
                          )
                        : group.options;
                      if (filteredOptions.length === 0) return null;
                      return (
                        <Div key={group.label} label={group.label}>
                          {filteredOptions.map((opt) => (
                            <Option key={opt.value} value={opt.value}>
                              {opt.label}
                            </Option>
                          ))}
                        </Div>
                      );
                    })}
                  </Select>
                </Div>
              </Div>

              <Div>
                <Div className="block text-xs font-semibold text-neutral-700 mb-1">Active Start Time</Div>
                <Input
                  value={startHour}
                  onChangeText={(v: string) =>
                    ((e) => setStartHour(e.target.value))({
                      target: {
                        value: v,
                      },
                    } as any)
                  }
                  className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-xl bg-white focus:outline-none"
                />
              </Div>

              <Div>
                <Div className="block text-xs font-semibold text-neutral-700 mb-1">Active End Time</Div>
                <Input
                  value={endHour}
                  onChangeText={(v: string) =>
                    ((e) => setEndHour(e.target.value))({
                      target: {
                        value: v,
                      },
                    } as any)
                  }
                  className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-xl bg-white focus:outline-none"
                />
              </Div>
            </Div>

            <T className="text-[11px] text-neutral-500">
              Outside these hours, the agent holds incoming messages and queues a polite greeting stating when the
              business reopens.
            </T>
          </Div>
        )}
      </Div>
    </Div>
  );
};
