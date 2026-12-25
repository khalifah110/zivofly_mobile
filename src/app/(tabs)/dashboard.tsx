import { Page } from '@/components/web';
import { useApp } from '@/lib/appState';
import { DashboardPage } from '@/screens/DashboardPage';

export default function Screen() {
  const { connections, navigate, activeWorkspace } = useApp();
  return (
    <Page>
      <DashboardPage key={activeWorkspace?.id || 'default'} connections={connections} onNavigate={navigate} />
    </Page>
  );
}
