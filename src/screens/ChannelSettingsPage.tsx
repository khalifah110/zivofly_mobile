// Ported from the website: src/pages/ChannelSettingsPage.tsx
import { Div, T, Btn, Input, Icon as ZIcon } from '@/components/web';
import { Checkbox, Select, Option } from '@/components/webExtra';
import React, { useState, useEffect } from 'react';
import { AlertCircle, AlertTriangle, Loader2, Plus, RefreshCw, Trash2, Unplug, X } from 'lucide-react-native';
import { toast } from 'sonner-native';
import { CHANNELS } from '@/shared/lib/channels';
import { Agent, ChannelConnection, CommentReplyRule } from '@/shared/types';
import { apiFetch } from '@/shared/lib/api';
import { disconnectWhatsAppConnection, manageChannelConnection } from '@/shared/lib/supabaseService';
interface ChannelSettingsPageProps {
  connectionId: string;
  connections: ChannelConnection[];
  agents: Agent[];
  workspaceId?: string | null;
  onNavigate: (path: string) => void;
  onConnectionUpdated: (updated: ChannelConnection) => void;
  onRefreshConnections?: () => Promise<void>;
}
export const ChannelSettingsPage: React.FC<ChannelSettingsPageProps> = ({
  connectionId,
  connections,
  agents,
  workspaceId,
  onNavigate,
  onConnectionUpdated,
  onRefreshConnections,
}) => {
  const connection = connections.find((c) => c.id === connectionId);
  const [form, setForm] = useState({
    display_name: '',
    agent_id: '',
    reply_dms: true,
    reply_comments: true,
    reply_tags: true,
    comment_keywords: '',
    tag_accounts: '',
    always_on: true,
    active_from: '09:00',
    active_to: '18:00',
    active_days: [0, 1, 2, 3, 4, 5, 6],
    timezone: 'America/New_York',
  });

  // Instagram / Facebook Page comment automation: "if a comment contains X, reply with Y"
  const [commentRules, setCommentRules] = useState<CommentReplyRule[]>([]);
  const [saving, setSaving] = useState(false);
  const [isDisconnectDialogOpen, setIsDisconnectDialogOpen] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [disconnectError, setDisconnectError] = useState<string | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  useEffect(() => {
    if (connection) {
      setForm({
        display_name: connection.display_name || '',
        agent_id: connection.agent_id || '',
        reply_dms: connection.reply_dms ?? true,
        reply_comments: connection.reply_comments ?? true,
        reply_tags: connection.reply_tags ?? true,
        comment_keywords: (connection.comment_keywords || []).join(', '),
        tag_accounts: (connection.tag_accounts || []).join(', '),
        always_on: connection.always_on ?? true,
        active_from: connection.active_from || '09:00',
        active_to: connection.active_to || '18:00',
        active_days: connection.active_days || [0, 1, 2, 3, 4, 5, 6],
        timezone: connection.timezone || 'America/New_York',
      });
      setCommentRules(connection.comment_rules || []);
    }
  }, [connection]);
  const updateRule = (index: number, changes: Partial<CommentReplyRule>) => {
    setCommentRules((prev) =>
      prev.map((r, i) =>
        i === index
          ? {
              ...r,
              ...changes,
            }
          : r,
      ),
    );
  };
  if (!connection) {
    return (
      <Div className="mx-auto max-w-3xl space-y-4">
        <Btn onPress={() => onNavigate('/dashboard')} className="text-sm text-muted-foreground hover:text-foreground">
          ← All channels
        </Btn>
        <T className="text-sm text-muted-foreground">Connection not found.</T>
      </Div>
    );
  }
  const channelMeta = CHANNELS[connection.channel] || CHANNELS.whatsapp;
  // Keyword comment rules (reply publicly and/or by private message) for Instagram and Facebook Pages
  const hasCommentRules = connection.channel === 'instagram' || connection.channel === 'messenger';
  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        ...form,
        comment_keywords: form.comment_keywords
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        tag_accounts: form.tag_accounts
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      if (hasCommentRules) {
        // Every rule needs both a keyword and a reply text (no AI-written rule replies)
        const cleanRules = commentRules
          .map((r) => ({
            ...r,
            keyword: r.keyword.trim(),
            reply: r.reply.trim(),
          }))
          .filter((r) => r.keyword || r.reply);
        if (cleanRules.some((r) => !r.keyword || !r.reply)) {
          toast.error('Each comment rule needs both a keyword and a reply. Fill in or remove the empty rule.');
          setSaving(false);
          return;
        }
        if (cleanRules.some((r) => !r.send_dm && !r.reply_publicly)) {
          toast.error('Each comment rule needs "Send as DM" or "Reply under comment" turned on');
          setSaving(false);
          return;
        }
        Object.assign(payload, {
          comment_rules: cleanRules,
          comment_keywords: cleanRules.map((r) => r.keyword),
        });
      }
      const res = await apiFetch(`/api/connections/${connection.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        onConnectionUpdated(data.data);
        toast.success('Settings saved');
      } else {
        toast.error('Failed to save settings');
      }
    } catch {
      toast.error('Could not save settings');
    } finally {
      setSaving(false);
    }
  };
  const toggleDay = (dayIndex: number) => {
    setForm((prev) => {
      const active = prev.active_days || [];
      const exists = active.includes(dayIndex);
      const nextDays = exists ? active.filter((d) => d !== dayIndex) : [...active, dayIndex].sort();
      return {
        ...prev,
        active_days: nextDays,
      };
    });
  };
  const isWhatsApp = connection.channel === 'whatsapp';
  const isInstagram = connection.channel === 'instagram';
  const isMessenger = connection.channel === 'messenger';
  // Channels that support Disconnect / Reconnect / Delete data
  const canManageConnection = isWhatsApp || isInstagram || isMessenger;
  const channelName = channelMeta.name;
  const isConnected = connection.status === 'connected';
  const handleOpenDisconnectDialog = () => {
    setDisconnectError(null);
    setIsDisconnectDialogOpen(true);
  };
  const handleCloseDisconnectDialog = () => {
    if (isDisconnecting) return;
    setIsDisconnectDialogOpen(false);
    setDisconnectError(null);
  };
  const handleConfirmDisconnect = async () => {
    if (!connection || !canManageConnection) return;
    setIsDisconnecting(true);
    setDisconnectError(null);
    try {
      const result: {
        connection?: Partial<ChannelConnection>;
        message?: string;
      } = isWhatsApp
        ? await disconnectWhatsAppConnection({
            connectionId: connection.id,
            workspaceId: workspaceId || connection.workspace_id || null,
          })
        : await manageChannelConnection({
            action: 'disconnect',
            connectionId: connection.id,
            workspaceId: workspaceId || connection.workspace_id || null,
          });
      const updatedConnection: ChannelConnection = {
        ...connection,
        ...(result.connection || {}),
        id: connection.id,
        status: 'disconnected',
      };
      onConnectionUpdated(updatedConnection);
      if (onRefreshConnections) {
        await onRefreshConnections();
      }
      setIsDisconnectDialogOpen(false);
      setDisconnectError(null);
      toast.success(result.message || `${channelName} has been disconnected from your workspace.`);
    } catch (err: any) {
      const message = err?.message || `Could not disconnect ${channelName} right now. Please try again.`;
      setDisconnectError(message);
      toast.error(message);
    } finally {
      setIsDisconnecting(false);
    }
  };
  const handleOpenDeleteDialog = () => {
    setDeleteError(null);
    setIsDeleteDialogOpen(true);
  };
  const handleCloseDeleteDialog = () => {
    if (isDeleting) return;
    setIsDeleteDialogOpen(false);
    setDeleteError(null);
  };
  const handleConfirmDelete = async () => {
    if (!connection || !canManageConnection || isConnected) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      const result = await manageChannelConnection({
        action: 'delete',
        connectionId: connection.id,
        workspaceId: workspaceId || connection.workspace_id || null,
      });
      setIsDeleteDialogOpen(false);
      toast.success(result.message || `${channelName} and all its data have been permanently deleted.`);
      if (onRefreshConnections) {
        await onRefreshConnections();
      }
      onNavigate('/dashboard');
    } catch (err: any) {
      const message = err?.message || `Could not delete ${channelName} data right now. Please try again.`;
      setDeleteError(message);
      toast.error(message);
    } finally {
      setIsDeleting(false);
    }
  };
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return (
    <Div className="mx-auto max-w-3xl space-y-6">
      <Btn
        onPress={() => onNavigate('/dashboard')}
        className="text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
      >
        ← All channels
      </Btn>

      {/* Page Title & Save Button */}
      <Div className="flex flex-wrap items-center justify-between gap-4">
        <Div>
          <Div className="flex flex-wrap items-center gap-3">
            <T className="text-4xl font-normal tracking-tight text-foreground">{channelMeta.name}</T>
            {canManageConnection &&
              (isConnected ? (
                <Div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <Div className="size-1.5 rounded-full bg-emerald-500" />
                  Connected
                </Div>
              ) : (
                <Div className="inline-flex items-center rounded-full border border-border bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                  Disconnected
                </Div>
              ))}
          </Div>
          <Div className="mt-1 text-sm text-muted-foreground">{connection.handle}</Div>
        </Div>

        <Btn
          onPress={handleSave}
          disabled={saving}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-95 transition-opacity disabled:opacity-50 cursor-pointer"
        >
          {saving ? 'Saving…' : 'Save changes'}
        </Btn>
      </Div>

      {/* Account Label & Agent Selection */}
      <Div className="surface-card space-y-5 p-6">
        <Div className="space-y-1.5">
          <T className="text-xs font-medium text-foreground">Account label</T>
          <Input
            value={form.display_name}
            onChangeText={(v: string) =>
              ((e) =>
                setForm((prev) => ({
                  ...prev,
                  display_name: e.target.value,
                })))({
                target: {
                  value: v,
                },
              } as any)
            }
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
          />
        </Div>

        <Div className="space-y-1.5">
          <T className="text-xs font-medium text-foreground">Agent answering here</T>
          <Select
            value={form.agent_id}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                agent_id: e.target.value,
              }))
            }
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
          >
            <Option value="">No agent</Option>
            {agents.map((ag) => (
              <Option key={ag.id} value={ag.id}>
                {ag.name}
              </Option>
            ))}
          </Select>
        </Div>
      </Div>

      {/* What it replies to (only for text/social channels like Instagram, Facebook, WhatsApp; phone calls exclusively receive voice calls) */}
      {connection.channel !== 'call' && (
        <Div className="surface-card space-y-5 p-6">
          <T className="text-xl font-medium tracking-tight text-foreground">What it replies to</T>

          <Div className="flex items-center justify-between border-b border-border pb-4">
            <Div>
              <Div className="text-sm font-medium text-foreground">Direct messages</Div>
              <Div className="text-xs text-muted-foreground">Answer people who message you privately.</Div>
            </Div>
            <Checkbox
              type="checkbox"
              checked={form.reply_dms}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  reply_dms: e.target.checked,
                }))
              }
              className="size-4 accent-primary"
            />
          </Div>

          {channelMeta.supportsComments && (
            <>
              <Div className="flex items-center justify-between border-b border-border pb-4">
                <Div>
                  <Div className="text-sm font-medium text-foreground">Comments</Div>
                  <Div className="text-xs text-muted-foreground">Reply under your posts.</Div>
                </Div>
                <Checkbox
                  type="checkbox"
                  checked={form.reply_comments}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      reply_comments: e.target.checked,
                    }))
                  }
                  className="size-4 accent-primary"
                />
              </Div>

              {form.reply_comments && hasCommentRules && (
                <Div className="space-y-3 pt-1">
                  <Div>
                    <Div className="text-xs font-medium text-foreground">Comment reply rules</Div>
                    <Div className="text-xs text-muted-foreground">
                      When a comment contains the keyword, Zivofly sends your reply. Each rule needs a keyword and a
                      reply.
                    </Div>
                  </Div>

                  {commentRules.map((rule, index) => (
                    <Div key={index} className="rounded-lg border border-border bg-background p-3 space-y-2.5">
                      <Div className="flex items-center gap-2">
                        <Input
                          placeholder="Keyword, e.g. TEST"
                          value={rule.keyword}
                          onChangeText={(v: string) =>
                            ((e) =>
                              updateRule(index, {
                                keyword: e.target.value,
                              }))({
                              target: {
                                value: v,
                              },
                            } as any)
                          }
                          className="w-40 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                        />
                        <Input
                          placeholder="Reply, e.g. Noted! Check your DMs"
                          value={rule.reply}
                          onChangeText={(v: string) =>
                            ((e) =>
                              updateRule(index, {
                                reply: e.target.value,
                              }))({
                              target: {
                                value: v,
                              },
                            } as any)
                          }
                          className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                        />
                        <Btn
                          onPress={() => setCommentRules((prev) => prev.filter((_, i) => i !== index))}
                          className="rounded-lg p-2 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
                        >
                          <ZIcon as={Trash2} className="size-4" />
                        </Btn>
                      </Div>
                      <Div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                        <Div className="flex items-center gap-1.5 cursor-pointer">
                          <Checkbox
                            type="checkbox"
                            checked={rule.send_dm}
                            onChange={(e) =>
                              updateRule(index, {
                                send_dm: e.target.checked,
                              })
                            }
                            className="size-3.5 accent-primary"
                          />
                          Send as DM
                        </Div>
                        <Div className="flex items-center gap-1.5 cursor-pointer">
                          <Checkbox
                            type="checkbox"
                            checked={rule.reply_publicly}
                            onChange={(e) =>
                              updateRule(index, {
                                reply_publicly: e.target.checked,
                              })
                            }
                            className="size-3.5 accent-primary"
                          />
                          Reply under the comment
                        </Div>
                      </Div>
                    </Div>
                  ))}

                  <Btn
                    onPress={() =>
                      setCommentRules((prev) => [
                        ...prev,
                        {
                          keyword: '',
                          reply: '',
                          send_dm: true,
                          reply_publicly: false,
                        },
                      ])
                    }
                    className="flex items-center gap-1.5 rounded-lg border border-border bg-background hover:bg-accent px-3 py-2 text-xs font-medium text-foreground transition-colors cursor-pointer"
                  >
                    <ZIcon as={Plus} className="size-3.5" />
                    Add rule
                  </Btn>
                </Div>
              )}

              {form.reply_comments && !hasCommentRules && (
                <Div className="space-y-1.5 pt-1">
                  <T className="text-xs font-medium text-foreground">Only comments containing (optional)</T>
                  <Input
                    placeholder="price, cost, book, location"
                    value={form.comment_keywords}
                    onChangeText={(v: string) =>
                      ((e) =>
                        setForm((prev) => ({
                          ...prev,
                          comment_keywords: e.target.value,
                        })))({
                        target: {
                          value: v,
                        },
                      } as any)
                    }
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                  />
                </Div>
              )}
            </>
          )}
        </Div>
      )}

      {/* Working Hours */}
      <Div className="surface-card space-y-5 p-6">
        <T className="text-xl font-medium tracking-tight text-foreground">Working hours</T>

        <Div className="flex items-center justify-between border-b border-border pb-4">
          <Div>
            <Div className="text-sm font-medium text-foreground">Always available (24/7)</Div>
            <Div className="text-xs text-muted-foreground">Agent answers any time of day or night.</Div>
          </Div>
          <Checkbox
            type="checkbox"
            checked={form.always_on}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                always_on: e.target.checked,
              }))
            }
            className="size-4 accent-primary"
          />
        </Div>

        {!form.always_on && (
          <Div className="space-y-4 pt-1">
            <Div className="grid grid-cols-2 gap-4">
              <Div className="space-y-1.5">
                <T className="text-xs font-medium text-foreground">Active from</T>
                <Input
                  value={form.active_from}
                  onChangeText={(v: string) =>
                    ((e) =>
                      setForm((prev) => ({
                        ...prev,
                        active_from: e.target.value,
                      })))({
                      target: {
                        value: v,
                      },
                    } as any)
                  }
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </Div>

              <Div className="space-y-1.5">
                <T className="text-xs font-medium text-foreground">Active to</T>
                <Input
                  value={form.active_to}
                  onChangeText={(v: string) =>
                    ((e) =>
                      setForm((prev) => ({
                        ...prev,
                        active_to: e.target.value,
                      })))({
                      target: {
                        value: v,
                      },
                    } as any)
                  }
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </Div>
            </Div>

            <Div className="space-y-2">
              <T className="text-xs font-medium text-foreground">Active days</T>
              <Div className="flex flex-wrap gap-2">
                {dayNames.map((name, idx) => (
                  <Btn
                    key={name}
                    onPress={() => toggleDay(idx)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${(form.active_days || []).includes(idx) ? 'bg-primary text-primary-foreground' : 'border border-border text-muted-foreground hover:text-foreground'}`}
                  >
                    {name}
                  </Btn>
                ))}
              </Div>
            </Div>
          </Div>
        )}
      </Div>

      {/* Connection Management (Disconnect / Reconnect / Delete data) */}
      {canManageConnection && (
        <Div className={`surface-card p-6 space-y-4 ${isConnected ? 'border-destructive/25' : ''}`}>
          <Div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <Div className="space-y-1">
              <T className="text-xl font-medium tracking-tight text-foreground">{channelName} connection</T>
              {isConnected ? (
                <T className="text-sm text-muted-foreground leading-relaxed">
                  Disconnect{' '}
                  <T className="font-medium text-foreground">{connection.handle || connection.display_name}</T> from
                  Zivofly to stop receiving messages and remove its saved access credentials. Your inbox conversations
                  remain preserved.
                </T>
              ) : (
                <T className="text-sm text-muted-foreground leading-relaxed">
                  This {isWhatsApp ? 'WhatsApp number' : `${channelName} account`} is currently disconnected and no
                  longer receiving messages through Zivofly. Existing conversations remain in your inbox. You can
                  reconnect anytime, or permanently delete all of its data.
                </T>
              )}
            </Div>

            {isConnected ? (
              <Btn
                onPress={handleOpenDisconnectDialog}
                disabled={isDisconnecting}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-2 text-sm font-medium text-destructive hover:bg-destructive hover:text-destructive-foreground transition-colors cursor-pointer disabled:opacity-50"
              >
                <ZIcon as={Unplug} className="size-4" />
                <T>Disconnect {channelName}</T>
              </Btn>
            ) : (
              <Div className="flex shrink-0 flex-col sm:flex-row gap-2">
                <Btn
                  onPress={() => onNavigate(`/connect/${connection.channel}`)}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-95 transition-opacity cursor-pointer"
                >
                  <ZIcon as={RefreshCw} className="size-4" />
                  <T>Reconnect {channelName}</T>
                </Btn>
                <Btn
                  onPress={handleOpenDeleteDialog}
                  disabled={isDeleting}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-2 text-sm font-medium text-destructive hover:bg-destructive hover:text-destructive-foreground transition-colors cursor-pointer disabled:opacity-50"
                >
                  <ZIcon as={Trash2} className="size-4" />
                  <T>Delete data</T>
                </Btn>
              </Div>
            )}
          </Div>
        </Div>
      )}

      {/* Disconnect Confirmation Dialog */}
      {canManageConnection && isDisconnectDialogOpen && (
        <Div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          onPress={handleCloseDisconnectDialog}
        >
          <Div
            className="w-full max-w-md rounded-2xl border border-border bg-background p-6 shadow-2xl space-y-5"
            onPress={(e) => e.stopPropagation()}
          >
            <Div className="flex items-start justify-between gap-3">
              <Div className="flex items-start gap-3">
                <Div className="size-10 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive flex items-center justify-center shrink-0">
                  <ZIcon as={AlertTriangle} className="size-5" />
                </Div>
                <Div>
                  <T className="text-lg font-semibold text-foreground">Disconnect {channelName}?</T>
                  <Div className="mt-0.5 text-xs text-muted-foreground">
                    {connection.display_name}
                    {connection.handle && connection.handle !== connection.display_name
                      ? ` · ${connection.handle}`
                      : ''}
                  </Div>
                </Div>
              </Div>
              <Btn
                onPress={handleCloseDisconnectDialog}
                disabled={isDisconnecting}
                className="rounded-lg p-1 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer disabled:opacity-50"
              >
                <ZIcon as={X} className="size-4" />
              </Btn>
            </Div>

            <Div className="rounded-xl border border-border bg-muted/30 p-4 space-y-2.5 text-xs sm:text-sm text-muted-foreground">
              <T className="font-medium text-foreground">Before you disconnect, please note:</T>
              <Div className="list-disc pl-5 space-y-1.5 leading-relaxed">
                <Div>
                  The {isWhatsApp ? 'WhatsApp number' : `${channelName} account`} will stop receiving messages through
                  Zivofly.
                </Div>
                <Div>Its saved access credentials will be removed.</Div>
                <Div>Existing conversations and messages will remain available in the inbox.</Div>
                <Div>It can be connected again later, or you can permanently delete its data after disconnecting.</Div>
              </Div>
            </Div>

            {disconnectError && (
              <Div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-xs text-destructive flex items-start gap-2">
                <ZIcon as={AlertCircle} className="size-4 shrink-0 mt-0.5" />
                <T className="leading-relaxed">{disconnectError}</T>
              </Div>
            )}

            <Div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2 border-t border-border">
              <Btn
                onPress={handleCloseDisconnectDialog}
                disabled={isDisconnecting}
                className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-accent transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </Btn>
              <Btn
                onPress={() => void handleConfirmDisconnect()}
                disabled={isDisconnecting}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground hover:opacity-95 transition-opacity cursor-pointer disabled:opacity-60"
              >
                {isDisconnecting ? (
                  <>
                    <ZIcon as={Loader2} className="size-4 animate-spin" />
                    <T>Disconnecting…</T>
                  </>
                ) : (
                  <>
                    <ZIcon as={Unplug} className="size-4" />
                    <T>Disconnect {channelName}</T>
                  </>
                )}
              </Btn>
            </Div>
          </Div>
        </Div>
      )}

      {/* Delete Data Confirmation Dialog */}
      {canManageConnection && !isConnected && isDeleteDialogOpen && (
        <Div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          onPress={handleCloseDeleteDialog}
        >
          <Div
            className="w-full max-w-md rounded-2xl border border-border bg-background p-6 shadow-2xl space-y-5"
            onPress={(e) => e.stopPropagation()}
          >
            <Div className="flex items-start justify-between gap-3">
              <Div className="flex items-start gap-3">
                <Div className="size-10 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive flex items-center justify-center shrink-0">
                  <ZIcon as={AlertTriangle} className="size-5" />
                </Div>
                <Div>
                  <T className="text-lg font-semibold text-foreground">Delete all {channelName} data?</T>
                  <Div className="mt-0.5 text-xs text-muted-foreground">
                    {connection.display_name}
                    {connection.handle && connection.handle !== connection.display_name
                      ? ` · ${connection.handle}`
                      : ''}
                  </Div>
                </Div>
              </Div>
              <Btn
                onPress={handleCloseDeleteDialog}
                disabled={isDeleting}
                className="rounded-lg p-1 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer disabled:opacity-50"
              >
                <ZIcon as={X} className="size-4" />
              </Btn>
            </Div>

            <Div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 space-y-2.5 text-xs sm:text-sm text-muted-foreground">
              <T className="font-medium text-destructive">This cannot be undone. Zivofly will permanently delete:</T>
              <Div className="list-disc pl-5 space-y-1.5 leading-relaxed">
                <Div>
                  All conversations and messages from this channel
                  {isInstagram || isMessenger ? ', including comments and comment replies' : ''}.
                </Div>
                <Div>AI learning records created from these conversations.</Div>
                <Div>Saved access credentials and this channel&apos;s settings.</Div>
              </Div>
              <T className="leading-relaxed">You can still connect this account again later as a new channel.</T>
            </Div>

            {deleteError && (
              <Div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-xs text-destructive flex items-start gap-2">
                <ZIcon as={AlertCircle} className="size-4 shrink-0 mt-0.5" />
                <T className="leading-relaxed">{deleteError}</T>
              </Div>
            )}

            <Div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2 border-t border-border">
              <Btn
                onPress={handleCloseDeleteDialog}
                disabled={isDeleting}
                className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-accent transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </Btn>
              <Btn
                onPress={() => void handleConfirmDelete()}
                disabled={isDeleting}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground hover:opacity-95 transition-opacity cursor-pointer disabled:opacity-60"
              >
                {isDeleting ? (
                  <>
                    <ZIcon as={Loader2} className="size-4 animate-spin" />
                    <T>Deleting…</T>
                  </>
                ) : (
                  <>
                    <ZIcon as={Trash2} className="size-4" />
                    <T>Delete permanently</T>
                  </>
                )}
              </Btn>
            </Div>
          </Div>
        </Div>
      )}
    </Div>
  );
};
