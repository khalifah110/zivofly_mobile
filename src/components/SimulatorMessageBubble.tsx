// Ported from the website: src/components/SimulatorMessageBubble.tsx
import { Div, T, Btn, Icon as ZIcon } from '@/components/web';
import React from 'react';
import { Bot, AlertCircle, CheckCircle2, Loader2, RefreshCw } from 'lucide-react-native';
import { AgentResponseRating } from '@/components/AgentResponseRating';
export interface SimulatorMessage {
  id: string;
  dbMessageId?: string | null;
  clientMessageId?: string;
  sequence?: number;
  feedbackId?: string;
  role: 'customer' | 'agent';
  text: string;
  timestamp?: string;
  rating?: number; // 1 to 5
  feedback?: string;
  feedbackTags?: string[];
  feedbackCreatedAt?: string;
  isError?: boolean;
  errorStatus?: number | string;
  saveStatus?: 'saving' | 'saved' | 'failed';
  saveError?: string;
}
interface SimulatorMessageBubbleProps {
  message: SimulatorMessage;
  onUpdateFeedback: (messageId: string, rating: number, feedback: string, tags: string[]) => Promise<void> | void;
  onRetrySaveMessage?: (message: SimulatorMessage) => Promise<void> | void;
}
function formatMessageTime(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}
export const SimulatorMessageBubble: React.FC<SimulatorMessageBubbleProps> = ({
  message,
  onUpdateFeedback,
  onRetrySaveMessage,
}) => {
  const isAgent = message.role === 'agent';
  const formattedTime = formatMessageTime(message.timestamp);
  const isPersisted = message.saveStatus === 'saved' || Boolean(message.dbMessageId);
  if (!isAgent) {
    return (
      <Div className="flex flex-col items-end animate-in fade-in slide-in-from-bottom-1 duration-150 gap-1">
        <Div
          className={`max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-tr-xs px-4 py-2.5 text-xs sm:text-sm leading-relaxed shadow-xs whitespace-pre-wrap ${message.saveStatus === 'failed' ? 'bg-destructive/90 text-white border border-destructive' : 'bg-primary text-primary-foreground'}`}
        >
          {message.text}
        </Div>

        <Div className="flex items-center gap-2 px-1 text-[10px] text-muted-foreground">
          {formattedTime && <T>{formattedTime}</T>}
          {message.saveStatus === 'saving' && (
            <Div className="inline-flex items-center gap-1 text-muted-foreground">
              <ZIcon as={Loader2} className="size-2.5 animate-spin" />
              <T>Saving…</T>
            </Div>
          )}
          {isPersisted && message.saveStatus !== 'saving' && (
            <Div className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
              <ZIcon as={CheckCircle2} className="size-2.5" />
              <T>Saved</T>
            </Div>
          )}
          {message.saveStatus === 'failed' && (
            <Div className="flex items-center gap-1.5 text-destructive font-medium">
              <ZIcon as={AlertCircle} className="size-3 shrink-0" />
              <T>{message.saveError || 'Failed to save message'}</T>
              {onRetrySaveMessage && (
                <Btn
                  onPress={() => onRetrySaveMessage(message)}
                  className="inline-flex items-center gap-1 rounded-md bg-destructive/10 hover:bg-destructive/20 text-destructive px-2 py-0.5 text-[10px] font-semibold transition-colors cursor-pointer"
                >
                  <ZIcon as={RefreshCw} className="size-2.5" />
                  <T>Retry</T>
                </Btn>
              )}
            </Div>
          )}
        </Div>
      </Div>
    );
  }
  if (message.isError) {
    return (
      <Div className="flex justify-start animate-in fade-in slide-in-from-bottom-1 duration-150">
        <Div className="max-w-[92%] sm:max-w-[85%] rounded-2xl rounded-tl-xs bg-destructive/10 border border-destructive/30 text-destructive px-4 py-3 text-xs sm:text-sm leading-relaxed shadow-xs space-y-1.5">
          <Div className="flex items-center justify-between gap-2 pb-1.5 border-b border-destructive/20">
            <Div className="flex items-center gap-1.5 text-[11px] font-semibold text-destructive">
              <ZIcon as={AlertCircle} className="size-3.5 shrink-0" />
              <T>
                Edge Function Error
                {message.errorStatus !== undefined ? ` (Status: ${message.errorStatus})` : ''}
              </T>
            </Div>
          </Div>
          <Div className="pt-0.5 whitespace-pre-wrap font-mono text-xs text-destructive">{message.text}</Div>
        </Div>
      </Div>
    );
  }
  return (
    <Div className="flex flex-col items-start gap-1">
      <AgentResponseRating
        messageId={message.id}
        messageText={message.text}
        rating={message.rating}
        feedback={message.feedback}
        feedbackTags={message.feedbackTags}
        feedbackCreatedAt={message.feedbackCreatedAt}
        onUpdateFeedback={onUpdateFeedback}
        align="left"
        className="max-w-[92%] sm:max-w-[85%]"
      >
        <Div className="rounded-2xl rounded-tl-xs bg-card border border-border text-card-foreground px-4 py-3 text-xs sm:text-sm leading-relaxed shadow-xs space-y-1.5 transition-all group-hover:border-border/80">
          <Div className="flex items-center justify-between gap-3 pb-1.5 border-b border-border/40">
            <Div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              <Div className="flex size-2 rounded-full bg-emerald-500 animate-pulse" />
              <ZIcon as={Bot} className="size-3.5" />
              <T>AI Agent</T>
            </Div>
            <Div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
              {formattedTime && <T>{formattedTime}</T>}
              {message.saveStatus === 'saving' && (
                <Div className="inline-flex items-center gap-1 text-muted-foreground">
                  <ZIcon as={Loader2} className="size-2.5 animate-spin" />
                  <T>Saving…</T>
                </Div>
              )}
              {isPersisted && message.saveStatus !== 'saving' && (
                <Div className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                  <ZIcon as={CheckCircle2} className="size-2.5" />
                  <T>Saved</T>
                </Div>
              )}
            </Div>
          </Div>

          <Div className="pt-0.5 whitespace-pre-wrap text-foreground font-normal">{message.text}</Div>
        </Div>
      </AgentResponseRating>

      {message.saveStatus === 'failed' && (
        <Div className="flex items-center gap-1.5 px-1 text-[10px] text-destructive font-medium">
          <ZIcon as={AlertCircle} className="size-3 shrink-0" />
          <T>{message.saveError || 'Failed to save agent response to Supabase'}</T>
          {onRetrySaveMessage && (
            <Btn
              onPress={() => onRetrySaveMessage(message)}
              className="inline-flex items-center gap-1 rounded-md bg-destructive/10 hover:bg-destructive/20 text-destructive px-2 py-0.5 text-[10px] font-semibold transition-colors cursor-pointer"
            >
              <ZIcon as={RefreshCw} className="size-2.5" />
              <T>Retry Save</T>
            </Btn>
          )}
        </Div>
      )}
    </Div>
  );
};
