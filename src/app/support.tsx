import { BackBar } from '@/components/BackBar';
import { Page } from '@/components/web';
import { useApp } from '@/lib/appState';
import { SupportPage } from '@/screens/SupportPage';

export default function Screen() {
  const a = useApp();
  return (
    <>
      <BackBar />
      <Page contentClassName="p-0">
        <SupportPage onNavigate={a.navigate} user={a.user} />
      </Page>
    </>
  );
}
