// Ported from the website: src/pages/DashboardPage.tsx
import { Div, T, Btn, Icon as ZIcon } from '@/components/web';
import React from 'react';
import { ArrowRight, Settings } from 'lucide-react-native';
import { ChannelIcon } from '@/components/ChannelIcon';
import { CHANNELS } from '@/shared/lib/channels';
import { ChannelConnection } from '@/shared/types';
interface DashboardPageProps {
  connections: ChannelConnection[];
  onNavigate: (path: string) => void;
}
export const DashboardPage: React.FC<DashboardPageProps> = ({ connections, onNavigate }) => {
  return (
    <Div className="space-y-12">
      {/* Top Header */}
      <Div>
        <T className="text-4xl font-normal tracking-tight text-foreground">What would you like to automate?</T>
        <Div className="mt-2 text-muted-foreground">
          Choose a channel. We handle the connection, the training and the replies.
        </Div>
      </Div>

      {/* 5 Channel Selection Cards */}
      <Div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {(['whatsapp', 'instagram', 'tiktok', 'call', 'messenger'] as const).map((key) => {
          const channel = CHANNELS[key];
          if (!channel) return null;
          return (
            <Btn
              key={channel.key}
              onPress={() => onNavigate(`/connect/${channel.key}`)}
              className="surface-card flex flex-col justify-between p-6 text-left transition-all hover:border-border/80 hover:shadow-md group"
            >
              <Div>
                <Div className="size-11 rounded-xl bg-accent flex items-center justify-center mb-4">
                  <ChannelIcon channel={channel.key} size={22} />
                </Div>
                <T className="text-xl font-medium text-foreground">{channel.name}</T>
                <Div className="mt-2 text-sm text-muted-foreground leading-relaxed">{channel.tagline}</Div>
              </Div>

              <Div className="mt-6 flex items-center gap-1.5 text-xs font-medium text-primary group-hover:translate-x-1 transition-transform">
                <T>Connect</T>
                <ZIcon as={ArrowRight} className="size-3.5" />
              </Div>
            </Btn>
          );
        })}
      </Div>

      {/* Connected Accounts Section */}
      <Div className="space-y-4">
        <Div>
          <T className="text-2xl font-medium tracking-tight text-foreground">Connected accounts</T>
          <Div className="mt-1 text-sm text-muted-foreground">Accounts your agent is active on.</Div>
        </Div>

        {connections.length === 0 ? (
          <Div className="surface-card p-8 text-center text-sm text-muted-foreground">
            Nothing connected yet. Pick a channel above to get started.
          </Div>
        ) : (
          <Div className="grid gap-3">
            {connections.map((conn) => {
              const isConnected = conn.status === 'connected';
              const isWhatsApp = conn.channel === 'whatsapp';
              return (
                <Div key={conn.id} className="surface-card flex flex-wrap items-center justify-between gap-4 p-5">
                  <Div className="flex items-center gap-4">
                    <Div className="size-10 rounded-xl bg-accent flex items-center justify-center shrink-0">
                      <ChannelIcon channel={conn.channel} size={20} />
                    </Div>
                    <Div>
                      <Div className="flex items-center gap-2">
                        <T className="font-medium text-foreground">{conn.display_name}</T>
                        {isConnected ? (
                          <Div className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                            <Div className="size-1.5 rounded-full bg-emerald-500" />
                            connected
                          </Div>
                        ) : (
                          <Div className="inline-flex items-center rounded-full border border-border bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                            disconnected
                          </Div>
                        )}
                      </Div>
                      <Div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                        <T>{conn.handle}</T>
                        {isConnected && (
                          <>
                            <T>•</T>
                            <T>{conn.agents?.name ? `Answering: ${conn.agents.name}` : 'No agent assigned'}</T>
                          </>
                        )}
                      </Div>
                    </Div>
                  </Div>

                  <Div className="flex items-center gap-2">
                    {(isWhatsApp || conn.channel === 'instagram') && !isConnected && (
                      <Btn
                        onPress={() => onNavigate(`/connect/${conn.channel}`)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-95 transition-opacity cursor-pointer"
                      >
                        <T>Reconnect</T>
                        <ZIcon as={ArrowRight} className="size-3.5" />
                      </Btn>
                    )}
                    <Btn
                      onPress={() => onNavigate(`/channels/${conn.id}`)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent transition-colors cursor-pointer"
                    >
                      <ZIcon as={Settings} className="size-3.5" />
                      <T>Settings</T>
                    </Btn>
                  </Div>
                </Div>
              );
            })}
          </Div>
        )}
      </Div>
    </Div>
  );
};
