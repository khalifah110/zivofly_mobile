// The website's top header, for phones: logo + theme switch. Page links are in the bottom tab bar.
import React from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Moon, Sun } from 'lucide-react-native';
import { Btn, Div, Icon, T } from './web';
import { useTheme } from '@/lib/theme';

export function Header() {
  const { isDark, toggleTheme } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Div className="border-b border-border bg-background" style={{ paddingTop: insets.top }}>
      <Div className="flex h-14 items-center justify-between px-4">
        <T className="font-display text-2xl font-normal tracking-tight text-foreground">Zivofly</T>
        <Btn
          onPress={toggleTheme}
          accessibilityLabel={isDark ? 'Switch to light theme' : 'Switch to high-contrast dark theme'}
          className="flex items-center justify-center size-9 rounded-xl border border-border bg-card"
        >
          {isDark ? <Icon as={Sun} className="size-4 text-amber-400" /> : <Icon as={Moon} className="size-4 text-muted-foreground" />}
        </Btn>
      </Div>
    </Div>
  );
}
