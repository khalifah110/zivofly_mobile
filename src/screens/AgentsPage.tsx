// Ported from the website: src/pages/AgentsPage.tsx
import { Div, T, Btn, Input, Icon as ZIcon } from '@/components/web';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Bot,
  ArrowRight,
  Plus,
  MoreVertical,
  Trash2,
  Pause,
  Play,
  Loader2,
  Sparkles,
  Search,
  X,
  SlidersHorizontal,
} from 'lucide-react-native';
import { toast } from 'sonner-native';
import { Agent } from '@/shared/types';
import { apiFetch } from '@/shared/lib/api';
import { CreateAgentModal } from '@/components/CreateAgentModal';
import { DeleteAgentModal } from '@/components/DeleteAgentModal';
interface AgentsPageProps {
  agents: Agent[];
  onNavigate: (path: string) => void;
  onAgentCreated: (agent: Agent) => void;
  onAgentUpdated?: (agent: Agent) => void;
  onAgentDeleted: (agentId: string) => void;
}
export const AgentsPage: React.FC<AgentsPageProps> = ({
  agents,
  onNavigate,
  onAgentCreated,
  onAgentUpdated,
  onAgentDeleted,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Three-dot popover menu and deletion/pause states
  const [openMenuAgentId, setOpenMenuAgentId] = useState<string | null>(null);
  const [agentToDelete, setAgentToDelete] = useState<Agent | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [togglingPauseAgentId, setTogglingPauseAgentId] = useState<string | null>(null);
  const [newlyCreatedAgentId, setNewlyCreatedAgentId] = useState<string | null>(null);

  // Keyboard shortcut for search focus
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        (e.key === '/' || (e.metaKey && e.key === 'k') || (e.ctrlKey && e.key === 'k')) &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Close three-dot menu when clicking outside
  useEffect(() => {
    const handleOutsideClick = () => {
      if (openMenuAgentId) {
        setOpenMenuAgentId(null);
      }
    };
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, [openMenuAgentId]);

  // Filter agents by search query
  const filteredAgents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return agents;
    return agents.filter((agent) => {
      const matchName = (agent.name || '').toLowerCase().includes(query);
      const matchRole = (agent.roleAndDuties || '').toLowerCase().includes(query);
      const matchDesc = (agent.description || '').toLowerCase().includes(query);
      return matchName || matchRole || matchDesc;
    });
  }, [agents, searchQuery]);
  const handleTogglePauseAgent = async (agent: Agent) => {
    if (togglingPauseAgentId === agent.id) return;
    const nextStatus = agent.status === 'active' ? 'paused' : 'active';
    setTogglingPauseAgentId(agent.id);
    setOpenMenuAgentId(null);
    try {
      const updatedPayload: Agent = {
        ...agent,
        status: nextStatus,
      };
      const res = await apiFetch(`/api/agents/${agent.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedPayload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        if (onAgentUpdated && data.agent) {
          onAgentUpdated(data.agent);
        }
        toast.success(nextStatus === 'paused' ? `Agent "${agent.name}" paused` : `Agent "${agent.name}" resumed`);
      } else {
        toast.error(data?.error || (nextStatus === 'paused' ? 'Failed to pause agent' : 'Failed to resume agent'));
      }
    } catch {
      toast.error(nextStatus === 'paused' ? 'Could not pause agent' : 'Could not resume agent');
    } finally {
      setTogglingPauseAgentId(null);
    }
  };
  const handleConfirmDelete = async () => {
    if (!agentToDelete) return;
    setIsDeleting(true);
    try {
      const res = await apiFetch(`/api/agents/${agentToDelete.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        onAgentDeleted(agentToDelete.id);
        toast.success(`Agent "${agentToDelete.name}" deleted successfully`);
        setAgentToDelete(null);
      } else {
        toast.error('Failed to delete agent');
      }
    } catch {
      toast.error('Could not delete agent');
    } finally {
      setIsDeleting(false);
    }
  };
  return (
    <Div className="space-y-6">
      {/* Top Header */}
      <Div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
        <Div>
          <Div className="flex items-center gap-3">
            <T className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Your agents</T>
            <T className="text-xs font-medium text-muted-foreground">({agents.length} total)</T>
          </Div>
          <Div className="mt-1 text-sm text-muted-foreground">
            Manage and monitor your autonomous AI customer assistance agents.
          </Div>
        </Div>

        {/* Distinct Green Create Agent Button */}
        <Btn
          onPress={() => onNavigate('/agents/new')}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4.5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 active:bg-emerald-800 transition-all shadow-sm hover:shadow shrink-0 cursor-pointer"
        >
          <ZIcon as={Plus} className="size-4.5 stroke-[2.5]" />
          <T>Create agent</T>
        </Btn>
      </Div>

      {/* Search Bar (When agents exist) */}
      {agents.length > 0 && (
        <Div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Div className="relative w-full sm:max-w-md">
            <ZIcon
              as={Search}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none"
            />
            <Input
              ref={searchInputRef}
              value={searchQuery}
              onChangeText={(v: string) =>
                ((e) => setSearchQuery(e.target.value))({
                  target: {
                    value: v,
                  },
                } as any)
              }
              placeholder="Search agents by name, role, duty…"
              className="w-full rounded-xl border border-border bg-card/60 pl-10 pr-16 py-2.5 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:bg-background focus:outline-none shadow-2xs transition-colors"
            />
            <Div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
              {searchQuery ? (
                <Btn
                  onPress={() => setSearchQuery('')}
                  className="p-1 text-muted-foreground hover:text-foreground rounded-md hover:bg-accent transition-colors cursor-pointer"
                >
                  <ZIcon as={X} className="size-3.5" />
                </Btn>
              ) : (
                <Div className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground bg-muted/80 rounded border border-border">
                  /
                </Div>
              )}
            </Div>
          </Div>

          {searchQuery && (
            <Div className="text-xs text-muted-foreground flex items-center gap-1.5">
              <T>Showing</T>
              <T className="font-semibold text-foreground">{filteredAgents.length}</T>
              <T>of {agents.length} agents</T>
            </Div>
          )}
        </Div>
      )}

      {/* List / Grid of Agents */}
      <Div className="space-y-4">
        {agents.length === 0 /* Empty State: No agents configured */ ? (
          <Div className="surface-card rounded-2xl border border-dashed border-border p-12 text-center space-y-4">
            <Div className="size-14 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto ring-1 ring-emerald-500/20">
              <ZIcon as={Bot} className="size-7" />
            </Div>
            <Div className="space-y-1">
              <T className="text-base font-bold text-foreground">No agents created yet</T>
              <Div className="text-xs text-muted-foreground max-w-sm mx-auto">
                Click the create agent button above to configure your first autonomous AI concierge.
              </Div>
            </Div>
            <Btn
              onPress={() => onNavigate('/agents/new')}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors shadow-xs cursor-pointer"
            >
              <ZIcon as={Plus} className="size-4" />
              <T>Create your first agent</T>
            </Btn>
          </Div>
        ) : filteredAgents.length === 0 /* Empty State: Search query has no matches */ ? (
          <Div className="surface-card rounded-2xl border border-dashed border-border p-10 text-center space-y-3">
            <Div className="size-12 rounded-xl bg-muted text-muted-foreground flex items-center justify-center mx-auto">
              <ZIcon as={Search} className="size-6" />
            </Div>
            <Div className="space-y-1">
              <T className="text-sm font-bold text-foreground">No agents found</T>
              <Div className="text-xs text-muted-foreground max-w-xs mx-auto">
                No agents match <T className="font-semibold text-foreground">"{searchQuery}"</T>.
              </Div>
            </Div>
            <Btn
              onPress={() => setSearchQuery('')}
              className="inline-flex items-center justify-center rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-accent transition-colors shadow-2xs cursor-pointer"
            >
              Clear search filter
            </Btn>
          </Div> /* Grid of Matching Agents */
        ) : (
          <Div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredAgents.map((agent) => {
              const isNewlyCreated = newlyCreatedAgentId === agent.id;
              const isMenuOpen = openMenuAgentId === agent.id;
              return (
                <Div
                  key={agent.id}
                  onPress={() => onNavigate(`/agents/${agent.id}`)}
                  className={`surface-card relative flex flex-col justify-between p-5 sm:p-6 rounded-2xl border border-border bg-card cursor-pointer hover:border-emerald-500/50 hover:shadow-md transition-all group ${isNewlyCreated ? 'ring-2 ring-emerald-500 ring-offset-2 bg-emerald-500/5' : ''}`}
                >
                  <Div>
                    {/* Top Row: Icon + Status + Options */}
                    <Div className="flex items-center justify-between gap-2">
                      <Div className="size-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 ring-1 ring-primary/20">
                        <ZIcon as={Bot} className="size-5.5" />
                      </Div>

                      <Div className="flex items-center gap-2">
                        {/* Status text with subtle pulsing dot */}
                        <Div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                          <Div
                            className={`size-2 rounded-full ${agent.status === 'active' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)] animate-pulse' : 'bg-amber-500'}`}
                          />
                          <T className="text-[11px]">{agent.status === 'active' ? 'Active' : 'Paused'}</T>
                        </Div>

                        {/* Three-dot options menu */}
                        <Div className="relative">
                          <Btn
                            onPress={(e) => {
                              e.stopPropagation();
                              setOpenMenuAgentId(isMenuOpen ? null : agent.id);
                            }}
                            className={`p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer ${isMenuOpen ? 'bg-accent text-foreground' : ''}`}
                          >
                            <ZIcon as={MoreVertical} className="size-4" />
                          </Btn>

                          {/* Pop-up options menu */}
                          {isMenuOpen && (
                            <Div
                              onPress={(e) => e.stopPropagation()}
                              className="absolute right-0 top-full mt-1.5 w-44 rounded-xl border border-border bg-popover shadow-xl py-1.5 z-30 animate-in fade-in zoom-in-95 duration-100"
                            >
                              <Btn
                                disabled={togglingPauseAgentId === agent.id}
                                onPress={(e) => {
                                  e.stopPropagation();
                                  void handleTogglePauseAgent(agent);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-foreground hover:bg-accent transition-colors text-left cursor-pointer disabled:opacity-50"
                              >
                                {togglingPauseAgentId === agent.id ? (
                                  <ZIcon
                                    as={Loader2}
                                    className="size-3.5 animate-spin text-muted-foreground shrink-0"
                                  />
                                ) : agent.status === 'active' ? (
                                  <ZIcon as={Pause} className="size-3.5 text-amber-500 shrink-0" />
                                ) : (
                                  <ZIcon as={Play} className="size-3.5 text-emerald-500 shrink-0" />
                                )}
                                <T>{agent.status === 'active' ? 'Pause agent' : 'Resume agent'}</T>
                              </Btn>

                              <Btn
                                onPress={(e) => {
                                  e.stopPropagation();
                                  setOpenMenuAgentId(null);
                                  setAgentToDelete(agent);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-destructive hover:bg-destructive/10 transition-colors text-left cursor-pointer"
                              >
                                <ZIcon as={Trash2} className="size-3.5 text-destructive shrink-0" />
                                <T>Delete agent</T>
                              </Btn>
                            </Div>
                          )}
                        </Div>
                      </Div>
                    </Div>

                    {isNewlyCreated && (
                      <Div className="mt-2.5">
                        <Div className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          <ZIcon as={Sparkles} className="size-3" /> Newly created
                        </Div>
                      </Div>
                    )}

                    <Div className="mt-4 text-base sm:text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                      {agent.name}
                    </Div>
                    <Div className="mt-1.5 text-xs text-muted-foreground line-clamp-3 leading-relaxed">
                      {agent.roleAndDuties || agent.description}
                    </Div>
                  </Div>

                  {/* Card Bottom Meta */}
                  <Div className="mt-6 flex items-center justify-between pt-3 border-t border-border/60 text-xs">
                    <T className="text-muted-foreground font-medium text-[11px]">
                      {agent.platforms?.length
                        ? `${agent.platforms.length} connected channel${agent.platforms.length > 1 ? 's' : ''}`
                        : 'Custom Agent'}
                    </T>
                    <Div className="flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400 group-hover:translate-x-0.5 transition-transform">
                      <T>Edit</T>
                      <ZIcon as={ArrowRight} className="size-3.5" />
                    </Div>
                  </Div>
                </Div>
              );
            })}
          </Div>
        )}
      </Div>

      {/* Delete Confirmation Prompt Modal */}
      {agentToDelete && (
        <DeleteAgentModal
          isOpen={Boolean(agentToDelete)}
          agentName={agentToDelete?.name || ''}
          isDeleting={isDeleting}
          onConfirm={handleConfirmDelete}
          onClose={() => {
            if (!isDeleting) setAgentToDelete(null);
          }}
        />
      )}

      {/* Creation Modal */}
      <CreateAgentModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onAgentCreated={(created) => {
          onAgentCreated(created);
          setNewlyCreatedAgentId(created.id);
          toast.success(`Agent "${created.name}" created!`);
          setTimeout(() => {
            setNewlyCreatedAgentId((prev) => (prev === created.id ? null : prev));
          }, 4000);
        }}
      />
    </Div>
  );
};
