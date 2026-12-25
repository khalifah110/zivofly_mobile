// Top bar for pages opened from a tab (agent, channel settings, support): logo + back.
import React from 'react';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { Btn, Div, Icon, T } from './web';

export function BackBar({ title }: { title?: string }) {
  const insets = useSafeAreaInsets();
  return (
    <Div className="border-b border-border bg-background" style={{ paddingTop: insets.top }}>
      <Div className="flex h-14 items-center gap-3 px-4">
        <Btn onPress={() => (router.canGoBack() ? router.back() : router.replace('/dashboard'))} className="size-9 rounded-xl border border-border bg-card items-center justify-center">
          <Icon as={ArrowLeft} className="size-4" />
        </Btn>
        <T className="font-display text-2xl font-normal tracking-tight text-foreground">{title || 'Zivofly'}</T>
      </Div>
    </Div>
  );
}
