// Ported from the website: src/components/WhatItRepliesToSection.tsx
import { Div, T, Btn, Input, Icon as ZIcon } from '@/components/web';
import React from 'react';
import { PlatformType, WhatItRepliesToConfig } from '@/shared/types';
import 'lucide-react-native';
import { Instagram, Facebook } from '@/components/brandIcons';
import { TikTokLogo } from '@/components/BrandLogos';
interface WhatItRepliesToSectionProps {
  value: WhatItRepliesToConfig;
  onChange: (value: WhatItRepliesToConfig) => void;
  platforms?: PlatformType[];
}
export const WhatItRepliesToSection: React.FC<WhatItRepliesToSectionProps> = ({ value, onChange, platforms = [] }) => {
  const safePlatforms = Array.isArray(platforms) ? platforms : [];
  const isInstagramActive = safePlatforms.includes('instagram');
  const isTikTokActive = safePlatforms.includes('tiktok');
  const isFacebookActive = safePlatforms.includes('messenger');
  const hasSocialChannel = isInstagramActive || isTikTokActive || isFacebookActive;
  if (!hasSocialChannel) {
    return null;
  }
  const update = (patch: Partial<WhatItRepliesToConfig>) => {
    onChange({
      ...value,
      ...patch,
    });
  };
  return (
    <Div className="surface-card rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-6 transition-all">
      {/* Header and Platform Indicator */}
      <Div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
        <Div>
          <T className="font-serif text-2xl font-normal text-foreground tracking-tight">What it replies to</T>
          <Div className="text-xs text-muted-foreground mt-0.5">
            Define automated response behavior across comments, DMs, and tags.
          </Div>
        </Div>

        {/* Connected Channel Badges */}
        <Div className="flex items-center gap-1.5 flex-wrap">
          <Div className="text-[11px] font-medium text-muted-foreground mr-1">Applies to:</Div>

          {isInstagramActive && (
            <Div className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold border border-[#0f4c3a] bg-[#0f4c3a]/10 text-[#0f4c3a]">
              <ZIcon as={Instagram} className="size-3" />
              <T>Instagram</T>
            </Div>
          )}

          {isTikTokActive && (
            <Div className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold border border-[#0f4c3a] bg-[#0f4c3a]/10 text-[#0f4c3a]">
              <TikTokLogo className="size-3" />
              <T>TikTok</T>
            </Div>
          )}

          {isFacebookActive && (
            <Div className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold border border-[#0f4c3a] bg-[#0f4c3a]/10 text-[#0f4c3a]">
              <ZIcon as={Facebook} className="size-3" />
              <T>Messenger</T>
            </Div>
          )}
        </Div>
      </Div>

      {/* Main Reply Behavior Controls */}
      <Div className="space-y-5">
        {/* 1. Direct messages */}
        <Div className="flex items-center justify-between gap-4">
          <Div className="space-y-0.5">
            <Div className="text-sm font-medium text-foreground">Direct messages</Div>
            <Div className="text-xs text-muted-foreground">Answer people who message you privately.</Div>
          </Div>
          <Btn
            onPress={() =>
              update({
                replyDMs: !value.replyDMs,
              })
            }
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${value.replyDMs ? 'bg-[#0f4c3a]' : 'bg-neutral-300'}`}
          >
            <Div
              className={`pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${value.replyDMs ? 'translate-x-5' : 'translate-x-0'}`}
            />
          </Btn>
        </Div>

        {/* 2. Comments */}
        <Div className="space-y-3 pt-1">
          <Div className="flex items-center justify-between gap-4">
            <Div className="space-y-0.5">
              <Div className="text-sm font-medium text-foreground">Comments</Div>
              <Div className="text-xs text-muted-foreground">Reply under your posts.</Div>
            </Div>
            <Btn
              onPress={() =>
                update({
                  replyComments: !value.replyComments,
                })
              }
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${value.replyComments ? 'bg-[#0f4c3a]' : 'bg-neutral-300'}`}
            >
              <Div
                className={`pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${value.replyComments ? 'translate-x-5' : 'translate-x-0'}`}
              />
            </Btn>
          </Div>

          {/* Subfield: Only comments containing (optional) */}
          <Div className="space-y-1.5 pt-0.5">
            <T className="text-xs font-medium text-foreground">Only comments containing (optional)</T>
            <Input
              editable={!!value.replyComments}
              value={value.commentKeywords}
              onChangeText={(v: string) =>
                ((e) =>
                  update({
                    commentKeywords: e.target.value,
                  }))({
                  target: {
                    value: v,
                  },
                } as any)
              }
              placeholder="price, delivery, how much"
              className="w-full rounded-xl border border-border/80 bg-background px-3.5 py-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50"
            />
          </Div>
        </Div>

        {/* 3. Tags and mentions */}
        <Div className="space-y-3 pt-1">
          <Div className="flex items-center justify-between gap-4">
            <Div className="space-y-0.5">
              <Div className="text-sm font-medium text-foreground">Tags and mentions</Div>
              <Div className="text-xs text-muted-foreground">Respond when someone tags you.</Div>
            </Div>
            <Btn
              onPress={() =>
                update({
                  replyTags: !value.replyTags,
                })
              }
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${value.replyTags ? 'bg-[#0f4c3a]' : 'bg-neutral-300'}`}
            >
              <Div
                className={`pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${value.replyTags ? 'translate-x-5' : 'translate-x-0'}`}
              />
            </Btn>
          </Div>

          {/* Subfield: Only these accounts (optional) */}
          <Div className="space-y-1.5 pt-0.5">
            <T className="text-xs font-medium text-foreground">Only these accounts (optional)</T>
            <Input
              editable={!!value.replyTags}
              value={value.tagAllowedAccounts}
              onChangeText={(v: string) =>
                ((e) =>
                  update({
                    tagAllowedAccounts: e.target.value,
                  }))({
                  target: {
                    value: v,
                  },
                } as any)
              }
              placeholder="@partner, @reseller"
              className="w-full rounded-xl border border-border/80 bg-background px-3.5 py-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50"
            />
          </Div>
        </Div>
      </Div>
    </Div>
  );
};
