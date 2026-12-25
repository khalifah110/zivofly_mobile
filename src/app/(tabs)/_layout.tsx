// The website's header links (Channels, Agents, Inbox, Billing, Profile) as a bottom tab bar.
import React from 'react';
import { Tabs } from 'expo-router';
import { Bot, Coins, Inbox, LayoutGrid, User as UserIcon } from 'lucide-react-native';
import { useResolveClassNames } from 'uniwind';
import { Header } from '@/components/Header';

export default function TabsLayout() {
  const primary: any = useResolveClassNames('text-primary');
  const muted: any = useResolveClassNames('text-muted-foreground');
  const bar: any = useResolveClassNames('bg-background border-border');
  const icon = (Comp: any) => ({ color, size }: any) => <Comp color={color} size={size - 2} />;
  return (
    <Tabs
      id={undefined}
      screenOptions={{
        header: () => <Header />,
        tabBarActiveTintColor: primary.color,
        tabBarInactiveTintColor: muted.color,
        tabBarStyle: { backgroundColor: bar.backgroundColor, borderTopColor: bar.borderColor },
        tabBarLabelStyle: { fontFamily: 'WorkSans_500Medium', fontSize: 11 },
      }}
    >
      <Tabs.Screen name="dashboard" options={{ title: 'Channels', tabBarIcon: icon(LayoutGrid) }} />
      <Tabs.Screen name="agents" options={{ title: 'Agents', tabBarIcon: icon(Bot) }} />
      <Tabs.Screen name="inbox" options={{ title: 'Inbox', tabBarIcon: icon(Inbox) }} />
      <Tabs.Screen name="billing" options={{ title: 'Billing', tabBarIcon: icon(Coins) }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon(UserIcon) }} />
    </Tabs>
  );
}
