// Ported from the website: src/components/GoogleDocsKnowledgeSection.tsx
import { Div, T, Btn, Icon as ZIcon } from '@/components/web';
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { AlertCircle, CheckCircle2, Clock, KeyRound, Loader2, RefreshCw, Unplug, X } from 'lucide-react-native';
import { toast } from 'sonner-native';
import {
  GoogleAuthorizedResource,
  GoogleWorkspaceConfig,
  GoogleWorkspaceIntegrationStatus,
  GoogleWorkspaceServiceIdentifier,
  KnowledgeDocument,
  KnowledgeDocumentStatus,
} from '@/shared/types';
import { GoogleDocsLogo } from '@/components/BrandLogos';
import { supabase } from '@/shared/lib/supabaseClient';
import {
  classifyKnowledgeProcessingError,
  createEmptyGoogleConnectionsMap,
  disconnectGoogleWorkspaceIntegration,
  getGoogleWorkspaceIntegrationConnections,
  getWorkspaceGoogleDocKnowledgeRecords,
  GoogleIntegrationConnectionRecord,
  isValidUuid,
  processGoogleWorkspaceOAuthCallbackFromUrl,
  startGoogleWorkspaceOAuth,
  syncGoogleDocToKnowledgeBase,
  syncGoogleWorkspaceConfigWithRecords,
} from '@/shared/lib/supabaseService';
import { useGoogleSelectedResources } from '@/shared/hooks/useGoogleSelectedResources';
import { AuthorizedResourcesSection, RemoveGoogleResourceModal } from '@/components/AuthorizedResourcesSection';
interface GoogleDocsKnowledgeSectionProps {
  value?: GoogleWorkspaceConfig;
  onChange?: (config: GoogleWorkspaceConfig) => void;
  workspaceId?: string | null;
  agentId?: string | null;
  agentName?: string | null;
  docsRefreshKey?: number;
  onKnowledgeDocSynced?: (doc: KnowledgeDocument, targetAgentId: string) => void;
  onKnowledgeDocRemoved?: (docId: string) => void;
}
interface RuntimeSyncEntry {
  resourceId: string;
  agentId: string;
  status: KnowledgeDocumentStatus | null;
  chunkCount: number | null;
  sourceModifiedTime: string | null;
  error: string | null;
  stage: string | null;
  documentId: string | null;
  reconnectRequired: boolean;
}
function matchesGoogleResource(doc: KnowledgeDocument, resource: GoogleAuthorizedResource): boolean {
  const meta = doc.metadata || {};
  const candidateResourceIds = [
    meta.resource_id,
    meta.google_resource_id,
    meta.selected_resource_id,
    meta.google_selected_resource_id,
  ].filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
  if (candidateResourceIds.includes(resource.id)) {
    return true;
  }
  const candidateFileIds = [
    meta.google_file_id,
    meta.file_id,
    meta.document_id,
    meta.source_document_id,
    meta.external_id,
  ].filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
  if (resource.google_file_id && candidateFileIds.includes(resource.google_file_id)) {
    return true;
  }
  if (doc.sourceUrl && resource.google_file_id && doc.sourceUrl.includes(resource.google_file_id)) {
    return true;
  }
  if (doc.sourceUrl && resource.web_view_link && doc.sourceUrl === resource.web_view_link) {
    return true;
  }
  return false;
}
export const GoogleDocsKnowledgeSection: React.FC<GoogleDocsKnowledgeSectionProps> = ({
  value,
  onChange,
  workspaceId,
  agentId,
  agentName,
  docsRefreshKey = 0,
  onKnowledgeDocSynced,
  onKnowledgeDocRemoved,
}) => {
  const [resolvedWorkspaceId, setResolvedWorkspaceId] = useState<string | null>(workspaceId || null);
  const [docsRecord, setDocsRecord] = useState<GoogleIntegrationConnectionRecord | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState<boolean>(false);
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [showDisconnectModal, setShowDisconnectModal] = useState<boolean>(false);
  const [isDisconnecting, setIsDisconnecting] = useState<boolean>(false);
  const [resourceToRemove, setResourceToRemove] = useState<GoogleAuthorizedResource | null>(null);
  const [isRemovingAgentDoc, setIsRemovingAgentDoc] = useState<boolean>(false);
  const [oauthDiagnosticError, setOauthDiagnosticError] = useState<{
    title: string;
    message: string;
  } | null>(null);

  // Real backend knowledge_documents state for Google Docs in this workspace.
  // Each agent only displays its own Google Docs, while allowing the same Google Doc
  // to be independently selected and indexed by another agent in its own Knowledge tab.
  const [workspaceGoogleDocs, setWorkspaceGoogleDocs] = useState<KnowledgeDocument[]>([]);
  const [isLoadingSyncedDocs, setIsLoadingSyncedDocs] = useState<boolean>(false);
  const [syncingResourceIds, setSyncingResourceIds] = useState<Record<string, boolean>>({});
  const [runtimeSyncByResource, setRuntimeSyncByResource] = useState<Record<string, RuntimeSyncEntry>>({});
  const [sessionPickedResourceIds, setSessionPickedResourceIds] = useState<string[]>([]);
  const [reconnectRequiredBanner, setReconnectRequiredBanner] = useState<string | null>(null);
  const valueRef = useRef<GoogleWorkspaceConfig | undefined>(value);
  valueRef.current = value;
  const onChangeRef = useRef<typeof onChange>(onChange);
  onChangeRef.current = onChange;
  const onKnowledgeDocSyncedRef = useRef<typeof onKnowledgeDocSynced>(onKnowledgeDocSynced);
  onKnowledgeDocSyncedRef.current = onKnowledgeDocSynced;
  const onKnowledgeDocRemovedRef = useRef<typeof onKnowledgeDocRemoved>(onKnowledgeDocRemoved);
  onKnowledgeDocRemovedRef.current = onKnowledgeDocRemoved;
  const hasSavedCurrentAgent = Boolean(agentId && isValidUuid(agentId));
  useEffect(() => {
    setResolvedWorkspaceId(workspaceId || null);
  }, [workspaceId]);

  // Reset per-agent runtime state when switching to a different agent
  useEffect(() => {
    setRuntimeSyncByResource({});
    setSyncingResourceIds({});
    setSessionPickedResourceIds([]);
    setReconnectRequiredBanner(null);
  }, [agentId]);
  const applyConnectionsToParent = useCallback(
    (nextMap: Record<GoogleWorkspaceServiceIdentifier, GoogleIntegrationConnectionRecord | null>) => {
      setDocsRecord(nextMap.google_docs || null);
      if (onChangeRef.current) {
        const synced = syncGoogleWorkspaceConfigWithRecords(valueRef.current, nextMap);
        onChangeRef.current(synced);
      }
    },
    [],
  );
  const status: GoogleWorkspaceIntegrationStatus =
    !docsRecord || docsRecord.status === 'disconnected' ? 'disconnected' : docsRecord.status;
  const connectionId = status !== 'disconnected' ? docsRecord?.id || null : null;
  const effectiveWorkspaceId = docsRecord?.workspace_id || resolvedWorkspaceId || workspaceId || null;
  const accountEmail = status !== 'disconnected' ? docsRecord?.account_email || undefined : undefined;
  const lastError = status !== 'disconnected' ? docsRecord?.last_error || null : null;
  const agentGoogleDocs = useMemo(
    () => (agentId && isValidUuid(agentId) ? workspaceGoogleDocs.filter((doc) => doc.agentId === agentId) : []),
    [workspaceGoogleDocs, agentId],
  );
  const otherAgentGoogleDocs = useMemo(
    () => workspaceGoogleDocs.filter((doc) => Boolean(doc.agentId) && doc.agentId !== agentId),
    [workspaceGoogleDocs, agentId],
  );
  const refreshSyncedGoogleDocs = useCallback(
    async (wsId?: string | null): Promise<KnowledgeDocument[]> => {
      const targetWsId = wsId || effectiveWorkspaceId;
      if (!targetWsId || !isValidUuid(targetWsId)) {
        setWorkspaceGoogleDocs([]);
        return [];
      }
      setIsLoadingSyncedDocs(true);
      try {
        const rows = await getWorkspaceGoogleDocKnowledgeRecords(targetWsId);
        setWorkspaceGoogleDocs(rows);
        return rows;
      } catch {
        return [];
      } finally {
        setIsLoadingSyncedDocs(false);
      }
    },
    [effectiveWorkspaceId],
  );
  useEffect(() => {
    void refreshSyncedGoogleDocs(effectiveWorkspaceId);
  }, [effectiveWorkspaceId, agentId, docsRefreshKey, refreshSyncedGoogleDocs]);
  const handleDocsResourcesUpdated = useCallback((activeResourceIds: string[]) => {
    if (!onChangeRef.current) return;
    const activeSet = new Set(activeResourceIds);
    const currentDocs = valueRef.current?.docs;
    if (!currentDocs || !Array.isArray(currentDocs.selectedResourceIds)) {
      return;
    }
    const pruned = currentDocs.selectedResourceIds.filter((id) => activeSet.has(id));
    if (pruned.length !== currentDocs.selectedResourceIds.length) {
      onChangeRef.current({
        ...(valueRef.current || {}),
        docs: {
          ...currentDocs,
          selectedResourceIds: pruned,
        },
      });
    }
  }, []);
  const docsResources = useGoogleSelectedResources({
    service: 'google_docs',
    workspaceId: effectiveWorkspaceId,
    connectionId,
    status,
    accountEmail: accountEmail || null,
    connectionScopes: docsRecord?.scopes,
    agentId,
    onResourcesUpdated: handleDocsResourcesUpdated,
  });
  useEffect(() => {
    if (!showDisconnectModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDisconnecting) {
        setShowDisconnectModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showDisconnectModal, isDisconnecting]);
  useEffect(() => {
    let cancelled = false;
    const initializeDocsIntegration = async () => {
      setIsLoadingStatus(true);
      try {
        const callbackRes = await processGoogleWorkspaceOAuthCallbackFromUrl({
          workspaceId,
          agentId,
        });
        if (cancelled) return;
        if (callbackRes.handled) {
          if (callbackRes.workspaceId) {
            setResolvedWorkspaceId(callbackRes.workspaceId);
          }
          if (callbackRes.connectionsByService) {
            applyConnectionsToParent(callbackRes.connectionsByService);
          }
          if (callbackRes.outcome === 'success') {
            setOauthDiagnosticError(null);
            setReconnectRequiredBanner(null);
            toast.success(
              callbackRes.message || `Connected ${callbackRes.serviceLabel || 'Google Docs'} successfully!`,
            );
          } else if (callbackRes.outcome === 'error') {
            const errMessage = callbackRes.message || 'Google Docs authorization could not be completed.';
            setOauthDiagnosticError({
              title: `${callbackRes.serviceLabel || 'Google Docs'} Connection Error`,
              message: errMessage,
            });
            toast.error(errMessage, {
              duration: 8000,
            });
          }
          if (callbackRes.connectionsByService) {
            return;
          }
        }
        const { workspaceId: verifiedWsId, connectionsByService: freshMap } =
          await getGoogleWorkspaceIntegrationConnections({
            workspaceId,
            agentId,
          });
        if (!cancelled) {
          setResolvedWorkspaceId(verifiedWsId);
          applyConnectionsToParent(freshMap);
        }
      } catch {
        if (!cancelled) {
          setDocsRecord(createEmptyGoogleConnectionsMap().google_docs);
        }
      } finally {
        if (!cancelled) {
          setIsLoadingStatus(false);
        }
      }
    };
    void initializeDocsIntegration();
    return () => {
      cancelled = true;
    };
  }, [workspaceId, agentId, applyConnectionsToParent]);
  const recordResourceForCurrentAgent = useCallback(
    (resourceId: string) => {
      if (!onChangeRef.current) return;
      const currentSelected = Array.isArray(valueRef.current?.docs?.selectedResourceIds)
        ? valueRef.current!.docs!.selectedResourceIds!
        : [];
      if (currentSelected.includes(resourceId)) return;
      onChangeRef.current({
        ...(valueRef.current || {}),
        docs: {
          ...(valueRef.current?.docs || {
            enabled: status === 'connected',
            status,
          }),
          selectedResourceIds: [...currentSelected, resourceId],
        },
      });
    },
    [status],
  );
  const handleConnectDocs = async () => {
    if (isConnecting || isDisconnecting) return;
    setIsConnecting(true);
    setOauthDiagnosticError(null);
    try {
      const { authorizationUrl } = await startGoogleWorkspaceOAuth({
        service: 'google_docs',
        workspaceId: resolvedWorkspaceId || workspaceId,
        agentId,
        returnTab: 'knowledge',
      });
      window.location.href = authorizationUrl;
    } catch (err: any) {
      setIsConnecting(false);
      const errMsg = err?.message || 'Could not start Google OAuth for Google Docs. Please try again.';
      setOauthDiagnosticError({
        title: 'Google Docs Connection Error',
        message: errMsg,
      });
      toast.error(errMsg, {
        duration: 8000,
      });
    }
  };
  const handleRequestDisconnect = () => {
    if (isDisconnecting || isConnecting) return;
    if (!connectionId) {
      const errMsg = 'Cannot disconnect Google Docs: No active integration connection ID was found in Supabase.';
      setOauthDiagnosticError({
        title: 'Google Docs Disconnection Error',
        message: errMsg,
      });
      toast.error(errMsg);
      return;
    }
    setOauthDiagnosticError(null);
    setShowDisconnectModal(true);
  };
  const handleConfirmDisconnect = async () => {
    if (!connectionId || isDisconnecting) return;
    setIsDisconnecting(true);
    setOauthDiagnosticError(null);
    try {
      const result = await disconnectGoogleWorkspaceIntegration({
        service: 'google_docs',
        connectionId,
        workspaceId: effectiveWorkspaceId || resolvedWorkspaceId || workspaceId,
        agentId,
      });
      setResolvedWorkspaceId(result.workspaceId);
      applyConnectionsToParent(result.connectionsByService);
      setReconnectRequiredBanner(null);
      setShowDisconnectModal(false);
      toast.success(result.message || 'Disconnected Google Docs successfully.');
    } catch (err: any) {
      try {
        const refreshed = await getGoogleWorkspaceIntegrationConnections({
          workspaceId: effectiveWorkspaceId || resolvedWorkspaceId || workspaceId,
          agentId,
        });
        setResolvedWorkspaceId(refreshed.workspaceId);
        applyConnectionsToParent(refreshed.connectionsByService);
      } catch {
        // Keep current database-backed state intact
      }
      const errMsg = err?.message || 'Could not disconnect Google Docs. Please try again.';
      setOauthDiagnosticError({
        title: 'Google Docs Disconnection Error',
        message: errMsg,
      });
      setShowDisconnectModal(false);
      toast.error(errMsg, {
        duration: 8000,
      });
    } finally {
      setIsDisconnecting(false);
    }
  };
  const removeResourceFromCurrentAgentConfig = useCallback((resourceId: string) => {
    setSessionPickedResourceIds((prev) => prev.filter((id) => id !== resourceId));
    setRuntimeSyncByResource((prev) => {
      if (!prev[resourceId]) return prev;
      const next = {
        ...prev,
      };
      delete next[resourceId];
      return next;
    });
    if (!onChangeRef.current) return;
    const currentDocs = valueRef.current?.docs;
    if (!currentDocs || !Array.isArray(currentDocs.selectedResourceIds)) {
      return;
    }
    const nextIds = currentDocs.selectedResourceIds.filter((id) => id !== resourceId);
    if (nextIds.length !== currentDocs.selectedResourceIds.length) {
      onChangeRef.current({
        ...(valueRef.current || {}),
        docs: {
          ...currentDocs,
          selectedResourceIds: nextIds,
        },
      });
    }
  }, []);
  const handleConfirmRemoveResource = useCallback(async () => {
    if (!resourceToRemove || docsResources.removingResourceId || isRemovingAgentDoc) {
      return;
    }
    setIsRemovingAgentDoc(true);
    try {
      const matchingCurrentAgentDocs = agentGoogleDocs.filter((doc) => matchesGoogleResource(doc, resourceToRemove));
      const usedByOtherAgent = otherAgentGoogleDocs.some((doc) => matchesGoogleResource(doc, resourceToRemove));

      // Delete this agent's own knowledge_documents row(s) and chunks
      if (supabase && effectiveWorkspaceId && agentId && isValidUuid(agentId)) {
        for (const agentDoc of matchingCurrentAgentDocs) {
          await supabase
            .from('knowledge_chunks')
            .delete()
            .eq('document_id', agentDoc.id)
            .eq('workspace_id', effectiveWorkspaceId);
          const { error: delErr } = await supabase
            .from('knowledge_documents')
            .delete()
            .eq('id', agentDoc.id)
            .eq('workspace_id', effectiveWorkspaceId)
            .eq('agent_id', agentId);
          if (delErr) {
            throw new Error(delErr.message);
          }
          onKnowledgeDocRemovedRef.current?.(agentDoc.id);
        }
      }
      removeResourceFromCurrentAgentConfig(resourceToRemove.id);

      // Only revoke the workspace-level Google Picker resource if no other agent also uses it
      if (!usedByOtherAgent) {
        const removed = await docsResources.removeResource(resourceToRemove);
        if (!removed) {
          return;
        }
      } else {
        toast.success(`Removed "${resourceToRemove.name}" from this agent’s Knowledge Base.`);
      }
      setResourceToRemove(null);
      await refreshSyncedGoogleDocs();
    } catch (err: any) {
      toast.error(err?.message || `Could not remove "${resourceToRemove.name}" from this agent.`);
    } finally {
      setIsRemovingAgentDoc(false);
    }
  }, [
    resourceToRemove,
    docsResources,
    isRemovingAgentDoc,
    agentGoogleDocs,
    otherAgentGoogleDocs,
    effectiveWorkspaceId,
    agentId,
    removeResourceFromCurrentAgentConfig,
    refreshSyncedGoogleDocs,
  ]);

  /**
   * Automatically syncs a selected Google Doc to the currently open agent's Knowledge Base.
   * Never prompts the owner to pick another agent.
   */
  const handleSyncResourceForCurrentAgent = useCallback(
    async (resource: GoogleAuthorizedResource) => {
      if (!connectionId || !effectiveWorkspaceId) {
        toast.error('Connect Google Docs and ensure an active workspace is loaded before syncing.');
        return;
      }
      if (!agentId || !isValidUuid(agentId)) {
        toast.error('Please save and create this agent first before indexing Google Docs into its Knowledge Base.');
        return;
      }
      if (syncingResourceIds[resource.id]) return;
      setSyncingResourceIds((prev) => ({
        ...prev,
        [resource.id]: true,
      }));
      setRuntimeSyncByResource((prev) => ({
        ...prev,
        [resource.id]: {
          resourceId: resource.id,
          agentId,
          status: 'processing',
          chunkCount: prev[resource.id]?.chunkCount ?? null,
          sourceModifiedTime: prev[resource.id]?.sourceModifiedTime ?? null,
          error: null,
          stage: null,
          documentId: prev[resource.id]?.documentId ?? null,
          reconnectRequired: false,
        },
      }));
      try {
        const outcome = await syncGoogleDocToKnowledgeBase({
          workspaceId: effectiveWorkspaceId,
          connectionId,
          resourceId: resource.id,
          agentId,
        });
        const classifiedError = outcome.error
          ? classifyKnowledgeProcessingError({
              message: outcome.error,
              stage: outcome.stage,
              reconnectRequired: outcome.reconnectRequired,
            })
          : null;
        setRuntimeSyncByResource((prev) => ({
          ...prev,
          [resource.id]: {
            resourceId: resource.id,
            agentId,
            status: outcome.status,
            chunkCount: outcome.document?.chunkCount ?? outcome.chunksCreated ?? null,
            sourceModifiedTime: outcome.sourceModifiedTime ?? outcome.document?.sourceModifiedTime ?? null,
            error: outcome.error,
            stage: outcome.stage ?? classifiedError?.stage ?? null,
            documentId: outcome.documentId,
            reconnectRequired:
              classifiedError?.category === 'google_auth' ||
              Boolean(outcome.reconnectRequired && classifiedError?.category !== 'openai_embedding_auth'),
          },
        }));
        if (classifiedError?.category === 'google_auth') {
          setReconnectRequiredBanner(classifiedError.detail);
        }
        const refreshedRows = await refreshSyncedGoogleDocs(outcome.workspaceId || effectiveWorkspaceId);
        const persistedDoc =
          (outcome.documentId ? refreshedRows.find((r) => r.id === outcome.documentId) : null) || outcome.document;
        if (persistedDoc && onKnowledgeDocSyncedRef.current) {
          onKnowledgeDocSyncedRef.current(persistedDoc, agentId);
        }

        // Strict rule: ONLY display success when success === true AND document.status === 'ready'
        if (outcome.success && outcome.isReady && outcome.status === 'ready') {
          setReconnectRequiredBanner(null);
          toast.success(`"${resource.name}" connected.`);

          // Read-only refresh of connection metadata so backend-recorded last_synced_at stays current
          void getGoogleWorkspaceIntegrationConnections({
            workspaceId: outcome.workspaceId || effectiveWorkspaceId,
            agentId,
          })
            .then(({ connectionsByService: freshMap }) => {
              applyConnectionsToParent(freshMap);
            })
            .catch(() => {
              // Non-blocking: document sync already succeeded
            });
        } else if (classifiedError) {
          const stageSuffix = classifiedError.stage ? ` [stage: ${classifiedError.stage}]` : '';
          toast.error(`${classifiedError.title}: ${classifiedError.detail}${stageSuffix}`, {
            duration: 9000,
          });
        } else {
          toast.info(`"${resource.name}" status: ${outcome.status || 'queued'}.`);
        }
      } catch (err: any) {
        const errMsg = err?.message || `Failed to sync "${resource.name}" to this agent's Knowledge Base.`;
        const classified = classifyKnowledgeProcessingError({
          message: errMsg,
        });
        setRuntimeSyncByResource((prev) => ({
          ...prev,
          [resource.id]: {
            resourceId: resource.id,
            agentId,
            status: 'failed',
            chunkCount: prev[resource.id]?.chunkCount ?? null,
            sourceModifiedTime: prev[resource.id]?.sourceModifiedTime ?? null,
            error: errMsg,
            stage: classified.stage,
            documentId: prev[resource.id]?.documentId ?? null,
            reconnectRequired: classified.category === 'google_auth',
          },
        }));
        toast.error(`${classified.title}: ${errMsg}`, {
          duration: 9000,
        });
      } finally {
        setSyncingResourceIds((prev) => {
          const next = {
            ...prev,
          };
          delete next[resource.id];
          return next;
        });
      }
    },
    [
      connectionId,
      effectiveWorkspaceId,
      agentId,
      syncingResourceIds,
      refreshSyncedGoogleDocs,
      applyConnectionsToParent,
    ],
  );
  const handleSelectDocs = useCallback(async () => {
    const pickedResources = await docsResources.selectResources();
    if (pickedResources.length === 0) return;
    if (!agentId || !isValidUuid(agentId)) {
      toast.info('Google Doc selected. Save this agent first to sync and index it into this agent’s Knowledge Base.');
      return;
    }
    for (const resource of pickedResources) {
      setSessionPickedResourceIds((prev) => (prev.includes(resource.id) ? prev : [...prev, resource.id]));
      recordResourceForCurrentAgent(resource.id);
      await handleSyncResourceForCurrentAgent(resource);
    }
  }, [docsResources, agentId, recordResourceForCurrentAgent, handleSyncResourceForCurrentAgent]);
  const renderResourceStatusBadge = useCallback(
    (resource: GoogleAuthorizedResource) => {
      if (!hasSavedCurrentAgent) return null;
      const dbDoc = agentGoogleDocs.find((doc) => matchesGoogleResource(doc, resource)) || null;
      const runtime = runtimeSyncByResource[resource.id] || null;
      const isSyncingThis = Boolean(syncingResourceIds[resource.id]);
      const effectiveStatus: KnowledgeDocumentStatus | null = isSyncingThis
        ? 'processing'
        : runtime?.error && runtime.status === 'failed'
          ? 'failed'
          : dbDoc?.status || runtime?.status || null;
      if (!effectiveStatus) return null;
      if (isSyncingThis || effectiveStatus === 'processing') {
        return (
          <Div className="inline-flex items-center gap-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400">
            <ZIcon as={Loader2} className="size-2.5 animate-spin" />
            <T>Processing</T>
          </Div>
        );
      }
      if (effectiveStatus === 'ready') {
        return (
          <Div className="inline-flex items-center gap-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
            <ZIcon as={CheckCircle2} className="size-2.5" />
            <T>Connected</T>
          </Div>
        );
      }
      if (effectiveStatus === 'failed') {
        return (
          <Div className="inline-flex items-center gap-0.5 text-[10px] font-medium text-red-600 dark:text-red-400">
            <ZIcon as={AlertCircle} className="size-2.5" />
            <T>Failed</T>
          </Div>
        );
      }
      return (
        <Div className="inline-flex items-center gap-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400">
          <ZIcon as={Clock} className="size-2.5" />
          <T>Queued</T>
        </Div>
      );
    },
    [hasSavedCurrentAgent, agentGoogleDocs, runtimeSyncByResource, syncingResourceIds],
  );
  const renderResourceSyncExtra = useCallback(
    (resource: GoogleAuthorizedResource) => {
      const dbDoc = agentGoogleDocs.find((doc) => matchesGoogleResource(doc, resource)) || null;
      const runtime = runtimeSyncByResource[resource.id] || null;
      const isSyncingThis = Boolean(syncingResourceIds[resource.id]);
      if (!hasSavedCurrentAgent) {
        return (
          <Div className="pl-0 sm:pl-10 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60">
            <T className="text-[11px] text-muted-foreground">
              Save this agent first to sync and index this Google Doc into its Knowledge Base.
            </T>
          </Div>
        );
      }
      if (!dbDoc && !runtime && !isSyncingThis) {
        if (!isLoadingSyncedDocs) return null;
        return (
          <Div className="pl-0 sm:pl-10 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60">
            <T className="text-[11px] text-muted-foreground">Checking Knowledge Base sync status…</T>
          </Div>
        );
      }
      const effectiveStatus: KnowledgeDocumentStatus = isSyncingThis
        ? 'processing'
        : runtime?.error && runtime.status === 'failed'
          ? 'failed'
          : dbDoc?.status || runtime?.status || 'queued';
      const isFailed = effectiveStatus === 'failed' && !isSyncingThis;
      const rawErrorMessage = runtime?.error || (isFailed ? dbDoc?.errorMessage || null : null);
      const classifiedError = rawErrorMessage
        ? classifyKnowledgeProcessingError({
            message: rawErrorMessage,
            stage: runtime?.stage ?? null,
            reconnectRequired: runtime?.reconnectRequired ?? false,
          })
        : null;
      if (!classifiedError) {
        return null;
      }
      return (
        <Div className="pl-0 sm:pl-10 pt-2 border-t border-border/60">
          <Div
            className={`rounded-lg border px-2.5 py-2 flex flex-col sm:flex-row sm:items-start justify-between gap-2 ${classifiedError.category === 'google_auth' ? 'border-amber-500/30 bg-amber-500/10' : 'border-red-500/25 bg-red-500/10'}`}
          >
            <Div className="flex items-start gap-2 min-w-0">
              {classifiedError.category === 'openai_embedding_auth' ? (
                <ZIcon as={KeyRound} className="size-3.5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              ) : (
                <ZIcon
                  as={AlertCircle}
                  className={`size-3.5 shrink-0 mt-0.5 ${classifiedError.category === 'google_auth' ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400'}`}
                />
              )}
              <Div className="space-y-1 min-w-0 text-[11px] leading-snug break-words">
                <Div className="flex items-center gap-1.5 flex-wrap">
                  <T
                    className={`font-semibold ${classifiedError.category === 'google_auth' ? 'text-amber-800 dark:text-amber-200' : 'text-red-700 dark:text-red-300'}`}
                  >
                    {classifiedError.title}
                  </T>
                  {classifiedError.stage && (
                    <Div
                      className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold ${classifiedError.category === 'google_auth' ? 'bg-amber-500/20 text-amber-800 dark:text-amber-200' : 'bg-red-500/15 text-red-700 dark:text-red-300'}`}
                    >
                      stage: {classifiedError.stage}
                    </Div>
                  )}
                </Div>
                <T
                  className={
                    classifiedError.category === 'google_auth'
                      ? 'text-amber-800/90 dark:text-amber-200/90'
                      : 'text-red-700/90 dark:text-red-300/90'
                  }
                >
                  {classifiedError.summary}
                </T>
                <Div
                  className={`text-[10px] font-mono opacity-85 ${classifiedError.category === 'google_auth' ? 'text-amber-900 dark:text-amber-100' : 'text-red-800 dark:text-red-200'}`}
                >
                  {classifiedError.detail}
                </Div>
              </Div>
            </Div>

            {classifiedError.category === 'google_auth' && (
              <Btn
                disabled={isConnecting || isDisconnecting}
                onPress={() => void handleConnectDocs()}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white px-2.5 py-1 text-[11px] font-semibold shrink-0 transition-colors cursor-pointer disabled:opacity-50"
              >
                <ZIcon as={RefreshCw} className="size-3" />
                <T>Reconnect Google Docs</T>
              </Btn>
            )}
          </Div>
        </Div>
      );
    },
    [
      agentGoogleDocs,
      runtimeSyncByResource,
      syncingResourceIds,
      hasSavedCurrentAgent,
      isLoadingSyncedDocs,
      isConnecting,
      isDisconnecting,
      handleConnectDocs,
    ],
  );

  // An agent can ONLY see Google Docs that belong to its own Knowledge tab.
  // Another agent in the same workspace can still independently select the same Google Doc
  // from its own Knowledge tab, and each agent only sees documents in its own section.
  const visibleAgentResources = useMemo(() => {
    if (!agentId || !isValidUuid(agentId)) {
      return [];
    }
    const agentConfigResourceIds = new Set(
      Array.isArray(value?.docs?.selectedResourceIds) ? value.docs.selectedResourceIds : [],
    );
    return docsResources.resources.filter((resource) => {
      const hasCurrentAgentDoc = agentGoogleDocs.some((doc) => matchesGoogleResource(doc, resource));
      const hasCurrentAgentRuntimeSync = Boolean(runtimeSyncByResource[resource.id]);
      const hasCurrentAgentSelection =
        agentConfigResourceIds.has(resource.id) || sessionPickedResourceIds.includes(resource.id);
      return hasCurrentAgentDoc || hasCurrentAgentRuntimeSync || hasCurrentAgentSelection;
    });
  }, [
    agentId,
    value?.docs?.selectedResourceIds,
    docsResources.resources,
    agentGoogleDocs,
    runtimeSyncByResource,
    sessionPickedResourceIds,
  ]);
  const isAnyDocSyncing = Object.values(syncingResourceIds).some(Boolean);
  const handleRefreshAndSyncVisibleDocs = useCallback(async () => {
    await docsResources.refreshResources();
    if (hasSavedCurrentAgent && connectionId && visibleAgentResources.length > 0) {
      for (const resource of visibleAgentResources) {
        await handleSyncResourceForCurrentAgent(resource);
      }
    } else {
      await refreshSyncedGoogleDocs();
    }
  }, [
    docsResources,
    hasSavedCurrentAgent,
    connectionId,
    visibleAgentResources,
    handleSyncResourceForCurrentAgent,
    refreshSyncedGoogleDocs,
  ]);
  const isBusy = isConnecting || isDisconnecting;
  return (
    <Div className="space-y-4">
      {isLoadingStatus && (
        <Div className="rounded-xl border border-border bg-muted/30 px-3.5 py-2.5 flex items-center gap-2 text-xs text-muted-foreground">
          <ZIcon as={Loader2} className="size-3.5 animate-spin text-primary shrink-0" />
          <T>Checking Google Docs connection status…</T>
        </Div>
      )}

      {oauthDiagnosticError && (
        <Div className="rounded-xl border border-red-500/25 bg-red-500/10 p-3.5 flex items-start justify-between gap-3">
          <Div className="flex items-start gap-2.5">
            <ZIcon as={AlertCircle} className="size-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <Div className="space-y-1">
              <T className="text-xs font-semibold text-red-700 dark:text-red-300">{oauthDiagnosticError.title}</T>
              <T className="text-[11px] text-red-600/90 dark:text-red-400/90 leading-relaxed break-words">
                {oauthDiagnosticError.message}
              </T>
            </Div>
          </Div>
          <Btn
            onPress={() => setOauthDiagnosticError(null)}
            className="text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline shrink-0 cursor-pointer"
          >
            Dismiss
          </Btn>
        </Div>
      )}

      {reconnectRequiredBanner && status === 'connected' && (
        <Div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Div className="flex items-start gap-2.5 min-w-0">
            <ZIcon as={AlertCircle} className="size-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <Div className="space-y-0.5 min-w-0">
              <T className="text-xs font-semibold text-amber-800 dark:text-amber-200">
                Google Docs Reconnection Required
              </T>
              <T className="text-[11px] text-amber-800/90 dark:text-amber-200/90 leading-relaxed break-words">
                {reconnectRequiredBanner}
              </T>
            </Div>
          </Div>
          <Div className="flex items-center gap-2 shrink-0">
            <Btn
              disabled={isBusy}
              onPress={() => void handleConnectDocs()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              <ZIcon as={RefreshCw} className="size-3.5" />
              <T>Reconnect Google Docs</T>
            </Btn>
            <Btn
              onPress={() => setReconnectRequiredBanner(null)}
              className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 hover:underline cursor-pointer"
            >
              Dismiss
            </Btn>
          </Div>
        </Div>
      )}

      {/* Disconnected / Expired / Error State: Mirrors "Upload from Device" dashed card with green Connect CTA */}
      {status !== 'connected' ? (
        <Div className="rounded-2xl border-2 border-dashed border-border/80 hover:border-primary/50 bg-muted/20 p-8 text-center transition-all">
          <Div className="flex flex-col items-center justify-center space-y-3">
            <Div className="flex size-14 items-center justify-center rounded-2xl bg-white dark:bg-muted border border-border shadow-2xs">
              <GoogleDocsLogo className="size-7" />
            </Div>

            <Div className="space-y-1 max-w-md">
              <Div className="flex items-center justify-center gap-2 flex-wrap">
                <T className="text-sm font-bold text-foreground">
                  {status === 'expired'
                    ? 'Reconnect Google Docs'
                    : status === 'error'
                      ? 'Google Docs connection needs attention'
                      : 'Choose documents from Google Docs'}
                </T>
                {status === 'expired' && (
                  <Div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                    <ZIcon as={AlertCircle} className="size-2.5" />
                    <T>Expired</T>
                  </Div>
                )}
                {status === 'error' && (
                  <Div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20">
                    <ZIcon as={AlertCircle} className="size-2.5" />
                    <T>Error</T>
                  </Div>
                )}
              </Div>
              <T className="text-xs text-muted-foreground leading-relaxed">
                {status === 'expired' || status === 'error'
                  ? lastError ||
                    'Reconnect your Google Docs account with read-only permissions to select and sync documents into this agent’s Knowledge Base.'
                  : 'Connect your Google Docs account with read-only permissions to select and sync native Google Docs into this agent’s Knowledge Base.'}
              </T>
            </Div>

            <Div className="flex flex-wrap items-center justify-center gap-1.5 pt-1 text-[11px] text-muted-foreground">
              <Div className="px-2 py-0.5 rounded-md bg-muted font-medium border border-border">Google Docs</Div>
            </Div>

            <Btn
              disabled={isBusy}
              onPress={() => void handleConnectDocs()}
              className="mt-2 inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white px-4 py-2 text-xs font-semibold shadow-xs hover:shadow-sm transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isConnecting ? (
                <>
                  <ZIcon as={Loader2} className="size-3.5 animate-spin" />
                  <T>Connecting to Google…</T>
                </>
              ) : status === 'expired' || status === 'error' ? (
                <>
                  <ZIcon as={RefreshCw} className="size-3.5" />
                  <T>Reconnect to Google</T>
                </>
              ) : (
                <>
                  <GoogleDocsLogo className="size-3.5" />
                  <T>Connect to Google</T>
                </>
              )}
            </Btn>
          </Div>
        </Div> /* Connected State: Connection summary + Google Picker & Selected Docs management */
      ) : (
        <Div className="rounded-2xl border border-border bg-muted/20 p-4 sm:p-5 space-y-4">
          <Div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <Div className="flex items-center gap-3">
              <Div className="flex size-10 items-center justify-center rounded-xl border border-border bg-white dark:bg-muted p-2 shrink-0 shadow-2xs">
                <GoogleDocsLogo className="size-5" />
              </Div>

              <Div className="flex items-center gap-2 flex-wrap">
                <T className="text-xs font-bold text-foreground">Google Docs</T>
                {docsResources.needsScopeReauth && (
                  <Div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                    Reauthorization required
                  </Div>
                )}
                {accountEmail && (
                  <Div className="inline-flex items-center rounded-full bg-background px-2 py-0.5 text-[10px] font-medium text-foreground/85 border border-border max-w-[220px] truncate">
                    {accountEmail}
                  </Div>
                )}
              </Div>
            </Div>

            <Div className="flex items-center gap-2 self-start sm:self-center shrink-0">
              <Div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <ZIcon as={CheckCircle2} className="size-3.5" />
                <T>Connected</T>
              </Div>
              <Btn
                disabled={isBusy}
                onPress={handleRequestDisconnect}
                className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-red-500 px-2 py-1 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isDisconnecting ? (
                  <>
                    <ZIcon as={Loader2} className="size-3 animate-spin" />
                    <T>Disconnecting…</T>
                  </>
                ) : (
                  <T>Disconnect</T>
                )}
              </Btn>
            </Div>
          </Div>

          <AuthorizedResourcesSection
            service="google_docs"
            status={status}
            resources={visibleAgentResources}
            selectedCount={visibleAgentResources.length}
            activeCount={visibleAgentResources.length}
            needsScopeReauth={docsResources.needsScopeReauth}
            scopeReauthMessage={docsResources.scopeReauthMessage}
            isLoadingResources={docsResources.isLoadingResources || isAnyDocSyncing}
            isFetchingPickerToken={docsResources.isFetchingPickerToken}
            isPickerOpen={docsResources.isPickerOpen}
            isSavingSelection={docsResources.isSavingSelection}
            removingResourceId={docsResources.removingResourceId}
            resourcesError={docsResources.resourcesError}
            isBusyConnectingOrDisconnecting={isBusy}
            onSelectResources={() => void handleSelectDocs()}
            onRequestRemoveResource={(res) => setResourceToRemove(res)}
            onRefreshResources={() => void handleRefreshAndSyncVisibleDocs()}
            onConnectService={() => void handleConnectDocs()}
            onClearError={docsResources.clearResourcesError}
            renderResourceStatusBadge={renderResourceStatusBadge}
            renderResourceExtra={renderResourceSyncExtra}
          />
        </Div>
      )}

      <RemoveGoogleResourceModal
        resource={resourceToRemove}
        service="google_docs"
        isRemoving={Boolean(
          resourceToRemove && (isRemovingAgentDoc || docsResources.removingResourceId === resourceToRemove.id),
        )}
        onCancel={() => {
          if (!docsResources.removingResourceId && !isRemovingAgentDoc) {
            setResourceToRemove(null);
          }
        }}
        onConfirm={() => void handleConfirmRemoveResource()}
      />

      {/* Disconnect Google Docs Confirmation Dialog (isolated to google_docs only) */}
      {showDisconnectModal && (
        <Div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
          onPress={() => {
            if (!isDisconnecting) {
              setShowDisconnectModal(false);
            }
          }}
        >
          <Div
            className="w-full max-w-md rounded-2xl border border-border bg-background shadow-2xl overflow-hidden p-6 space-y-5 animate-in zoom-in-95 duration-150"
            onPress={(e) => e.stopPropagation()}
          >
            <Div className="flex items-start justify-between gap-3">
              <Div className="flex items-center gap-3">
                <Div className="flex size-11 items-center justify-center rounded-xl border border-border bg-white dark:bg-muted p-2 shrink-0 shadow-2xs">
                  <GoogleDocsLogo className="size-6" />
                </Div>
                <Div>
                  <T className="text-base font-semibold text-foreground">Disconnect Google Docs?</T>
                  {accountEmail && <T className="text-xs text-muted-foreground">{accountEmail}</T>}
                </Div>
              </Div>

              <Btn
                onPress={() => setShowDisconnectModal(false)}
                disabled={isDisconnecting}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent/80 transition-colors disabled:opacity-40 cursor-pointer"
              >
                <ZIcon as={X} className="size-4" />
              </Btn>
            </Div>

            <Div className="space-y-3">
              <T className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Once disconnected, <T className="font-semibold text-foreground">Google Docs</T> will no longer be
                connected to Zivofly in this workspace, and its stored access credentials will be removed.
              </T>
            </Div>

            <Div className="flex items-center justify-end gap-3 pt-2 border-t border-border">
              <Btn
                onPress={() => setShowDisconnectModal(false)}
                disabled={isDisconnecting}
                className="rounded-xl border border-border bg-background px-4 py-2 text-xs font-medium text-foreground hover:bg-accent/70 transition-colors disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </Btn>
              <Btn
                onPress={() => void handleConfirmDisconnect()}
                disabled={isDisconnecting}
                className="rounded-xl bg-destructive px-4 py-2 text-xs font-semibold text-destructive-foreground hover:bg-destructive/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                {isDisconnecting ? (
                  <>
                    <ZIcon as={Loader2} className="size-3.5 animate-spin" />
                    <T>Disconnecting…</T>
                  </>
                ) : (
                  <>
                    <ZIcon as={Unplug} className="size-3.5" />
                    <T>Disconnect Google Docs</T>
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
