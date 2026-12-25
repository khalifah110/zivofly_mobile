// Ported from the website: src/components/DeleteAccountModal.tsx
import { Div, T, Btn, Input, Icon as ZIcon } from '@/components/web';
import { Checkbox } from '@/components/webExtra';
import React, { useState, useEffect } from 'react';
import { AlertTriangle, Trash2, X, Loader2, ShieldAlert, Check } from 'lucide-react-native';
import { User } from '@/shared/types';
interface DeleteAccountModalProps {
  isOpen: boolean;
  user: User | null;
  isDeleting?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}
export const DeleteAccountModal: React.FC<DeleteAccountModalProps> = ({
  isOpen,
  user,
  isDeleting = false,
  onConfirm,
  onClose,
}) => {
  const [confirmationInput, setConfirmationInput] = useState('');
  const [hasAcknowledged, setHasAcknowledged] = useState(false);

  // Expected confirmation phrase: user email or 'delete my account'
  const expectedEmail = user?.email?.trim().toLowerCase() || 'delete';
  const confirmationPhrase = 'delete my account';
  const isConfirmed =
    (confirmationInput.trim().toLowerCase() === expectedEmail ||
      confirmationInput.trim().toLowerCase() === confirmationPhrase) &&
    hasAcknowledged;

  // Reset states on open/close
  useEffect(() => {
    if (isOpen) {
      setConfirmationInput('');
      setHasAcknowledged(false);
    }
  }, [isOpen]);

  // Escape key handler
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
  return (
    <Div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-150"
      onPress={() => {
        if (!isDeleting) onClose();
      }}
    >
      <Div
        className="w-full max-w-lg rounded-2xl border border-destructive/30 bg-card shadow-2xl overflow-hidden p-6 sm:p-7 space-y-6 animate-in zoom-in-95 duration-150"
        onPress={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <Div className="flex items-start justify-between gap-4">
          <Div className="flex items-center gap-3.5">
            <Div className="size-12 rounded-xl bg-destructive/15 text-destructive flex items-center justify-center shrink-0 border border-destructive/20 shadow-2xs">
              <ZIcon as={ShieldAlert} className="size-6 text-destructive" />
            </Div>
            <Div>
              <T className="text-xl font-bold tracking-tight text-foreground">Delete Zivofly Account</T>
              <Div className="text-xs text-muted-foreground mt-0.5">Irreversible account and data termination</Div>
            </Div>
          </Div>

          <Btn
            onPress={onClose}
            disabled={isDeleting}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors disabled:opacity-40 cursor-pointer"
          >
            <ZIcon as={X} className="size-4.5" />
          </Btn>
        </Div>

        {/* Warning Details */}
        <Div className="space-y-3.5">
          <T className="text-sm text-foreground leading-relaxed">
            You are about to permanently delete your account for{' '}
            <T className="font-semibold text-foreground underline decoration-destructive/40 decoration-2 font-semibold">
              {user?.email || 'your profile'}
            </T>
            . This cannot be undone.
          </T>

          <Div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 space-y-2.5">
            <Div className="flex items-center gap-2 text-xs font-bold text-destructive">
              <ZIcon as={Trash2} className="size-4 shrink-0" />
              <T>What will be immediately destroyed:</T>
            </Div>
            <Div className="text-xs text-destructive/95 space-y-1.5 pl-5 list-disc leading-relaxed">
              <Div>All configured AI Agents, prompts, and custom voice models</Div>
              <Div>All connected WhatsApp, Instagram, Messenger, and Telephony channels</Div>
              <Div>All uploaded Knowledge Base PDFs, document vector RAG embeddings, and sheets</Div>
              <Div>All customer conversation logs and chat histories</Div>
              <Div>All remaining prepaid token balances and billing preferences</Div>
            </Div>
          </Div>
        </Div>

        {/* Confirmation Form */}
        <Div className="space-y-4 pt-1">
          <Div className="space-y-1.5">
            <Div className="text-xs font-medium text-foreground block">
              To confirm, type{' '}
              <T className="font-mono font-bold text-destructive select-all">{user?.email || 'delete my account'}</T>{' '}
              below:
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
              editable={!isDeleting}
              placeholder={`Type "${user?.email || 'delete my account'}" to confirm`}
              className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-destructive/40 focus:border-destructive shadow-2xs font-mono"
            />
          </Div>

          {/* Explicit acknowledgment checkbox */}
          <Div className="flex items-start gap-2.5 text-xs text-muted-foreground cursor-pointer select-none">
            <Checkbox
              type="checkbox"
              checked={hasAcknowledged}
              onChange={(e) => setHasAcknowledged(e.target.checked)}
              disabled={isDeleting}
              className="mt-0.5 size-4 rounded border-input text-destructive focus:ring-destructive/30 accent-destructive cursor-pointer"
            />
            <T className="leading-snug">
              I understand that this action is permanent and completely irreversible. All of my data will be permanently
              wiped.
            </T>
          </Div>
        </Div>

        {/* Action Buttons */}
        <Div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
          <Btn
            onPress={onClose}
            disabled={isDeleting}
            className="rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-medium text-foreground hover:bg-accent transition-colors disabled:opacity-50 cursor-pointer shadow-2xs"
          >
            Cancel & Keep Account
          </Btn>

          <Btn
            onPress={onConfirm}
            disabled={!isConfirmed || isDeleting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-destructive px-5 py-2.5 text-xs font-semibold text-destructive-foreground hover:bg-destructive/90 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-sm shadow-destructive/20"
          >
            {isDeleting ? (
              <>
                <ZIcon as={Loader2} className="size-3.5 animate-spin" />
                <T>Deleting account…</T>
              </>
            ) : (
              <>
                <ZIcon as={Trash2} className="size-3.5" />
                <T>Permanently Delete Account</T>
              </>
            )}
          </Btn>
        </Div>
      </Div>
    </Div>
  );
};
