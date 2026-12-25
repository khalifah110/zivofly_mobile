// Shown where the website has a "Connect" button: connecting is done on the website only.
import React from 'react';
import { Globe } from 'lucide-react-native';
import { Div, Icon, T } from './web';

export function WebsiteOnlyNote() {
  return (
    <Div className="flex items-center gap-1.5 rounded-xl border border-border bg-muted px-3 py-2 text-xs text-muted-foreground">
      <Icon as={Globe} className="size-3.5" />
      <T>Connect on the zivofly.app website</T>
    </Div>
  );
}
