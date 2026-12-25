// Ported from the website: src/components/AgentResponseRating.tsx
import { Div, T, Btn, Input, Icon as ZIcon } from '@/components/web';
import React, { useState } from 'react';
import { Star, MessageSquare, Check, Pencil, X, RotateCcw, Loader2, AlertCircle } from 'lucide-react-native';
import { toast } from 'sonner-native';
export interface RatingOption {
  stars: number;
  label: string;
  emoji: string;
  color: string;
}
export const RATING_TIERS: RatingOption[] = [
  {
    stars: 1,
    label: 'Needs Improvement',
    emoji: '😞',
    color: 'text-rose-600 dark:text-rose-400',
  },
  {
    stars: 2,
    label: 'Fair Response',
    emoji: '😐',
    color: 'text-amber-600 dark:text-amber-400',
  },
  {
    stars: 3,
    label: 'Good Response',
    emoji: '🙂',
    color: 'text-yellow-600 dark:text-yellow-400',
  },
  {
    stars: 4,
    label: 'Great Answer',
    emoji: '😊',
    color: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    stars: 5,
    label: 'Job well done, keep it up!',
    emoji: '🌟',
    color: 'text-amber-600 dark:text-amber-400',
  },
];
export const SUGGESTED_FEEDBACK = [
  '🌟 Job well done, keep it up!',
  '🎯 Accurate & helpful',
  '⚡ Fast and concise',
  '💬 Friendly, natural tone',
  '⚠️ Missing key details',
  '🔧 Misunderstood question',
  '🤖 Sounds too robotic',
];
export interface AgentResponseRatingProps {
  messageId: string;
  messageText: string;
  rating?: number;
  feedback?: string;
  feedbackTags?: string[];
  feedbackCreatedAt?: string;
  onUpdateFeedback: (messageId: string, rating: number, feedback: string, tags: string[]) => Promise<void> | void;
  align?: 'left' | 'right';
  className?: string;
  children: React.ReactNode;
}
export const AgentResponseRating: React.FC<AgentResponseRatingProps> = ({
  messageId,
  messageText,
  rating,
  feedback,
  feedbackTags = [],
  onUpdateFeedback,
  align = 'left',
  className = '',
  children,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [hoveredStar, setHoveredStar] = useState<number | null>(null);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);

  // Form states inside modal (tags and written comment stored separately)
  const [selectedRating, setSelectedRating] = useState<number>(rating || 5);
  const [hoveredModalStar, setHoveredModalStar] = useState<number | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>(Array.isArray(feedbackTags) ? feedbackTags : []);
  const [commentText, setCommentText] = useState<string>(feedback || '');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const activeRatingTier =
    RATING_TIERS.find((r) => r.stars === (hoveredModalStar !== null ? hoveredModalStar : selectedRating)) ||
    RATING_TIERS[4];
  const handleQuickStarRate = async (star: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (isSaving) return;
    const existingComment = (feedback || '').trim();
    const existingTags = Array.isArray(feedbackTags) ? feedbackTags : [];
    setIsSaving(true);
    setSaveError(null);
    try {
      await onUpdateFeedback(messageId, star, existingComment, existingTags);
      const tier = RATING_TIERS.find((t) => t.stars === star);
      toast.success(`${tier?.emoji || '⭐'} Rated message ${star}/5 stars: ${tier?.label || ''}`);
    } catch (err: any) {
      const errMsg = err?.message || 'Failed to save message rating to database.';
      toast.error(errMsg);
    } finally {
      setIsSaving(false);
    }
  };
  const handleOpenFeedback = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedRating(rating || 5);
    setSelectedTags(Array.isArray(feedbackTags) ? feedbackTags : []);
    setCommentText(feedback || '');
    setHoveredModalStar(null);
    setSaveError(null);
    setIsFeedbackOpen(true);
  };
  const handleSaveModalFeedback = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isSaving) return;
    if (!Number.isInteger(selectedRating) || selectedRating < 1 || selectedRating > 5) {
      toast.error('Please select a rating between 1 and 5 stars');
      return;
    }
    const trimmedComment = commentText.trim();
    const cleanTags = Array.from(new Set(selectedTags.map((t) => t.trim()).filter(Boolean)));
    setIsSaving(true);
    setSaveError(null);
    try {
      await onUpdateFeedback(messageId, selectedRating, trimmedComment, cleanTags);
      setIsFeedbackOpen(false);
      if (selectedRating === 5) {
        toast.success('Message rating saved: Job well done, keep it up!');
      } else {
        toast.success(`Message feedback saved (${selectedRating}/5 stars)`);
      }
    } catch (err: any) {
      const errMsg = err?.message || 'Failed to save feedback to database.';
      setSaveError(errMsg);
      toast.error(errMsg);
    } finally {
      setIsSaving(false);
    }
  };
  const handleToggleTag = (tag: string) => {
    if (isSaving) return;
    setSelectedTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };
  const hasSavedFeedback =
    Boolean(rating) || Boolean(feedback && feedback.trim()) || (Array.isArray(feedbackTags) && feedbackTags.length > 0);
  return (
    <Div className={`relative group flex flex-col ${align === 'right' ? 'items-end' : 'items-start'} ${className}`}>
      {/* Agent message content with hover floating bar */}
      <Div className="relative w-full">
        {children}

        {/* Hover Floating Action Bar (Desktop) - IDENTICAL TO TRY IT */}
        <Div
          className={`absolute -top-3.5 right-2 hidden sm:flex items-center gap-1.5 bg-card text-card-foreground border border-border shadow-lg rounded-full px-2.5 py-1 z-20 transition-all duration-150 ${isHovered || isFeedbackOpen ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-1 pointer-events-none'}`}
        >
          <Div className="text-[10px] font-semibold text-muted-foreground mr-0.5">Rate:</Div>

          {/* 5 Stars Bar */}
          <Div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((star) => {
              const active = hoveredStar !== null ? star <= hoveredStar : star <= (rating || 0);
              return (
                <Btn
                  key={star}
                  disabled={isSaving}
                  onPress={(e) => handleQuickStarRate(star, e)}
                  className="p-0.5 transition-transform hover:scale-125 cursor-pointer text-muted-foreground hover:text-amber-500 disabled:opacity-50"
                >
                  <ZIcon
                    as={Star}
                    className={`size-3.5 ${active ? 'fill-amber-400 text-amber-400 drop-shadow-2xs' : 'text-muted-foreground/30 hover:text-amber-400'}`}
                  />
                </Btn>
              );
            })}
          </Div>

          <Div className="h-3 w-px bg-border mx-0.5" />

          {/* Open Feedback Modal */}
          <Btn
            disabled={isSaving}
            onPress={handleOpenFeedback}
            className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors px-1 py-0.5 rounded cursor-pointer disabled:opacity-50"
          >
            <ZIcon as={MessageSquare} className="size-3" />
            <T>Comments</T>
          </Btn>
        </Div>
      </Div>

      {/* Saved Rating, Tags & Comments Badges under the message */}
      {hasSavedFeedback ? (
        <Div
          className={`flex flex-wrap items-center gap-1.5 mt-1 text-xs ${align === 'right' ? 'justify-end pr-1' : 'justify-start pl-1'}`}
        >
          {rating && (
            <Btn
              onPress={handleOpenFeedback}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-500/20 transition-colors cursor-pointer"
            >
              <Div className="flex items-center gap-0.5">
                {Array.from({
                  length: rating,
                }).map((_, i) => (
                  <ZIcon as={Star} key={i} className="size-2.5 fill-amber-400 text-amber-400" />
                ))}
              </Div>
              <T>{rating}/5</T>
            </Btn>
          )}

          {Array.isArray(feedbackTags) &&
            feedbackTags.map((tag) => (
              <Btn
                key={tag}
                onPress={handleOpenFeedback}
                className="inline-flex items-center gap-1 rounded-lg bg-primary/10 border border-primary/20 px-2 py-0.5 text-[11px] font-medium text-primary hover:bg-primary/15 transition-colors cursor-pointer"
              >
                <T>{tag}</T>
              </Btn>
            ))}

          {feedback && (
            <Btn
              onPress={handleOpenFeedback}
              className="inline-flex items-center gap-1.5 rounded-lg bg-muted border border-border px-2.5 py-0.5 text-[11px] text-foreground hover:bg-accent/80 transition-colors cursor-pointer text-left max-w-sm"
            >
              <T className="font-medium truncate">{feedback}</T>
              <ZIcon as={Pencil} className="size-2.5 text-muted-foreground shrink-0" />
            </Btn>
          )}
        </Div> /* Mobile or Touch trigger when unrated */
      ) : (
        <Div
          className={`flex sm:hidden items-center gap-1.5 mt-1 ${align === 'right' ? 'justify-end pr-1' : 'justify-start pl-1'}`}
        >
          <Btn
            onPress={handleOpenFeedback}
            className="text-[11px] font-medium text-foreground hover:text-foreground flex items-center gap-1 px-2 py-0.5 rounded-lg bg-muted hover:bg-accent border border-border/80 cursor-pointer active:scale-95 transition-all"
          >
            <ZIcon as={Star} className="size-3 text-amber-500 fill-amber-500" />
            <T>Rate response</T>
          </Btn>
        </Div>
      )}

      {/* RATING & FEEDBACK POPUP MODAL - IDENTICAL TO TRY IT */}
      {isFeedbackOpen && (
        <Div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4 backdrop-blur-xs animate-in fade-in duration-150"
          onPress={() => {
            if (!isSaving) setIsFeedbackOpen(false);
          }}
        >
          <Div
            className="w-full sm:max-w-md max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-border bg-card text-card-foreground p-5 sm:p-6 shadow-2xl space-y-4 animate-in slide-in-from-bottom-3 sm:zoom-in-95 duration-150 text-left"
            onPress={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <Div className="flex items-center justify-between border-b border-border pb-3">
              <Div>
                <T className="text-sm font-bold text-foreground">Rate Message Response</T>
                <T className="text-[11px] text-muted-foreground">
                  Rate this specific agent reply and leave instructions or corrections.
                </T>
              </Div>

              <Btn
                disabled={isSaving}
                onPress={() => setIsFeedbackOpen(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer disabled:opacity-50"
              >
                <ZIcon as={X} className="size-4" />
              </Btn>
            </Div>

            {/* Snippet of Agent Reply */}
            <Div className="rounded-xl border border-border bg-muted/60 p-2.5 text-xs leading-relaxed">
              <Div className="text-[11px] font-semibold text-foreground block mb-0.5">Agent's message:</Div>
              <T className="line-clamp-3 text-foreground/80 italic text-[11px]">"{messageText}"</T>
            </Div>

            {/* RESIZED COMPACT SCORE SECTION */}
            <Div className="rounded-xl border border-border/80 bg-muted/30 px-3 py-2 space-y-1.5 shadow-2xs">
              <Div className="flex items-center justify-between">
                <Div className="flex items-center gap-1.5">
                  <T className="text-[11px] font-bold text-foreground uppercase tracking-wide">Score</T>
                  <Div className="rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 px-1.5 py-0.5 text-[10px] font-bold leading-none">
                    {selectedRating} / 5
                  </Div>
                </Div>
                <Div className={`text-[11px] font-semibold flex items-center gap-1 ${activeRatingTier.color}`}>
                  <T>{activeRatingTier.emoji}</T>
                  <T>{activeRatingTier.label}</T>
                </Div>
              </Div>

              <Div className="flex items-center justify-center gap-1.5 py-0.5">
                {RATING_TIERS.map((tier) => {
                  const isFilled = (hoveredModalStar !== null ? hoveredModalStar : selectedRating) >= tier.stars;
                  return (
                    <Btn
                      key={tier.stars}
                      disabled={isSaving}
                      onPress={() => setSelectedRating(tier.stars)}
                      className="p-1 transition-transform hover:scale-115 active:scale-95 cursor-pointer focus:outline-hidden disabled:opacity-50"
                    >
                      <ZIcon
                        as={Star}
                        className={`size-5 sm:size-5.5 transition-colors ${isFilled ? 'fill-amber-400 text-amber-400 drop-shadow-2xs' : 'text-muted-foreground/30 hover:text-amber-400'}`}
                      />
                    </Btn>
                  );
                })}
              </Div>
            </Div>

            {/* Quick Feedback Tags */}
            <Div className="space-y-1.5">
              <T className="text-xs font-semibold text-foreground">Quick feedback tags</T>
              <Div className="flex flex-wrap gap-1.5">
                {SUGGESTED_FEEDBACK.map((tag) => {
                  const isSelected = selectedTags.includes(tag);
                  return (
                    <Btn
                      key={tag}
                      disabled={isSaving}
                      onPress={() => handleToggleTag(tag)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] transition-all cursor-pointer disabled:opacity-50 ${isSelected ? 'bg-primary text-primary-foreground font-semibold shadow-2xs' : 'bg-muted/70 text-foreground/80 hover:text-foreground hover:bg-muted border border-border'}`}
                    >
                      {tag}
                    </Btn>
                  );
                })}
              </Div>
            </Div>

            {/* Instructions Textarea */}
            <Div className="space-y-1.5">
              <Div className="flex items-center justify-between">
                <T className="text-xs font-semibold text-foreground">Instructions for this message</T>
                {commentText && (
                  <Btn
                    disabled={isSaving}
                    onPress={() => setCommentText('')}
                    className="text-[10px] text-muted-foreground hover:text-destructive flex items-center gap-0.5 cursor-pointer disabled:opacity-50"
                  >
                    <ZIcon as={RotateCcw} className="size-2.5" /> Clear
                  </Btn>
                )}
              </Div>
              <Input
                rows={3}
                editable={!isSaving}
                value={commentText}
                onChangeText={(v: string) =>
                  ((e) => setCommentText(e.target.value))({
                    target: {
                      value: v,
                    },
                  } as any)
                }
                placeholder="Add instructions on how the agent should have answered this specific message..."
                className="w-full rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none shadow-2xs leading-relaxed p-2.5 text-xs disabled:opacity-60"
                multiline
              />
            </Div>

            {/* Save Error Alert */}
            {saveError && (
              <Div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                <ZIcon as={AlertCircle} className="size-4 shrink-0 mt-0.5" />
                <Div className="space-y-0.5 min-w-0">
                  <T className="font-semibold">Failed to save feedback</T>
                  <T className="text-[11px] leading-relaxed break-words">{saveError}</T>
                </Div>
              </Div>
            )}

            {/* Modal Footer Actions */}
            <Div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <Btn
                disabled={isSaving}
                onPress={() => setIsFeedbackOpen(false)}
                className="rounded-xl border border-border bg-card text-foreground hover:bg-muted transition-colors px-3.5 py-2 text-xs font-medium cursor-pointer disabled:opacity-50"
              >
                Cancel
              </Btn>
              <Btn
                disabled={isSaving}
                onPress={() => handleSaveModalFeedback()}
                className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-opacity shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isSaving ? (
                  <>
                    <ZIcon as={Loader2} className="size-3.5 animate-spin" />
                    <T>Saving...</T>
                  </>
                ) : (
                  <>
                    <ZIcon as={Check} className="size-3.5" />
                    <T>Save Feedback</T>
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
