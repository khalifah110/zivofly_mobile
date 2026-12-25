// Ported from the website: src/pages/DashboardPage.tsx
import { Div, T, Btn, Icon as ZIcon } from '@/components/web';
import React from 'react';
import { Settings } from 'lucide-react-native';
import { ChannelIcon } from '@/components/ChannelIcon';
import { ChannelConnection } from '@/shared/types';
interface DashboardPageProps {
  connections: ChannelConnection[];
  onNavigate: (path: string) => void;
}
export const DashboardPage: React.FC<DashboardPageProps> = ({ connections, onNavigate }) => {
  return (
    <Div className="space-y-12">
      {/* Connected Accounts Section */}
      <Div className="space-y-4">
        <Div>
          <T className="text-2xl font-medium tracking-tight text-foreground">Connected accounts</T>
          <Div className="mt-1 text-sm text-muted-foreground">Accounts your agent is active on.</Div>
        </Div>

        {connections.length === 0 ? (
          <Div className="surface-card p-8 text-center text-sm text-muted-foreground">
            Nothing connected yet. Connect your channels on the zivofly.app website.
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
