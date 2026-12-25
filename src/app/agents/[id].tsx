import { useLocalSearchParams } from 'expo-router';
import { BackBar } from '@/components/BackBar';
import { Page } from '@/components/web';
import { useApp } from '@/lib/appState';
import { AgentDetailPage } from '@/screens/AgentDetailPage';

export default function Screen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const a = useApp();
  return (
    <>
      <BackBar />
      <Page>
        <AgentDetailPage
          agentId={String(id || '')}
          agents={a.agents}
          connections={a.connections}
          onNavigate={a.navigate}
          onAgentCreated={a.onAgentCreated}
          onAgentUpdated={a.onAgentUpdated}
          onAgentDeleted={a.onAgentDeleted}
        />
      </Page>
    </>
  );
}
