// Ported from the website: src/components/ManualPauseWarningModal.tsx
import { Div, T, Btn, Icon as ZIcon } from '@/components/web';
import React from 'react';
import { AlertTriangle, PowerOff, X, ShieldAlert } from 'lucide-react-native';
interface ManualPauseWarningModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  agentName: string;
}
export const ManualPauseWarningModal: React.FC<ManualPauseWarningModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  agentName,
}) => {
  if (!isOpen) return null;
  return (
    <Div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <Div className="bg-background rounded-2xl max-w-md w-full shadow-2xl border border-border overflow-hidden text-foreground">
        <Div className="p-6 space-y-4">
          <Div className="w-12 h-12 rounded-2xl bg-amber-500/10 flex items-center justify-center mx-auto text-amber-500 border border-amber-500/20">
            <ZIcon as={AlertTriangle} className="w-6 h-6" />
          </Div>

          <Div className="text-center space-y-1.5">
            <T className="text-base font-bold text-foreground">Manually Pause {agentName}?</T>
            <T className="text-xs text-muted-foreground leading-relaxed">
              <T className="font-semibold">Notice:</T> If you switch off the agent manually, it will remain paused and{' '}
              <T className="text-amber-500 font-semibold">can only be turned on manually</T>. All current and future
              customer chats will be held and queued for manual human response.
            </T>
          </Div>

          <Div className="bg-card p-3.5 rounded-xl border border-border text-xs text-muted-foreground space-y-1.5">
            <Div className="flex items-center gap-1.5 font-semibold text-foreground">
              <ZIcon as={ShieldAlert} className="w-4 h-4 text-amber-500" />
              <T>Automatic Sync on Resume:</T>
            </Div>
            <T className="text-[11px] leading-normal text-muted-foreground">
              When you manually turn the agent back on, Zivofly will automatically review and update its knowledge with
              all chats and inquiries that took place while the agent was off, catching up seamlessly.
            </T>
          </Div>

          <Div className="flex items-center justify-end gap-3 pt-2 border-t border-border">
            <Btn
              onPress={onClose}
              className="px-4 py-2 text-xs font-semibold text-foreground hover:bg-accent border border-border rounded-xl transition-colors"
            >
              Cancel
            </Btn>
            <Btn
              onPress={onConfirm}
              className="px-4 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:text-neutral-950 dark:hover:bg-amber-400 rounded-xl flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <ZIcon as={PowerOff} className="w-3.5 h-3.5" />
              <T>Confirm & Pause Agent</T>
            </Btn>
          </Div>
        </Div>
      </Div>
    </Div>
  );
};
