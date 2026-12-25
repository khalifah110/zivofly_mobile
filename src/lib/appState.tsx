/**
 * The website's App.tsx data logic (user, workspace, agents, channels, conversations),
 * moved into a React context so every screen gets the same props the website passes.
 */
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { router } from 'expo-router';
import { toast } from 'sonner-native';
import type { Agent, ChannelConnection, Conversation, OwnerWorkspace, User } from '@/shared/types';
import { apiFetch } from '@/shared/lib/api';
import { supabase } from '@/shared/lib/supabaseClient';
import {
  clearActiveWorkspaceCache,
  getOwnerWorkspace,
  saveWorkspaceNameHint,
  setActiveWorkspaceId,
} from '@/shared/lib/supabaseService';
import { filterVisibleInboxConversations } from '@/shared/lib/hiddenInboxConversations';
import { connectOnWebsiteOnly, openWebsite } from '@/lib/website';

type AppData = {
  isLoading: boolean;
  user: User | null;
  activeWorkspace: OwnerWorkspace | null;
  workspaceRecoveryError: string | null;
  agents: Agent[];
  connections: ChannelConnection[];
  conversations: Conversation[];
  loadData: (o?: { showLoading?: boolean }) => Promise<void>;
  setUser: (u: User | null) => void;
  onUserUpdated: (u: User) => void;
  signOut: () => Promise<void>;
  onAccountDeleted: () => void;
  onConnectionCreated: (c: ChannelConnection) => void;
  onConnectionUpdated: (c: ChannelConnection) => void;
  refreshConnections: () => Promise<void>;
  refreshConversations: (ws?: string | null) => Promise<void>;
  onAgentCreated: (a: Agent) => void;
  onAgentUpdated: (a: Agent) => void;
  onAgentDeleted: (id: string) => void;
  onUpdateConversation: (c: Conversation) => void;
  onHideConversation: (id: string) => void;
  /** Same as the website's navigate(path). */
  navigate: (path: string) => void;
};

const Ctx = createContext<AppData | null>(null);

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be inside AppProvider');
  return v;
}

/** Website paths map 1:1 to app screens. "/" goes to Channels. */
export function navigate(path: string) {
  const p = path.split('?')[0] || '/';
  // These pages stay on the website (Facebook and Google logins only work in a browser).
  if (p.startsWith('/connect/') || p === '/billing' || p === '/billing-tokens') {
    connectOnWebsiteOnly(p.startsWith('/connect/') ? 'Connecting channels' : 'Billing');
    return;
  }
  if (['/privacy', '/privacy-policy', '/terms', '/terms-of-service', '/reset-password'].includes(p)) {
    void openWebsite(path);
    return;
  }
  if (p === '/') return router.navigate('/dashboard');
  router.navigate(p as any);
}

const LIST_KEYS = ['zivofly_agents', 'zivofly_connections', 'zivofly_conversations'];

async function readJson(res: Response) {
  const ct = res.headers.get('content-type');
  return ct?.includes('application/json') ? res.json() : null;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [activeWorkspace, setActiveWorkspace] = useState<OwnerWorkspace | null>(null);
  const [workspaceRecoveryError, setWorkspaceRecoveryError] = useState<string | null>(null);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [connections, setConnections] = useState<ChannelConnection[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const lastWorkspaceIdRef = useRef<string | null>(null);
  const loadedUserIdRef = useRef<string | null>(null);
  const isLoadingDataRef = useRef(false);
  const isRefreshingRef = useRef(false);
  const pendingRefreshRef = useRef(false);

  const clearAll = () => {
    loadedUserIdRef.current = null;
    lastWorkspaceIdRef.current = null;
    setUser(null);
    setActiveWorkspace(null);
    setWorkspaceRecoveryError(null);
    setAgents([]);
    setConnections([]);
    setConversations([]);
    LIST_KEYS.forEach((k) => localStorage.removeItem(k));
  };

  const loadData = async (options?: { showLoading?: boolean }) => {
    if (options?.showLoading ?? true) setIsLoading(true);
    isLoadingDataRef.current = true;
    try {
      let fallbackUser: User | null = null;
      let resolvedWorkspace: OwnerWorkspace | null = null;
      const { data: sessionData } = await supabase!.auth.getSession();
      if (!sessionData?.session?.user) {
        clearAll();
        clearActiveWorkspaceCache();
        return;
      }
      const authUser = sessionData.session.user;
      loadedUserIdRef.current = authUser.id;
      fallbackUser = {
        id: authUser.id,
        email: authUser.email || '',
        name: authUser.user_metadata?.full_name || authUser.user_metadata?.name || authUser.email?.split('@')[0] || 'User',
        businessName: '',
        avatarUrl: authUser.user_metadata?.avatar_url || authUser.user_metadata?.picture,
      };
      try {
        resolvedWorkspace = await getOwnerWorkspace(authUser.id);
      } catch (wsErr: any) {
        setWorkspaceRecoveryError(wsErr?.message || 'Unable to load or provision your workspace right now.');
      }
      if (resolvedWorkspace) {
        if (lastWorkspaceIdRef.current && lastWorkspaceIdRef.current !== resolvedWorkspace.id) {
          LIST_KEYS.forEach((k) => localStorage.removeItem(k));
          localStorage.removeItem('zivofly_inbox_conv_status_overrides_v1');
        }
        lastWorkspaceIdRef.current = resolvedWorkspace.id;
        setActiveWorkspaceId(authUser.id, resolvedWorkspace.id, resolvedWorkspace.name);
        setActiveWorkspace(resolvedWorkspace);
        setWorkspaceRecoveryError(null);
      } else {
        lastWorkspaceIdRef.current = null;
        setActiveWorkspace(null);
        clearActiveWorkspaceCache(authUser.id);
        setWorkspaceRecoveryError(
          (prev) =>
            prev ||
            'Your account is signed in, but no owner workspace is currently linked to it. Retry workspace setup or contact support if the issue persists.'
        );
      }

      const [userRes, agentsRes, connRes, convsRes] = await Promise.all([
        apiFetch('/api/user/profile'),
        apiFetch('/api/agents'),
        apiFetch('/api/connections'),
        apiFetch('/api/conversations'),
      ]);
      const u = userRes.ok ? await readJson(userRes) : null;
      setUser(u?.user || fallbackUser);
      const a = agentsRes.ok ? await readJson(agentsRes) : null;
      setAgents(Array.isArray(a?.agents) ? a.agents : []);
      const c = connRes.ok ? await readJson(connRes) : null;
      setConnections(Array.isArray(c?.data) ? c.data : Array.isArray(c?.connections) ? c.connections : []);
      const cv = convsRes.ok ? await readJson(convsRes) : null;
      setConversations(
        filterVisibleInboxConversations(Array.isArray(cv?.conversations) ? cv.conversations : [], resolvedWorkspace?.id)
      );
    } catch (err) {
      console.error('Failed to load initial data', err);
      loadedUserIdRef.current = null;
      setUser(null);
      setActiveWorkspace(null);
    } finally {
      isLoadingDataRef.current = false;
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadData({ showLoading: true });
    const { data: sub } = supabase!.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        clearAll();
        clearActiveWorkspaceCache();
        setIsLoading(false);
        return;
      }
      if (event === 'SIGNED_IN' && session?.user) {
        if (loadedUserIdRef.current === session.user.id || isLoadingDataRef.current) {
          loadedUserIdRef.current = session.user.id;
          return;
        }
        loadedUserIdRef.current = session.user.id;
        LIST_KEYS.forEach((k) => localStorage.removeItem(k));
        void loadData({ showLoading: true });
      }
    });
    return () => sub?.subscription?.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshConnections = async () => {
    try {
      const res = await apiFetch('/api/connections');
      const c = res.ok ? await readJson(res) : null;
      if (c) setConnections(Array.isArray(c.data) ? c.data : Array.isArray(c.connections) ? c.connections : []);
    } catch (err) {
      console.warn('Failed to refresh channel connections', err);
    }
  };

  const refreshConversations = useCallback(
    async (target?: string | null) => {
      const ws = target !== undefined ? target : activeWorkspace?.id || lastWorkspaceIdRef.current;
      if (isRefreshingRef.current) {
        pendingRefreshRef.current = true;
        return;
      }
      isRefreshingRef.current = true;
      try {
        const res = await apiFetch('/api/conversations');
        const cv = res.ok ? await readJson(res) : null;
        if (cv) setConversations(filterVisibleInboxConversations(Array.isArray(cv.conversations) ? cv.conversations : [], ws));
      } catch (err) {
        console.warn('Failed to refresh conversations', err);
      } finally {
        isRefreshingRef.current = false;
        if (pendingRefreshRef.current) {
          pendingRefreshRef.current = false;
          void refreshConversations(ws);
        }
      }
    },
    [activeWorkspace?.id]
  );

  // Live updates for new conversations and messages (same as the website).
  useEffect(() => {
    if (!user?.id || !activeWorkspace?.id) return;
    const ws = activeWorkspace.id;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const schedule = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        void refreshConversations(ws);
      }, 250);
    };
    const channel = supabase!
      .channel(`zivofly-inbox-sync-${ws}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations', filter: `workspace_id=eq.${ws}` }, schedule)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages', filter: `workspace_id=eq.${ws}` }, schedule)
      .subscribe();
    // Refresh when the app comes back to the front.
    const appSub = AppState.addEventListener('change', (s) => s === 'active' && void refreshConversations(ws));
    return () => {
      if (timer) clearTimeout(timer);
      appSub.remove();
      void supabase!.removeChannel(channel);
    };
  }, [user?.id, activeWorkspace?.id, refreshConversations]);

  const signOut = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    try {
      await supabase!.auth.signOut();
    } catch {
      // ignore
    }
    localStorage.removeItem('zivofly_token');
    clearActiveWorkspaceCache(user?.id);
    clearAll();
    toast.success('Signed out');
    router.replace('/auth');
  };

  const onAccountDeleted = () => {
    localStorage.removeItem('zivofly_token');
    localStorage.removeItem('zivofly_user');
    clearActiveWorkspaceCache(user?.id);
    clearAll();
    router.replace('/auth');
  };

  const onUserUpdated = (updated: User) => {
    setUser(updated);
    const biz = typeof updated?.businessName === 'string' ? updated.businessName.trim() : '';
    if (activeWorkspace && biz && biz !== 'My Business' && biz !== 'My Workspace') {
      saveWorkspaceNameHint(activeWorkspace.id, biz);
      if (updated?.id) setActiveWorkspaceId(updated.id, activeWorkspace.id, biz);
      setActiveWorkspace((prev) => (prev ? { ...prev, name: biz } : prev));
    }
    if (updated?.id) {
      void getOwnerWorkspace(updated.id)
        .then((ws) => {
          if (ws) {
            setActiveWorkspace(ws);
            setWorkspaceRecoveryError(null);
          }
        })
        .catch(() => {});
    }
  };

  const value: AppData = {
    isLoading,
    user,
    activeWorkspace,
    workspaceRecoveryError,
    agents,
    connections,
    conversations,
    loadData,
    setUser,
    onUserUpdated,
    signOut,
    onAccountDeleted,
    onConnectionCreated: (n) => setConnections((p) => [n, ...p.filter((c) => c.id !== n.id)]),
    onConnectionUpdated: (u) => setConnections((p) => p.map((c) => (c.id === u.id ? u : c))),
    refreshConnections,
    refreshConversations,
    onAgentCreated: (n) => setAgents((p) => [n, ...p.filter((a) => a.id !== n.id)]),
    onAgentUpdated: (u) => setAgents((p) => p.map((a) => (a.id === u.id ? u : a))),
    onAgentDeleted: (id) => {
      setAgents((p) => p.filter((a) => a.id !== id));
      setConnections((p) => p.map((c) => (c.agent_id === id ? { ...c, agent_id: null, agents: undefined } : c)));
    },
    onUpdateConversation: (u) => setConversations((p) => p.map((c) => (c.id === u.id ? u : c))),
    onHideConversation: (id) => setConversations((p) => p.filter((c) => c.id !== id)),
    navigate,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
