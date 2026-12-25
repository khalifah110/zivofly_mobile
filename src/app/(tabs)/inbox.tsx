import { useEffect } from 'react';
import { useIsFocused } from 'expo-router';
import { Page } from '@/components/web';
import { useApp } from '@/lib/appState';
import { InboxPage } from '@/screens/InboxPage';

export default function Screen() {
  const a = useApp();
  const focused = useIsFocused();
  const ws = a.activeWorkspace?.id || null;
  // Same as the website: refresh on open and every 4 seconds while the Inbox is open.
  useEffect(() => {
    if (!focused || !ws) return;
    void a.refreshConversations(ws);
    const id = setInterval(() => void a.refreshConversations(ws), 4000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focused, ws]);
  return (
    <Page>
      <InboxPage key={ws || 'default'} workspaceId={ws} conversations={a.conversations} onUpdateConversation={a.onUpdateConversation} onHideConversation={a.onHideConversation} />
    </Page>
  );
}
