import { Page } from '@/components/web';
import { useApp } from '@/lib/appState';
import { AgentsPage } from '@/screens/AgentsPage';

export default function Screen() {
  const a = useApp();
  return (
    <Page>
      <AgentsPage agents={a.agents} onNavigate={a.navigate} onAgentCreated={a.onAgentCreated} onAgentUpdated={a.onAgentUpdated} onAgentDeleted={a.onAgentDeleted} />
    </Page>
  );
}
