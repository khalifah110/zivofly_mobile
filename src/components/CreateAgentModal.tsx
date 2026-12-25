// Ported from the website: src/components/CreateAgentModal.tsx
import { Div, T, Btn, Input, Icon as ZIcon } from '@/components/web';
import React, { useState } from 'react';
import {
  Agent,
  CustomVoiceConfig,
  GoogleSheetToolConfig,
  GoogleWorkspaceConfig,
  Microsoft365Config,
  SalesforceConfig,
  HubSpotConfig,
  PlatformType,
} from '@/shared/types';
import { apiFetch } from '@/shared/lib/api';
import { Bot, X, Phone, PhoneCall } from 'lucide-react-native';
import { Instagram, Facebook } from '@/components/brandIcons';
import { GoogleSheetToolSection } from '@/components/GoogleSheetToolSection';
import { GoogleWorkspaceSection } from '@/components/GoogleWorkspaceSection';
import { Microsoft365Section } from '@/components/Microsoft365Section';
import { SalesforceSection } from '@/components/SalesforceSection';
import { HubSpotSection } from '@/components/HubSpotSection';
import { GOOGLE_SHEET_TEMPLATES } from '@/shared/data/sheetTemplates';
import { CustomAgentVoiceSection } from '@/components/CustomAgentVoiceSection';
import { TikTokLogo } from '@/components/BrandLogos';
import { toast } from 'sonner-native';
interface CreateAgentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAgentCreated: (agent: Agent) => void;
}
export const CreateAgentModal: React.FC<CreateAgentModalProps> = ({ isOpen, onClose, onAgentCreated }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [roleAndDuties, setRoleAndDuties] = useState('');
  const [customVoice, setCustomVoice] = useState<CustomVoiceConfig | undefined>(undefined);
  const [platforms, setPlatforms] = useState<PlatformType[]>(['whatsapp', 'instagram']);
  const [sheetToolConfig, setSheetToolConfig] = useState<GoogleSheetToolConfig>(GOOGLE_SHEET_TEMPLATES[0].config);
  const [googleWorkspaceConfig, setGoogleWorkspaceConfig] = useState<GoogleWorkspaceConfig>({
    drive: {
      enabled: false,
      status: 'disconnected',
    },
    docs: {
      enabled: false,
      status: 'disconnected',
    },
    sheets: GOOGLE_SHEET_TEMPLATES[0].config,
    calendar: {
      enabled: false,
      status: 'disconnected',
    },
  });
  const [microsoft365Config, setMicrosoft365Config] = useState<Microsoft365Config>({
    outlook: {
      enabled: false,
      status: 'disconnected',
    },
    excel: {
      enabled: false,
      status: 'disconnected',
    },
    word: {
      enabled: false,
      status: 'disconnected',
    },
    sharepoint: {
      enabled: false,
      status: 'disconnected',
    },
  });
  const [salesforceConfig, setSalesforceConfig] = useState<SalesforceConfig>({
    salesCloud: {
      enabled: false,
      status: 'disconnected',
    },
    serviceCloud: {
      enabled: false,
      status: 'disconnected',
    },
    contacts: {
      enabled: false,
      status: 'disconnected',
    },
    marketingCloud: {
      enabled: false,
      status: 'disconnected',
    },
  });
  const [hubspotConfig, setHubspotConfig] = useState<HubSpotConfig>({
    contacts: {
      enabled: false,
      status: 'disconnected',
    },
    deals: {
      enabled: false,
      status: 'disconnected',
    },
    serviceHub: {
      enabled: false,
      status: 'disconnected',
    },
    marketingForms: {
      enabled: false,
      status: 'disconnected',
    },
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  if (!isOpen) return null;
  const togglePlatform = (p: PlatformType) => {
    const list = platforms || [];
    if (list.includes(p)) {
      setPlatforms(list.filter((x) => x !== p));
    } else {
      setPlatforms([...list, p]);
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedRoleAndDuties = roleAndDuties.trim();
    if (!trimmedName && !trimmedRoleAndDuties) {
      toast.error('Agent name and Role and duties are required.');
      return;
    }
    if (!trimmedName) {
      toast.error('Agent name is required.');
      return;
    }
    if (!trimmedRoleAndDuties) {
      toast.error('Role and duties are required.');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await apiFetch('/api/agents', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: trimmedName,
          description: description || 'Multi-platform automated AI agent with database integration',
          roleAndDuties: trimmedRoleAndDuties,
          customVoice,
          platforms,
          whatItRepliesTo: {
            replyDMs: true,
            replyComments: true,
            commentKeywords: 'price, delivery, how much',
            replyTags: true,
            tagAllowedAccounts: '@partner, @reseller',
          },
          tools: {
            googleSheet: googleWorkspaceConfig.sheets || sheetToolConfig,
            googleWorkspace: googleWorkspaceConfig,
            microsoft365: microsoft365Config,
            salesforce: salesforceConfig,
            hubspot: hubspotConfig,
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.agent) {
        onAgentCreated(data.agent);
        onClose();
        setName('');
        setDescription('');
        setRoleAndDuties('');
        setCustomVoice(undefined);
      } else {
        toast.error(data?.error || 'Failed to create agent');
      }
    } catch (err) {
      console.error('Agent creation error', err);
      toast.error('Could not create agent');
    } finally {
      setIsSubmitting(false);
    }
  };
  return (
    <Div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <Div className="bg-background rounded-2xl max-w-2xl w-full shadow-2xl border border-border overflow-hidden text-foreground flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <Div className="p-5 border-b border-border flex items-center justify-between shrink-0">
          <Div className="flex items-center gap-2.5">
            <Div className="w-8 h-8 rounded-xl bg-primary text-primary-foreground flex items-center justify-center">
              <ZIcon as={Bot} className="w-4 h-4" />
            </Div>
            <Div>
              <T className="text-base font-semibold text-foreground">Create New AI Agent</T>
              <T className="text-xs text-muted-foreground">
                Configure your agent identity, communication channels, and Google Sheet database tool.
              </T>
            </Div>
          </Div>
          <Btn
            onPress={onClose}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <ZIcon as={X} className="w-4 h-4" />
          </Btn>
        </Div>

        {/* Modal Scrollable Body */}
        <Div className="p-6 overflow-y-auto space-y-5">
          <Div className="space-y-5">
            <Div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Div className="space-y-1.5">
                <Div className="block text-xs font-semibold text-foreground">Agent Name *</Div>
                <Input
                  value={name}
                  onChangeText={(v: string) =>
                    ((e) => setName(e.target.value))({
                      target: {
                        value: v,
                      },
                    } as any)
                  }
                  placeholder="e.g. Customer Support Concierge"
                  className="w-full px-3 py-2 text-xs border border-border bg-card rounded-xl focus:border-primary focus:outline-none"
                />
              </Div>

              <Div className="space-y-1.5">
                <Div className="block text-xs font-semibold text-foreground">Short Description</Div>
                <Input
                  value={description}
                  onChangeText={(v: string) =>
                    ((e) => setDescription(e.target.value))({
                      target: {
                        value: v,
                      },
                    } as any)
                  }
                  placeholder="e.g. Handles appointments and inventory queries"
                  className="w-full px-3 py-2 text-xs border border-border bg-card rounded-xl focus:border-primary focus:outline-none"
                />
              </Div>
            </Div>

            <Div className="space-y-1.5">
              <Div className="block text-xs font-semibold text-foreground">Role & Duties Prompt</Div>
              <Input
                rows={2}
                value={roleAndDuties}
                onChangeText={(v: string) =>
                  ((e) => setRoleAndDuties(e.target.value))({
                    target: {
                      value: v,
                    },
                  } as any)
                }
                placeholder="Specify duties, tone, and guidance (e.g. Welcome customers warmly, check database for product prices and availability, take booking requests)..."
                className="w-full px-3 py-2 text-xs border border-border bg-card rounded-xl focus:border-primary focus:outline-none"
                multiline
              />
            </Div>

            {/* Custom Agent Voice (under Roles and Duties) */}
            <CustomAgentVoiceSection value={customVoice} onChange={setCustomVoice} />

            <Div className="space-y-1.5">
              <Div className="block text-xs font-semibold text-foreground">Enabled Platforms</Div>
              <Div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {[
                  {
                    id: 'whatsapp' as PlatformType,
                    name: 'WhatsApp',
                    icon: Phone,
                  },
                  {
                    id: 'instagram' as PlatformType,
                    name: 'Instagram',
                    icon: Instagram,
                  },
                  {
                    id: 'tiktok' as PlatformType,
                    name: 'TikTok',
                    icon: TikTokLogo,
                  },
                  {
                    id: 'call' as PlatformType,
                    name: 'Phone call',
                    icon: PhoneCall,
                  },
                  {
                    id: 'messenger' as PlatformType,
                    name: 'Messenger',
                    icon: Facebook,
                  },
                ].map((p) => {
                  const active = (platforms || []).includes(p.id);
                  const Icon = p.icon;
                  return (
                    <Btn
                      key={p.id}
                      onPress={() => togglePlatform(p.id)}
                      className={`p-2 rounded-xl border text-xs font-medium flex items-center justify-center gap-2 transition-all ${active ? 'border-primary bg-primary/10 text-primary font-semibold' : 'border-border text-muted-foreground hover:border-border/80'}`}
                    >
                      <ZIcon as={Icon} className="w-3.5 h-3.5" />
                      <T>{p.name}</T>
                    </Btn>
                  );
                })}
              </Div>
            </Div>

            {/* Section: Agent tools - Google Workspace, Microsoft 365, Salesforce, HubSpot */}
            <Div className="pt-2 border-t border-border space-y-4">
              <GoogleWorkspaceSection
                value={googleWorkspaceConfig}
                onChange={(updated) => {
                  setGoogleWorkspaceConfig(updated);
                  if (updated.sheets) {
                    setSheetToolConfig(updated.sheets);
                  }
                }}
              />
              <Microsoft365Section value={microsoft365Config} onChange={setMicrosoft365Config} />
              <SalesforceSection value={salesforceConfig} onChange={setSalesforceConfig} />
              <HubSpotSection value={hubspotConfig} onChange={setHubspotConfig} />
            </Div>
          </Div>
        </Div>

        {/* Modal Footer */}
        <Div className="p-4 border-t border-border bg-muted/20 flex items-center justify-end gap-2 shrink-0">
          <Btn
            onPress={onClose}
            className="px-4 py-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Cancel
          </Btn>
          <Btn
            disabled={isSubmitting}
            className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 rounded-xl shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting ? 'Creating agent…' : 'Create Agent'}
          </Btn>
        </Div>
      </Div>
    </Div>
  );
};
