// Ported from the website: src/components/DeleteAgentModal.tsx
import { Div, T, Btn, Input, Icon as ZIcon } from '@/components/web';
import React, { useState, useEffect } from 'react';
import { AlertTriangle, Trash2, X, Loader2 } from 'lucide-react-native';
interface DeleteAgentModalProps {
  isOpen: boolean;
  agentName: string;
  isDeleting?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}
export const DeleteAgentModal: React.FC<DeleteAgentModalProps> = ({
  isOpen,
  agentName,
  isDeleting = false,
  onConfirm,
  onClose,
}) => {
  const [confirmationInput, setConfirmationInput] = useState('');

  // Reset input when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setConfirmationInput('');
    }
  }, [isOpen]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDeleting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isDeleting, onClose]);
  if (!isOpen) return null;
  const isMatch = confirmationInput.trim().toLowerCase() === agentName.trim().toLowerCase();
  return (
    <Div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
      onPress={() => {
        if (!isDeleting) onClose();
      }}
    >
      <Div
        className="w-full max-w-md rounded-2xl border border-border bg-background shadow-2xl overflow-hidden p-6 space-y-5 animate-in zoom-in-95 duration-150"
        onPress={(e) => e.stopPropagation()}
      >
        {/* Header with Close */}
        <Div className="flex items-start justify-between">
          <Div className="flex items-center gap-3">
            <Div className="size-11 rounded-xl bg-destructive/10 text-destructive flex items-center justify-center shrink-0">
              <ZIcon as={AlertTriangle} className="size-6 text-destructive" />
            </Div>
            <Div>
              <T className="text-lg font-semibold text-foreground">Delete agent</T>
              <T className="text-xs text-muted-foreground">Permanent deletion confirmation</T>
            </Div>
          </Div>
          <Btn
            onPress={onClose}
            disabled={isDeleting}
            className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent/80 transition-colors disabled:opacity-40"
          >
            <ZIcon as={X} className="size-4" />
          </Btn>
        </Div>

        {/* Content & Warning */}
        <Div className="space-y-3">
          <T className="text-sm text-foreground leading-relaxed">
            Are you sure you want to delete{' '}
            <T className="font-semibold text-foreground underline decoration-destructive/30 decoration-2 underline-offset-2">
              "{agentName}"
            </T>
            ?
          </T>

          <Div className="rounded-xl border border-destructive/20 bg-destructive/5 p-3.5 space-y-1">
            <Div className="flex items-center gap-2 text-xs font-semibold text-destructive">
              <ZIcon as={Trash2} className="size-3.5 shrink-0" />
              <T>This action is irreversible</T>
            </Div>
            <Div className="text-xs text-destructive/90 leading-relaxed pl-5.5">
              Once deleted, this agent, its custom instructions, knowledge documents, and connected Google Sheet tool
              will be permanently removed and cannot be recovered.
            </Div>
          </Div>

          {/* User Confirmation Input */}
          <Div className="space-y-2 pt-2">
            <Div className="text-xs font-medium text-foreground block">
              Please type{' '}
              <Div className="font-semibold text-foreground select-all bg-muted px-1.5 py-0.5 rounded border border-border">
                "{agentName}"
              </Div>{' '}
              to confirm:
            </Div>
            <Input
              value={confirmationInput}
              onChangeText={(v: string) =>
                ((e) => setConfirmationInput(e.target.value))({
                  target: {
                    value: v,
                  },
                } as any)
              }
              placeholder={`Type "${agentName}" to confirm`}
              autoFocus
              editable={!isDeleting}
              className="w-full rounded-lg border border-border bg-background px-3.5 py-2 text-sm text-foreground focus:border-destructive focus:ring-1 focus:ring-destructive/30 focus:outline-none placeholder:text-muted-foreground/50 transition-colors"
            />
          </Div>
        </Div>

        {/* Action Buttons */}
        <Div className="flex items-center justify-end gap-3 pt-2 border-t border-border">
          <Btn
            onPress={onClose}
            disabled={isDeleting}
            className="rounded-lg border border-border bg-background px-4 py-2 text-xs font-medium text-foreground hover:bg-accent/70 transition-colors disabled:opacity-50"
          >
            Cancel
          </Btn>
          <Btn
            onPress={onConfirm}
            disabled={!isMatch || isDeleting}
            className="rounded-lg bg-destructive px-4 py-2 text-xs font-medium text-destructive-foreground hover:bg-destructive/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 shadow-xs"
          >
            {isDeleting ? (
              <>
                <ZIcon as={Loader2} className="size-3.5 animate-spin" />
                <T>Deleting agent…</T>
              </>
            ) : (
              <>
                <ZIcon as={Trash2} className="size-3.5" />
                <T>Delete agent</T>
              </>
            )}
          </Btn>
        </Div>
      </Div>
    </Div>
  );
};
