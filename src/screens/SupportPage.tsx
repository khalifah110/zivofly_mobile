// Ported from the website: src/pages/SupportPage.tsx
import { Div, T, Btn, Input, Icon as ZIcon } from '@/components/web';
import { Select, Option, openLink } from '@/components/webExtra';
import React, { useState } from 'react';
import {
  ArrowLeft,
  LifeBuoy,
  Mail,
  Send,
  CheckCircle2,
  Unplug,
  Trash2,
  Shield,
  ExternalLink,
} from 'lucide-react-native';
import { toast } from 'sonner-native';
import { User } from '@/shared/types';
interface SupportPageProps {
  onNavigate: (path: string) => void;
  user?: User | null;
}
type SupportCategory = 'google_workspace' | 'data_deletion' | 'channels' | 'billing' | 'general';
export const SupportPage: React.FC<SupportPageProps> = ({ onNavigate, user }) => {
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [category, setCategory] = useState<SupportCategory>('google_workspace');
  const [message, setMessage] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      toast.error('Please enter a valid contact email address.');
      return;
    }
    if (!message.trim()) {
      toast.error('Please describe how we can help.');
      return;
    }
    const refId = `ZVF-${Date.now().toString(36).toUpperCase()}`;
    setSubmittedRef(refId);
    toast.success('Support request prepared. You can also send directly by email below.');
  };
  const categoryLabels: Record<SupportCategory, string> = {
    google_workspace: 'Google Workspace OAuth / Picker Help',
    data_deletion: 'Account & Data Deletion Request',
    channels: 'Messaging & Phone Channel Setup',
    billing: 'Billing & Workspace Tokens',
    general: 'General Inquiry',
  };
  const mailtoSubject = encodeURIComponent(
    `[Zivofly Support] ${categoryLabels[category]}${submittedRef ? ` (${submittedRef})` : ''}`,
  );
  const mailtoBody = encodeURIComponent(
    `Name: ${name || 'Not provided'}\nEmail: ${email || 'Not provided'}\nTopic: ${categoryLabels[category]}\n\nDetails:\n${message}`,
  );
  return (
    <Div className="hero-glow min-h-[calc(100vh-4rem)] flex flex-col">
      <Div className="mx-auto w-full max-w-5xl px-6 py-12 sm:py-16 flex-1 space-y-10">
        <Div className="space-y-4">
          <Btn
            onPress={() => onNavigate('/')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <ZIcon as={ArrowLeft} className="size-3.5" />
            <T>Back to Zivofly Home</T>
          </Btn>

          <Div className="space-y-2">
            <Div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-[11px] font-semibold text-primary">
              <ZIcon as={LifeBuoy} className="size-3.5" />
              <T>Contact &amp; Support</T>
            </Div>
            <T className="font-display text-4xl sm:text-5xl font-normal tracking-tight text-foreground">
              How can we help?
            </T>
            <Div className="max-w-2xl text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Get help connecting messaging channels, configuring Google Workspace permissions, revoking resource
              access, or requesting workspace data deletion.
            </Div>
          </Div>
        </Div>

        <Div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Support Request Form */}
          <Div className="lg:col-span-7 surface-card p-6 sm:p-8 space-y-5">
            <Div className="space-y-1">
              <T className="text-lg font-semibold text-foreground">Submit a Support or Privacy Request</T>
              <T className="text-xs text-muted-foreground">
                No login required. Use this form for Google Workspace integration support, bug reports, or data deletion
                inquiries.
              </T>
            </Div>

            {submittedRef ? (
              <Div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 space-y-3">
                <Div className="flex items-start gap-2.5">
                  <ZIcon as={CheckCircle2} className="size-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <Div className="space-y-1">
                    <T className="text-sm font-semibold text-foreground">Request ready (Reference: {submittedRef})</T>
                    <T className="text-xs text-muted-foreground leading-relaxed">
                      Send your prepared inquiry directly via your email client to reach the Zivofly support team, or
                      edit your message below.
                    </T>
                  </Div>
                </Div>
                <Div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <Btn
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-95 transition-opacity"
                    onPress={() =>
                      openLink(
                        `mailto:${category === 'data_deletion' ? 'privacy@zivofly.app' : 'support@zivofly.app'}?subject=${mailtoSubject}&body=${mailtoBody}`,
                      )
                    }
                  >
                    <ZIcon as={Mail} className="size-3.5" />
                    <T>
                      Open in Email ({category === 'data_deletion' ? 'privacy@zivofly.app' : 'support@zivofly.app'})
                    </T>
                  </Btn>
                  <Btn
                    onPress={() => setSubmittedRef(null)}
                    className="rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground hover:bg-accent transition-colors cursor-pointer"
                  >
                    Edit Request
                  </Btn>
                </Div>
              </Div>
            ) : (
              <Div className="space-y-4">
                <Div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Div className="space-y-1.5">
                    <T className="text-xs font-semibold text-foreground">Your Name</T>
                    <Input
                      value={name}
                      onChangeText={(v: string) =>
                        ((e) => setName(e.target.value))({
                          target: {
                            value: v,
                          },
                        } as any)
                      }
                      placeholder="e.g. Jordan Taylor"
                      className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
                    />
                  </Div>
                  <Div className="space-y-1.5">
                    <T className="text-xs font-semibold text-foreground">Email Address</T>
                    <Input
                      value={email}
                      onChangeText={(v: string) =>
                        ((e) => setEmail(e.target.value))({
                          target: {
                            value: v,
                          },
                        } as any)
                      }
                      placeholder="you@company.com"
                      className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
                      keyboardType="email-address"
                      autoCapitalize="none"
                    />
                  </Div>
                </Div>

                <Div className="space-y-1.5">
                  <T className="text-xs font-semibold text-foreground">Topic</T>
                  <Select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as SupportCategory)}
                    className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-xs sm:text-sm text-foreground focus:border-primary focus:outline-none"
                  >
                    <Option value="google_workspace">Google Workspace OAuth / Picker Help</Option>
                    <Option value="data_deletion">Account &amp; Data Deletion Request</Option>
                    <Option value="channels">Messaging &amp; Phone Channel Setup</Option>
                    <Option value="billing">Billing &amp; Workspace Tokens</Option>
                    <Option value="general">General Inquiry</Option>
                  </Select>
                </Div>

                <Div className="space-y-1.5">
                  <T className="text-xs font-semibold text-foreground">Details</T>
                  <Input
                    rows={4}
                    value={message}
                    onChangeText={(v: string) =>
                      ((e) => setMessage(e.target.value))({
                        target: {
                          value: v,
                        },
                      } as any)
                    }
                    placeholder="Describe your question, workspace email, or data deletion request..."
                    className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none resize-y"
                    multiline
                  />
                </Div>

                <Btn
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs sm:text-sm font-semibold text-primary-foreground hover:opacity-95 transition-opacity cursor-pointer"
                  onPress={() =>
                    handleSubmit({
                      preventDefault: () => {},
                    } as any)
                  }
                >
                  <ZIcon as={Send} className="size-3.5" />
                  <T>Prepare Support Request</T>
                </Btn>
              </Div>
            )}
          </Div>

          {/* Right: Direct Contact & Google Self-Service Guides */}
          <Div className="lg:col-span-5 space-y-6">
            <Div className="surface-card p-6 space-y-4">
              <T className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Direct Contact</T>
              <Div className="space-y-3 text-xs">
                <Div className="rounded-xl border border-border bg-muted/25 p-3.5 space-y-1">
                  <Div className="font-semibold text-foreground">General &amp; Technical Support</Div>
                  <Btn
                    className="text-primary underline font-medium inline-flex items-center gap-1.5"
                    onPress={() => openLink('mailto:support@zivofly.app')}
                  >
                    <ZIcon as={Mail} className="size-3.5" />
                    <T>support@zivofly.app</T>
                  </Btn>
                </Div>
                <Div className="rounded-xl border border-border bg-muted/25 p-3.5 space-y-1">
                  <Div className="font-semibold text-foreground">Privacy &amp; Data Deletion Inquiries</Div>
                  <Btn
                    className="text-primary underline font-medium inline-flex items-center gap-1.5"
                    onPress={() => openLink('mailto:privacy@zivofly.app')}
                  >
                    <ZIcon as={Shield} className="size-3.5" />
                    <T>privacy@zivofly.app</T>
                  </Btn>
                </Div>
              </Div>
            </Div>

            <Div className="surface-card p-6 space-y-4">
              <T className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                Google Integration Self-Service
              </T>
              <Div className="space-y-3 text-xs text-muted-foreground leading-relaxed">
                <Div className="flex items-start gap-2.5">
                  <ZIcon as={Unplug} className="size-4 text-primary shrink-0 mt-0.5" />
                  <Div>
                    <T className="font-semibold text-foreground">Disconnect a Google Service or Remove Files</T>
                    <Div className="mt-0.5">
                      Inside your Agent &rarr; Tools &rarr; Google Workspace panel, remove individual Drive, Docs, or
                      Sheets files anytime or click <T className="font-semibold">Disconnect</T> on any individual
                      service.
                    </Div>
                  </Div>
                </Div>

                <Div className="flex items-start gap-2.5">
                  <ZIcon as={ExternalLink} className="size-4 text-primary shrink-0 mt-0.5" />
                  <Div>
                    <T className="font-semibold text-foreground">Revoke Access via Google Account</T>
                    <Div className="mt-0.5">
                      Manage third-party app permissions directly at{' '}
                      <Btn
                        className="text-primary underline"
                        onPress={() => openLink('https://myaccount.google.com/permissions')}
                      >
                        myaccount.google.com/permissions
                      </Btn>
                      .
                    </Div>
                  </Div>
                </Div>

                <Div className="flex items-start gap-2.5">
                  <ZIcon as={Trash2} className="size-4 text-primary shrink-0 mt-0.5" />
                  <Div>
                    <T className="font-semibold text-foreground">Delete Your Account &amp; Data</T>
                    <Div className="mt-0.5">
                      {user ? (
                        <>
                          Signed-in users can permanently delete their account and workspace data in{' '}
                          <Btn onPress={() => onNavigate('/profile')} className="text-primary underline cursor-pointer">
                            Account Profile
                          </Btn>
                          .
                        </>
                      ) : (
                        <>
                          Sign in and visit Account Profile &rarr; Delete Account, or submit a data deletion request
                          using the form on this page.
                        </>
                      )}
                    </Div>
                  </Div>
                </Div>
              </Div>
            </Div>
          </Div>
        </Div>
      </Div>
    </Div>
  );
};
