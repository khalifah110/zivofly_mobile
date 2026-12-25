import { Page } from '@/components/web';
import { useApp } from '@/lib/appState';
import { ProfilePage } from '@/screens/ProfilePage';

export default function Screen() {
  const a = useApp();
  return (
    <Page>
      <ProfilePage
        key={a.activeWorkspace?.id || 'default'}
        user={a.user}
        agents={a.agents}
        connections={a.connections}
        activeWorkspace={a.activeWorkspace}
        workspaceRecoveryError={a.workspaceRecoveryError}
        onRetryWorkspace={() => void a.loadData()}
        onUserUpdated={a.onUserUpdated}
        onAccountDeleted={a.onAccountDeleted}
        onNavigate={a.navigate}
        onSignOut={a.signOut}
      />
    </Page>
  );
}
