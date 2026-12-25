// Port of the website's src/pages/AuthPage.tsx (same text, same look).
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import Svg, { Path } from 'react-native-svg';
import { toast } from 'sonner-native';
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2 } from 'lucide-react-native';
import { apiFetch } from '@/shared/lib/api';
import { supabase } from '@/shared/lib/supabaseClient';
import { useApp } from '@/lib/appState';
import { openWebsite } from '@/lib/website';
import { Btn, Div, Icon, Input, Page, T } from '@/components/web';

WebBrowser.maybeCompleteAuthSession();

export default function AuthPage() {
  const { setUser, loadData } = useApp();
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot_password'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resetEmailSent, setResetEmailSent] = useState(false);

  const handleSubmit = async () => {
    setLoading(true);
    setErrorMessage(null);

    if (mode === 'forgot_password') {
      try {
        if (!email.trim()) {
          setErrorMessage('Please enter your email address.');
          setLoading(false);
          return;
        }
        const { error } = await supabase!.auth.resetPasswordForEmail(email.trim(), {
          // The reset page is on the website.
          redirectTo: 'https://zivofly.app/reset-password',
        });
        if (error) {
          setErrorMessage(error.message);
          toast.error(error.message);
          setLoading(false);
          return;
        }
        setResetEmailSent(true);
        toast.success('Password reset instructions sent to your email.');
      } catch (err: any) {
        setErrorMessage(err?.message || 'Failed to send reset link.');
        toast.error('Failed to send reset link.');
      } finally {
        setLoading(false);
      }
      return;
    }

    try {
      const endpoint = mode === 'signup' ? '/api/auth/register' : '/api/auth/login';
      const res = await apiFetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password,
          name: name.trim(),
          businessName: '',
          emailRedirectTo: 'https://zivofly.app/dashboard',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.user) {
        if (data.token) localStorage.setItem('zivofly_token', data.token);
        if (data.needsEmailConfirmation) {
          toast.success('Account created! Please check your email inbox to confirm your account, then sign in.', { duration: 7000 });
          setMode('signin');
          setErrorMessage(null);
        } else {
          setUser(data.user);
          toast.success(mode === 'signup' ? 'Account created successfully!' : 'Welcome back!');
          void loadData({ showLoading: false });
        }
      } else {
        const errText = data.error || (mode === 'signup' ? 'Registration failed' : 'Invalid email or password');
        setErrorMessage(errText);
        toast.error(errText);
      }
    } catch (err: any) {
      const msg = err?.message || 'Authentication error. Please check your credentials or network connection.';
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  // Google sign-in opens the phone's secure browser, then comes back to the app.
  const handleGoogleSignIn = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const redirectTo = Linking.createURL('auth-callback');
      const { data, error } = await supabase!.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo, skipBrowserRedirect: true },
      });
      if (error || !data?.url) throw error || new Error('Google sign in failed');
      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (result.type === 'success') {
        const code = new URL(result.url).searchParams.get('code');
        if (code) {
          const { error: exErr } = await supabase!.auth.exchangeCodeForSession(code);
          if (exErr) throw exErr;
          toast.success('Welcome back!');
          await loadData({ showLoading: false });
        }
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Google sign in failed');
      toast.error('Google sign in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView className="flex-1 bg-background" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Page contentClassName="flex-grow justify-center px-4 py-12">
        <Div className="w-full max-w-md self-center">
          <T className="font-display text-2xl font-normal text-foreground">Zivofly</T>

          <Div className="surface-card mt-6 p-6 rounded-2xl">
            {mode === 'forgot_password' ? (
              <Div>
                <Btn
                  onPress={() => {
                    setMode('signin');
                    setResetEmailSent(false);
                    setErrorMessage(null);
                  }}
                  className="mb-4 flex items-center gap-1.5 text-xs text-muted-foreground"
                >
                  <Icon as={ArrowLeft} className="size-3.5" />
                  <T>Back to sign in</T>
                </Btn>
                <T className="text-2xl font-medium tracking-tight text-foreground">Reset your password</T>
                <T className="mt-1.5 text-xs text-muted-foreground">
                  Enter your account email to receive a password reset link.
                </T>
              </Div>
            ) : (
              <Div>
                <T className="text-3xl font-medium tracking-tight text-foreground">
                  {mode === 'signin' ? 'Welcome back' : 'Create your account'}
                </T>
                <T className="mt-2 text-sm text-muted-foreground">
                  {mode === 'signin'
                    ? 'Sign in to manage your agents and customer conversations.'
                    : 'Start automating your customer conversations with autonomous AI agents.'}
                </T>
              </Div>
            )}

            {errorMessage && (
              <Div className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive flex items-start gap-2">
                <Icon as={AlertCircle} className="size-4 mt-0.5" />
                <T className="flex-1">{errorMessage}</T>
              </Div>
            )}

            {resetEmailSent && (
              <Div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300 flex items-start gap-2">
                <Icon as={CheckCircle2} className="size-4 mt-0.5" />
                <T className="flex-1">Check your inbox for password reset instructions.</T>
              </Div>
            )}

            {mode !== 'forgot_password' && (
              <>
                <Btn
                  onPress={handleGoogleSignIn}
                  disabled={loading}
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-background py-2.5 text-sm font-medium text-foreground disabled:opacity-50"
                >
                  <Svg width={16} height={16} viewBox="0 0 24 24">
                    <Path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <Path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <Path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                    <Path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                  </Svg>
                  <T>Continue with Google</T>
                </Btn>

                <Div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
                  <Div className="h-px flex-1 bg-border" />
                  <T>or</T>
                  <Div className="h-px flex-1 bg-border" />
                </Div>
              </>
            )}

            <Div className="gap-4">
              {mode === 'signup' && (
                <Div className="gap-1.5">
                  <T className="text-xs font-medium text-foreground">Full name</T>
                  <Input
                    value={name}
                    onChangeText={setName}
                    placeholder="e.g. Alex Morgan"
                    autoComplete="name"
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </Div>
              )}

              <Div className="gap-1.5">
                <T className="text-xs font-medium text-foreground">Email</T>
                <Input
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                />
              </Div>

              {mode !== 'forgot_password' && (
                <Div className="gap-1.5">
                  <T className="text-xs font-medium text-foreground">Password</T>
                  <Input
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                    autoComplete="password"
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                  />
                  {mode === 'signin' && (
                    <Div className="flex justify-end pt-1">
                      <Btn
                        onPress={() => {
                          setMode('forgot_password');
                          setErrorMessage(null);
                        }}
                      >
                        <T className="text-xs text-muted-foreground">Forgot password?</T>
                      </Btn>
                    </Div>
                  )}
                </Div>
              )}

              <Btn
                onPress={handleSubmit}
                disabled={loading}
                className="mt-2 w-full rounded-xl bg-primary py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading && <Icon as={Loader2} className="size-4 animate-spin" />}
                <T>
                  {loading
                    ? 'Please wait…'
                    : mode === 'signin'
                    ? 'Sign in'
                    : mode === 'signup'
                    ? 'Create account'
                    : 'Send reset instructions'}
                </T>
              </Btn>
            </Div>

            {mode !== 'forgot_password' && (
              <Btn
                onPress={() => {
                  setMode(mode === 'signin' ? 'signup' : 'signin');
                  setErrorMessage(null);
                }}
                className="mt-5 w-full"
              >
                <T className="text-center text-xs text-muted-foreground">
                  {mode === 'signin' ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
                </T>
              </Btn>
            )}
          </Div>

          <Div className="mt-6 flex items-center justify-center gap-4 text-[11px] text-muted-foreground flex-wrap">
            <Btn onPress={() => openWebsite('/privacy')}><T>Privacy Policy</T></Btn>
            <T>·</T>
            <Btn onPress={() => openWebsite('/terms')}><T>Terms of Service</T></Btn>
            <T>·</T>
            <Btn onPress={() => openWebsite('/support')}><T>Support</T></Btn>
          </Div>
        </Div>
      </Page>
    </KeyboardAvoidingView>
  );
}
