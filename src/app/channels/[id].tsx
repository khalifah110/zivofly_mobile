import { useLocalSearchParams } from 'expo-router';
import { BackBar } from '@/components/BackBar';
import { Page } from '@/components/web';
import { useApp } from '@/lib/appState';
import { ChannelSettingsPage } from '@/screens/ChannelSettingsPage';

export default function Screen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const a = useApp();
  return (
    <>
      <BackBar />
      <Page>
        <ChannelSettingsPage
          connectionId={String(id || '')}
          connections={a.connections}
          agents={a.agents}
          workspaceId={a.activeWorkspace?.id || null}
          onNavigate={a.navigate}
          onConnectionUpdated={a.onConnectionUpdated}
          onRefreshConnections={a.refreshConnections}
        />
      </Page>
    </>
  );
}
