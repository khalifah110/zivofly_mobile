// Ported from the website: src/components/HubSpotSection.tsx
import { Div, T, Btn, Icon as ZIcon } from '@/components/web';
import React from 'react';
import { CheckCircle2, Users, BadgeDollarSign, Ticket, SendHorizontal } from 'lucide-react-native';
import { toast } from 'sonner-native';
import { HubSpotConfig } from '@/shared/types';
import { HubSpotLogo } from '@/components/BrandLogos';
interface HubSpotSectionProps {
  value?: HubSpotConfig;
  onChange?: (config: HubSpotConfig) => void;
  compact?: boolean;
}
export const HubSpotSection: React.FC<HubSpotSectionProps> = ({ value, onChange, compact = false }) => {
  // Safe fallback state
  const config: HubSpotConfig = value || {
    enabled: false,
    status: 'disconnected',
  };
  const isConnected = Boolean(
    config.enabled ||
    config.status === 'connected' ||
    config.contacts?.status === 'connected' ||
    config.deals?.status === 'connected' ||
    config.serviceHub?.status === 'connected' ||
    config.marketingForms?.status === 'connected',
  );
  const accountEmail = config.accountEmail || config.contacts?.accountEmail || 'business@hubspot.com';
  const portalId = config.portalId || '48291034';
  const handleDisconnect = () => {
    const updated: HubSpotConfig = {
      enabled: false,
      status: 'disconnected',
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
    };
    onChange?.(updated);
    toast.success('Disconnected from HubSpot');
  };
  return (
    <Div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden transition-all">
      <Div className="p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <Div className="flex items-start sm:items-center gap-3.5">
          {/* HubSpot Official Sprocket Logo */}
          <Div className="flex size-11 items-center justify-center rounded-xl bg-white dark:bg-muted border border-border shadow-xs shrink-0 p-2">
            <HubSpotLogo className="size-6" />
          </Div>

          <Div>
            <Div className="flex items-center gap-2 flex-wrap">
              <T className="text-sm font-bold text-foreground">HubSpot</T>
              {isConnected ? (
                <Div className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  <ZIcon as={CheckCircle2} className="size-3" />
                  <T>Connected</T>
                </Div>
              ) : (
                <Div className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground border border-border">
                  Available
                </Div>
              )}
            </Div>
            <Div className="text-xs text-muted-foreground mt-0.5 max-w-xl">
              Connect your HubSpot account to automatically synchronize customer contacts, track deals, and log
              conversation tickets in real time.
            </Div>
          </Div>
        </Div>

        {/* Action Button */}
        <Div className="flex items-center gap-2 self-start sm:self-center shrink-0">
          {isConnected ? (
            <Div className="flex items-center gap-2">
              <Div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <ZIcon as={CheckCircle2} className="size-3.5" />
                <T>Active</T>
              </Div>
              <Btn
                onPress={handleDisconnect}
                className="px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-xl border border-border hover:border-destructive/30 transition-colors cursor-pointer"
              >
                Disconnect
              </Btn>
            </Div>
          ) : (
            <Btn
              disabled
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-muted px-4 py-2 text-xs font-semibold text-muted-foreground cursor-not-allowed opacity-80"
            >
              <HubSpotLogo className="size-3.5 opacity-75" />
              <T>Coming Soon</T>
            </Btn>
          )}
        </Div>
      </Div>

      {/* Connected Details Banner */}
      {isConnected && (
        <Div className="border-t border-border px-5 py-4 bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <Div className="flex items-center gap-2 text-muted-foreground">
            <T className="font-semibold text-foreground">Connected Account:</T>
            <Div className="font-mono text-[11px] bg-background px-2 py-0.5 rounded border border-border text-foreground">
              {accountEmail}
            </Div>
            <T className="text-[11px] text-muted-foreground">(Portal: {portalId})</T>
          </Div>

          <Div className="flex items-center gap-3 text-[11px] text-muted-foreground flex-wrap">
            <Div className="inline-flex items-center gap-1">
              <ZIcon as={Users} className="size-3 text-[#FF7A59]" /> Contacts
            </Div>
            <Div className="inline-flex items-center gap-1">
              <ZIcon as={BadgeDollarSign} className="size-3 text-[#FF7A59]" /> Deals
            </Div>
            <Div className="inline-flex items-center gap-1">
              <ZIcon as={Ticket} className="size-3 text-[#FF7A59]" /> Tickets
            </Div>
            <Div className="inline-flex items-center gap-1">
              <ZIcon as={SendHorizontal} className="size-3 text-[#FF7A59]" /> Forms
            </Div>
          </Div>
        </Div>
      )}
    </Div>
  );
};
