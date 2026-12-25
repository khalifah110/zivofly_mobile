// Ported from the website: src/pages/ProfilePage.tsx
import { Div, T, Btn, Input, Icon as ZIcon } from '@/components/web';
import { Img } from '@/components/webExtra';
import React, { useState } from 'react';
import {
  Mail,
  Trash2,
  Save,
  CheckCircle2,
  AlertTriangle,
  Bot,
  LayoutGrid,
  Coins,
  LogOut,
  Building2,
  RefreshCw,
} from 'lucide-react-native';
import { toast } from 'sonner-native';
import { User, Agent, ChannelConnection, OwnerWorkspace } from '@/shared/types';
import { apiFetch } from '@/shared/lib/api';
import { DeleteAccountModal } from '@/components/DeleteAccountModal';
interface ProfilePageProps {
  user: User | null;
  agents: Agent[];
  connections: ChannelConnection[];
  activeWorkspace?: OwnerWorkspace | null;
  workspaceRecoveryError?: string | null;
  onRetryWorkspace?: () => void;
  onUserUpdated: (updatedUser: User) => void;
  onAccountDeleted: () => void;
  onNavigate: (path: string) => void;
  onSignOut: () => void;
}
export const ProfilePage: React.FC<ProfilePageProps> = ({
  user,
  agents,
  connections,
  activeWorkspace = null,
  workspaceRecoveryError = null,
  onRetryWorkspace,
  onUserUpdated,
  onAccountDeleted,
  onNavigate,
  onSignOut,
}) => {
  // Form edit states
  const resolveCleanBusinessName = (u: User | null) => {
    if (!u?.businessName) return '';
    const trimmed = u.businessName.trim();
    if (trimmed === 'My Business' || trimmed === 'My Workspace') {
      return '';
    }
    return trimmed;
  };
  const [name, setName] = useState(user?.name || '');
  const [businessName, setBusinessName] = useState(() => resolveCleanBusinessName(user));
  const [isSaving, setIsSaving] = useState(false);

  // Deletion modal state
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Sync state if user prop changes
  React.useEffect(() => {
    if (user) {
      setName(user.name || '');
      setBusinessName(resolveCleanBusinessName(user));
    }
  }, [user]);
  const hasEnteredValidBusinessName = (rawValue: string) => {
    const trimmed = rawValue.trim();
    if (!trimmed) return false;
    if (trimmed === 'My Business' || trimmed === 'My Workspace') return false;
    return true;
  };
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.error('Full name cannot be empty');
      return;
    }
    const savedName = (user?.name || '').trim();
    const trimmedBiz = businessName.trim();
    const savedBiz = resolveCleanBusinessName(user);
    const nameChanged = trimmedName !== savedName;
    const bizChanged = trimmedBiz !== savedBiz;
    const workspaceNeedsSync =
      Boolean(activeWorkspace?.id) && hasEnteredValidBusinessName(trimmedBiz) && activeWorkspace?.name !== trimmedBiz;
    const payload: Record<string, string> = {};
    if (nameChanged) {
      payload.name = trimmedName;
    }
    if (bizChanged || workspaceNeedsSync) {
      payload.businessName = trimmedBiz;
      if (activeWorkspace?.id) {
        payload.workspaceId = activeWorkspace.id;
      }
    }
    if (!nameChanged && !bizChanged && !workspaceNeedsSync) {
      toast.info('No profile changes to save');
      return;
    }
    setIsSaving(true);
    try {
      const res = await apiFetch('/api/user/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        const updated = data.user || {
          ...user,
          ...(nameChanged
            ? {
                name: trimmedName,
              }
            : {}),
          ...(bizChanged || workspaceNeedsSync
            ? {
                businessName: trimmedBiz,
              }
            : {}),
        };
        onUserUpdated(updated);
        toast.success('Profile details saved successfully', {
          icon: <ZIcon as={CheckCircle2} className="size-4 text-emerald-500" />,
        });
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData?.error || 'Failed to update profile');
      }
    } catch {
      toast.error('An error occurred while saving your profile');
    } finally {
      setIsSaving(false);
    }
  };
  const handleConfirmDeleteAccount = async () => {
    setIsDeleting(true);
    try {
      const res = await apiFetch('/api/user/account', {
        method: 'DELETE',
      });
      if (res.ok) {
        toast.success('Your account and all associated data have been permanently deleted.');
        setIsDeleteModalOpen(false);
        onAccountDeleted();
      } else {
        toast.error('Failed to delete account. Please try again.');
      }
    } catch (err) {
      console.error('Delete account error:', err);
      toast.error('Failed to delete account. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  };

  // User initials for avatar
  const getInitials = (userName?: string, userEmail?: string) => {
    if (userName && userName.trim()) {
      const parts = userName.trim().split(' ');
      if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      return parts[0].slice(0, 2).toUpperCase();
    }
    if (userEmail) return userEmail.slice(0, 2).toUpperCase();
    return 'ZI';
  };
  return (
    <Div className="space-y-8 animate-in fade-in duration-200">
      {/* Page Header */}
      <Div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
        <Div>
          <Div className="flex items-center gap-3">
            <T className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground font-display">
              Account Profile
            </T>
          </Div>
          <Div className="mt-1 text-sm text-muted-foreground">
            Manage your personal profile, credentials, and account preferences.
          </Div>
        </Div>

        <Div className="flex items-center gap-2.5">
          <Btn
            onPress={onSignOut}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-accent transition-colors shadow-2xs cursor-pointer"
          >
            <ZIcon as={LogOut} className="size-3.5" />
            <T>Sign out</T>
          </Btn>
        </Div>
      </Div>

      {/* Main Grid: Profile Info & Workspace Stats */}
      <Div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Profile Card & Edit Form (7 cols) */}
        <Div className="lg:col-span-7 surface-card p-6 sm:p-7 space-y-6">
          {/* Avatar and Identity */}
          <Div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 pb-5 border-b border-border">
            <Div className="relative">
              {user?.avatarUrl ? (
                <Img
                  src={user.avatarUrl}
                  alt={user.name || 'User avatar'}
                  className="size-16 rounded-2xl object-cover border border-border shadow-md"
                />
              ) : (
                <Div className="size-16 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center text-xl font-bold font-mono shadow-md">
                  {getInitials(user?.name, user?.email)}
                </Div>
              )}
              <Div className="absolute -bottom-1 -right-1 size-4 rounded-full bg-emerald-500 ring-2 ring-card" />
            </Div>

            <Div className="space-y-1">
              <T className="text-xl font-bold text-foreground">{user?.name || 'Zivofly User'}</T>
              <Div className="flex items-center gap-2 text-xs text-muted-foreground">
                <ZIcon as={Mail} className="size-3.5 text-muted-foreground shrink-0" />
                <T>{user?.email || 'user@example.com'}</T>
              </Div>
            </Div>
          </Div>

          {/* Edit Form */}
          <Div className="space-y-4">
            <Div className="space-y-1.5">
              <T className="text-xs font-bold text-foreground">Full name</T>
              <Input
                value={name}
                onChangeText={(v: string) =>
                  ((e) => setName(e.target.value))({
                    target: {
                      value: v,
                    },
                  } as any)
                }
                placeholder="e.g. Jane Doe"
                className="w-full rounded-xl border border-input bg-card px-3.5 py-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary shadow-2xs font-medium"
              />
            </Div>

            <Div className="space-y-1.5">
              <T className="text-xs font-bold text-foreground">Account Email</T>
              <Div className="relative">
                <Input
                  value={user?.email || ''}
                  editable={!true}
                  className="w-full rounded-xl border border-border bg-muted/50 px-3.5 py-2.5 text-xs text-muted-foreground cursor-not-allowed shadow-2xs"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                <Div className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  Verified
                </Div>
              </Div>
              <T className="text-[11px] text-muted-foreground">Your primary login email address.</T>
            </Div>

            <Div className="space-y-1.5">
              <T className="text-xs font-bold text-foreground">Business Name</T>
              <Div className="relative">
                <ZIcon
                  as={Building2}
                  className="size-3.5 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <Input
                  value={businessName}
                  onChangeText={(v: string) =>
                    ((e) => setBusinessName(e.target.value))({
                      target: {
                        value: v,
                      },
                    } as any)
                  }
                  placeholder="e.g Zivofly"
                  className="w-full rounded-xl border border-input bg-card pl-9 pr-3.5 py-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary shadow-2xs font-medium"
                />
              </Div>
            </Div>

            <Div className="pt-3 border-t border-border flex justify-end">
              <Btn
                disabled={isSaving}
                className="inline-flex items-center gap-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground px-5 py-2.5 text-xs font-semibold shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
                onPress={() =>
                  handleSaveProfile({
                    preventDefault: () => {},
                  } as any)
                }
              >
                <ZIcon as={Save} className="size-3.5" />
                <T>{isSaving ? 'Saving changes…' : 'Save Profile Changes'}</T>
              </Btn>
            </Div>
          </Div>
        </Div>

        {/* Workspace Quick Overview & Actions (5 cols) */}
        <Div className="lg:col-span-5 space-y-6">
          {/* Workspace Resources Summary Card */}
          <Div className="surface-card p-6 space-y-4">
            <Div className="flex items-center justify-between gap-2">
              <T className="text-sm font-bold text-foreground uppercase tracking-wider text-muted-foreground">
                Workspace Overview
              </T>
            </Div>

            {!activeWorkspace ? (
              <Div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-3">
                <Div className="flex items-start gap-2.5">
                  <ZIcon as={AlertTriangle} className="size-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <Div className="space-y-1">
                    <Div className="text-xs font-semibold text-foreground">No Active Workspace Found</Div>
                    <T className="text-[11px] text-muted-foreground leading-relaxed">
                      {workspaceRecoveryError ||
                        'Your account is signed in, but no workspace could be loaded or provisioned yet. Retry workspace setup or contact support if this persists.'}
                    </T>
                  </Div>
                </Div>
                {onRetryWorkspace && (
                  <Btn
                    onPress={onRetryWorkspace}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-95 transition-opacity cursor-pointer"
                  >
                    <ZIcon as={RefreshCw} className="size-3.5" />
                    <T>Retry Workspace Setup</T>
                  </Btn>
                )}
              </Div>
            ) : (
              <Div className="rounded-xl border border-border bg-muted/30 px-3.5 py-2.5 flex items-center justify-between gap-2">
                <Div className="flex items-center gap-2 min-w-0">
                  <ZIcon as={Building2} className="size-3.5 text-muted-foreground shrink-0" />
                  <T className="text-xs font-semibold text-foreground truncate">
                    {activeWorkspace.name || 'My Workspace'}
                  </T>
                </Div>
              </Div>
            )}

            <Div className="grid grid-cols-2 gap-3">
              <Div
                onPress={() => onNavigate('/agents')}
                className="rounded-xl border border-border bg-muted/30 p-3.5 space-y-1 hover:bg-muted/50 transition-colors cursor-pointer"
              >
                <Div className="flex items-center justify-between text-muted-foreground">
                  <T className="text-xs font-medium">AI Agents</T>
                  <ZIcon as={Bot} className="size-4 text-emerald-600 dark:text-emerald-400" />
                </Div>
                <Div className="text-2xl font-bold font-mono text-foreground">{agents.length}</Div>
                <T className="text-[10px] text-muted-foreground">Active Assistants</T>
              </Div>

              <Div
                onPress={() => onNavigate('/dashboard')}
                className="rounded-xl border border-border bg-muted/30 p-3.5 space-y-1 hover:bg-muted/50 transition-colors cursor-pointer"
              >
                <Div className="flex items-center justify-between text-muted-foreground">
                  <T className="text-xs font-medium">Channels</T>
                  <ZIcon as={LayoutGrid} className="size-4 text-primary" />
                </Div>
                <Div className="text-2xl font-bold font-mono text-foreground">
                  {connections.filter((c) => c.status === 'connected').length}
                </Div>
                <T className="text-[10px] text-muted-foreground">Connected Lines</T>
              </Div>
            </Div>

            <Div className="rounded-xl border border-border bg-muted/20 p-4 flex items-center justify-between gap-3">
              <Div className="flex items-center gap-3">
                <Div className="size-9 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/20">
                  <ZIcon as={Coins} className="size-4.5" />
                </Div>
                <Div>
                  <Div className="text-xs font-bold text-foreground block">Available Token</Div>
                  <T className="text-xs font-mono font-semibold text-muted-foreground">
                    {(Number(localStorage.getItem('zivofly_token_balance')) || 0).toLocaleString()} Tokens
                  </T>
                </Div>
              </Div>

              <Btn
                onPress={() => onNavigate('/billing')}
                className="rounded-lg bg-card border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-accent transition-colors shadow-2xs cursor-pointer shrink-0"
              >
                Billing
              </Btn>
            </Div>
          </Div>
        </Div>
      </Div>

      {/* ============================================================ */}
      {/* DANGER ZONE: ACCOUNT DELETION                                */}
      {/* ============================================================ */}
      <Div className="surface-card rounded-2xl border-2 border-destructive/40 bg-destructive/5 dark:bg-destructive/10 p-6 sm:p-8 space-y-5">
        <Div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <Div className="space-y-1.5 max-w-2xl">
            <Div className="flex items-center gap-2 text-destructive font-bold text-sm">
              <ZIcon as={AlertTriangle} className="size-4.5 text-destructive shrink-0" />
              <T>Danger Zone</T>
            </Div>
            <T className="text-xl font-bold tracking-tight text-foreground">Permanently Delete Your Account</T>
            <T className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Permanently delete your personal profile, all active AI agents, connected WhatsApp and telephony phone
              lines, customer conversation history, and remaining token balances. This action is irreversible.
            </T>
          </Div>

          <Btn
            onPress={() => setIsDeleteModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-destructive hover:bg-destructive/90 active:scale-[0.98] text-destructive-foreground px-5 py-2.5 text-xs font-semibold shadow-xs transition-all cursor-pointer shrink-0"
          >
            <ZIcon as={Trash2} className="size-4" />
            <T>Delete Account</T>
          </Btn>
        </Div>

        <Div className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-xs text-destructive space-y-1">
          <T className="font-bold">Please note before proceeding:</T>
          <T className="text-muted-foreground text-[11px] leading-relaxed">
            All trained prompt knowledge, custom cloned voices, document vectors, and external Google Sheets / CRM
            webhook integrations mapped to this account will be permanently unlinked and erased from Zivofly systems.
          </T>
        </Div>
      </Div>

      {/* Delete Account Confirmation Modal */}
      <DeleteAccountModal
        isOpen={isDeleteModalOpen}
        user={user}
        isDeleting={isDeleting}
        onConfirm={handleConfirmDeleteAccount}
        onClose={() => setIsDeleteModalOpen(false)}
      />
    </Div>
  );
};
