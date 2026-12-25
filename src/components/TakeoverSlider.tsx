// Ported from the website: src/components/TakeoverSlider.tsx
import { Div, T, Btn, Icon as ZIcon } from '@/components/web';
import React from 'react';
import { Bot, User as UserIcon } from 'lucide-react-native';
import { ConversationStatus } from '@/shared/types';
interface TakeoverSliderProps {
  status: ConversationStatus;
  onChange: (target: 'human' | 'agent') => void;
  disabled?: boolean;
}
export const TakeoverSlider: React.FC<TakeoverSliderProps> = ({ status, onChange, disabled = false }) => {
  const isAgent = status === 'agent_active';
  const isHuman = status === 'human_takeover' || status === 'human_needed';
  const handleSelect = (target: 'human' | 'agent') => {
    if (disabled) return;
    if (target === 'agent' && !isAgent) {
      onChange('agent');
    } else if (target === 'human' && !isHuman) {
      onChange('human');
    }
  };
  const handleToggle = () => {
    if (disabled) return;
    onChange(isAgent ? 'human' : 'agent');
  };
  return (
    <Div className="flex flex-col sm:flex-row items-end sm:items-center gap-2">
      <Div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground mr-1">
        <T>Answering:</T>
      </Div>

      {/* The Slide Bar */}
      <Div
        className={`relative inline-flex items-center p-1 rounded-xl bg-muted/70 border border-border transition-all select-none shadow-inner ${disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
        onPress={(e) => {
          // If clicked on padding or container, toggle
          if (e.target === e.currentTarget) {
            handleToggle();
          }
        }}
      >
        {/* Animated Sliding Background Indicator */}
        <Div
          className={`absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-lg transition-all duration-200 ease-out shadow-xs pointer-events-none ${isHuman ? 'left-1 bg-amber-500 text-white shadow-amber-500/20' : 'left-[calc(50%+2px)] bg-emerald-600 dark:bg-emerald-500 text-white shadow-emerald-600/20'}`}
        />

        {/* Human Button */}
        <Btn
          disabled={disabled}
          onPress={(e) => {
            e.stopPropagation();
            handleSelect('human');
          }}
          className={`relative z-10 flex items-center justify-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer min-w-[76px] ${isHuman ? 'text-white' : 'text-muted-foreground hover:text-foreground'}`}
        >
          <ZIcon as={UserIcon} className="size-3.5" />
          <T>Human</T>
        </Btn>

        {/* Agent Button */}
        <Btn
          disabled={disabled}
          onPress={(e) => {
            e.stopPropagation();
            handleSelect('agent');
          }}
          className={`relative z-10 flex items-center justify-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer min-w-[76px] ${isAgent ? 'text-white' : 'text-muted-foreground hover:text-foreground'}`}
        >
          <ZIcon as={Bot} className="size-3.5" />
          <T>Agent</T>
          {isAgent && <Div className="size-1.5 rounded-full bg-white animate-pulse" />}
        </Btn>
      </Div>
    </Div>
  );
};
