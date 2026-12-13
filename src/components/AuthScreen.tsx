import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Baby,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Moon,
  Sparkles,
  Sun,
  User,
  UserCheck,
} from 'lucide-react';
import type { AppExperienceMode, Lang, ThemeMode } from '../types/islam01';
import { MasjidBrandLogo } from './IconGlyph';

interface AuthScreenProps {
  lang: Lang;
  themeMode: ThemeMode;
  canGoBack: boolean;
  authLoading: boolean;
  emailPasswordDisabledNotice: boolean;
  onBack?: () => void;
  onSetLang: (l: Lang) => void;
  onToggleTheme: () => void;
  onSignInEmail: (email: string, password: string) => Promise<void>;
  onSignUpEmail: (displayName: string, email: string, password: string) => Promise<unknown>;
  onSignInGoogle: () => Promise<void>;
  onResetPassword: (email: string) => Promise<void>;
  onEnterGuest: (mode: AppExperienceMode) => void;
  onToast: (msg: string) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  lang,
  themeMode,
  canGoBack,
  authLoading,
  emailPasswordDisabledNotice,
  onBack,
  onSetLang,
  onToggleTheme,
  onSignInEmail,
  onSignUpEmail,
  onSignInGoogle,
  onResetPassword,
  onEnterGuest,
  onToast,
}) => {
  const [authTab, setAuthTab] = useState<'login' | 'signup'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMsg(lang === 'ur' ? 'درست ای میل درج کریں۔' : 'Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg(
        lang === 'ur'
          ? 'پاس ورڈ کم از کم ۶ حروف کا ہونا چاہیے۔'
          : 'Password must be at least 6 characters.'
      );
      return;
    }

    if (authTab === 'signup') {
      if (!displayName.trim()) {
        setErrorMsg(lang === 'ur' ? 'اپنا نام درج کریں۔' : 'Please enter your name.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg(
          lang === 'ur' ? 'دونوں پاس ورڈ ایک جیسے نہیں ہیں۔' : 'Passwords do not match.'
        );
        return;
      }
      try {
        await onSignUpEmail(displayName, trimmedEmail, password);
        onToast(
          lang === 'ur'
            ? 'اکاؤنٹ بن گیا! تصدیقی ای میل بھیج دی گئی ہے۔'
            : 'Account created! Verification email sent.'
        );
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Sign up failed.');
      }
    } else {
      try {
        await onSignInEmail(trimmedEmail, password);
        onToast(lang === 'ur' ? 'خوش آمدید!' : 'Welcome back!');
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Login failed.');
      }
    }
  };

  const handleGoogle = async () => {
    setErrorMsg('');
    setInfoMsg('');
    try {
      await onSignInGoogle();
      onToast(lang === 'ur' ? 'گوگل لاگ ان مکمل ہو گیا' : 'Signed in with Google');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Google sign-in failed.');
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg('');
    setInfoMsg('');
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMsg(
        lang === 'ur'
          ? 'پاس ورڈ ری سیٹ کرنے کے لیے پہلے اوپر ای میل لکھیں۔'
          : 'Enter your email address above first to reset your password.'
      );
      return;
    }
    try {
      await onResetPassword(trimmedEmail);
      setInfoMsg(
        lang === 'ur'
          ? 'پاس ورڈ ری سیٹ لنک آپ کی ای میل پر بھیج دیا گیا ہے۔'
          : 'Password reset link sent to your email.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not send reset email.');
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--tx)] flex flex-col">
      {/* Top Bar */}
      <div className="max-w-xl w-full mx-auto px-4 pt-4 flex items-center justify-between gap-3">
        <div>
          {canGoBack && onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[var(--bd)] bg-[var(--card)] text-sm font-semibold min-h-[44px] whitespace-nowrap"
            >
              {lang === 'ur' ? (
                <ArrowRight className="w-4 h-4" />
              ) : (
                <ArrowLeft className="w-4 h-4" />
              )}
              {lang === 'ur' ? 'واپس' : 'Back'}
            </button>
          ) : (
            <div className="flex items-center gap-2.5">
              <MasjidBrandLogo className="w-10 h-10 rounded-xl border border-[var(--bd)] shadow-sm" />
              <span className="font-display text-2xl font-bold text-[var(--pri)]">Islam01</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div
            className="inline-flex items-center p-0.5 rounded-full border border-[var(--bd)] bg-[var(--card)]"
            dir="ltr"
          >
            <button
              type="button"
              onClick={() => onSetLang('ur')}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors min-h-[34px] whitespace-nowrap ${
                lang === 'ur'
                  ? 'bg-[var(--pri)] text-[var(--on)]'
                  : 'text-[var(--mut)] hover:text-[var(--tx)]'
              }`}
            >
              اردو
            </button>
            <button
              type="button"
              onClick={() => onSetLang('en')}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors min-h-[34px] whitespace-nowrap ${
                lang === 'en'
                  ? 'bg-[var(--pri)] text-[var(--on)]'
                  : 'text-[var(--mut)] hover:text-[var(--tx)]'
              }`}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            className="w-10 h-10 rounded-full border border-[var(--bd)] bg-[var(--card)] flex items-center justify-center text-[var(--tx)]"
            aria-label="Toggle theme"
          >
            {themeMode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Center Content */}
      <div className="flex-1 flex items-center justify-center px-4 py-6">
        <div className="w-full max-w-xl space-y-5">
          {/* Hero Greeting */}
          <div
            className="hero-pattern rounded-3xl p-6 text-white shadow-lg"
            style={{ background: 'linear-gradient(135deg, var(--g1), var(--g2))' }}
          >
            <div className="flex items-center gap-3.5 mb-2">
              <MasjidBrandLogo className="w-16 h-16 rounded-2xl ring-2 ring-white/40 shadow-md" />
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold leading-tight">
                  {lang === 'ur' ? 'Islam01 میں خوش آمدید' : 'Welcome to Islam01'}
                </h1>
                <p className="text-xs sm:text-sm text-white/85">
                  {lang === 'ur'
                    ? 'قرآن، حدیث، نماز کے اوقات، مہمان موڈ اور بچوں کا نورانی قاعدہ'
                    : 'Quran, Hadith, Prayer Times, Guest Mode & Kids Noorani Qaida'}
                </p>
              </div>
            </div>
          </div>

          {/* Auth Card: Login / Sign Up */}
          <div className="rounded-3xl border border-[var(--bd)] bg-[var(--card)] p-5 sm:p-6 shadow-sm space-y-4">
            {/* Tabs: Login | Sign Up */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl border border-[var(--bd)] bg-[var(--bg)]">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('login');
                  setErrorMsg('');
                  setInfoMsg('');
                }}
                className={`py-2.5 rounded-xl text-sm font-bold transition-colors min-h-[44px] whitespace-nowrap ${
                  authTab === 'login'
                    ? 'bg-[var(--pri)] text-[var(--on)] shadow-sm'
                    : 'text-[var(--mut)] hover:text-[var(--tx)]'
                }`}
              >
                {lang === 'ur' ? 'لاگ ان' : 'Login'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('signup');
                  setErrorMsg('');
                  setInfoMsg('');
                }}
                className={`py-2.5 rounded-xl text-sm font-bold transition-colors min-h-[44px] whitespace-nowrap ${
                  authTab === 'signup'
                    ? 'bg-[var(--pri)] text-[var(--on)] shadow-sm'
                    : 'text-[var(--mut)] hover:text-[var(--tx)]'
                }`}
              >
                {lang === 'ur' ? 'نیا اکاؤنٹ (Sign Up)' : 'Sign Up'}
              </button>
            </div>

            {errorMsg && (
              <div className="rounded-2xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-xs sm:text-sm text-red-700 dark:text-red-300 leading-relaxed">
                {errorMsg}
              </div>
            )}

            {emailPasswordDisabledNotice && (
              <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-[var(--tx)] space-y-1.5">
                <p className="font-bold">
                  {lang === 'ur'
                    ? 'Firebase Console میں Email/Password فعال کرنے کا طریقہ:'
                    : 'How to enable Email/Password Sign-In in Firebase Console:'}
                </p>
                <ol className="list-decimal ps-5 space-y-0.5 text-[var(--mut)]">
                  <li>
                    {lang === 'ur'
                      ? 'Firebase Console → Authentication → Sign-in method کھولیں'
                      : 'Open Firebase Console → Authentication → Sign-in method'}
                  </li>
                  <li>
                    {lang === 'ur'
                      ? 'Add new provider پر کلک کریں اور Email/Password کو Enable کریں'
                      : 'Click Add new provider and enable Email/Password'}
                  </li>
                  <li>
                    {lang === 'ur'
                      ? 'اس وقت تک آپ نیچے Google لاگ ان، مہمان موڈ یا بچوں کا موڈ فوراً استعمال کر سکتے ہیں'
                      : 'Meanwhile, Google Sign-In, Guest Mode, and Kids Mode work immediately below.'}
                  </li>
                </ol>
              </div>
            )}

            {infoMsg && (
              <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs sm:text-sm text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{infoMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {authTab === 'signup' && (
                <div>
                  <label className="block text-xs font-semibold text-[var(--mut)] mb-1">
                    {lang === 'ur' ? 'پورا نام' : 'Full Name'}
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[var(--mut)] absolute top-1/2 -translate-y-1/2 start-3.5" />
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      maxLength={80}
                      placeholder={lang === 'ur' ? 'مثلاً: احمد رضا' : 'e.g. Ahmad Raza'}
                      className="w-full ps-10 pe-3.5 py-2.5 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-sm text-[var(--tx)] min-h-[46px] focus:outline-none focus:border-[var(--pri)]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[var(--mut)] mb-1">
                  {lang === 'ur' ? 'ای میل ایڈریس' : 'Email Address'}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[var(--mut)] absolute top-1/2 -translate-y-1/2 start-3.5" />
                  <input
                    type="email"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full ps-10 pe-3.5 py-2.5 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-sm text-[var(--tx)] min-h-[46px] focus:outline-none focus:border-[var(--pri)]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-[var(--mut)]">
                    {lang === 'ur' ? 'پاس ورڈ' : 'Password'}
                  </label>
                  {authTab === 'login' && (
                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      className="text-xs font-semibold text-[var(--pri)] hover:underline"
                    >
                      {lang === 'ur' ? 'پاس ورڈ بھول گئے؟' : 'Forgot password?'}
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[var(--mut)] absolute top-1/2 -translate-y-1/2 start-3.5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full ps-10 pe-11 py-2.5 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-sm text-[var(--tx)] min-h-[46px] focus:outline-none focus:border-[var(--pri)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute top-1/2 -translate-y-1/2 end-2 w-9 h-9 flex items-center justify-center text-[var(--mut)] hover:text-[var(--tx)]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {authTab === 'signup' && (
                <div>
                  <label className="block text-xs font-semibold text-[var(--mut)] mb-1">
                    {lang === 'ur' ? 'پاس ورڈ کی تصدیق' : 'Confirm Password'}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[var(--mut)] absolute top-1/2 -translate-y-1/2 start-3.5" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      dir="ltr"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full ps-10 pe-3.5 py-2.5 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-sm text-[var(--tx)] min-h-[46px] focus:outline-none focus:border-[var(--pri)]"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full rounded-2xl py-3 px-4 text-sm font-bold text-white min-h-[48px] shadow-md disabled:opacity-60 transition-opacity"
                style={{ background: 'linear-gradient(135deg, var(--pri), var(--g2))' }}
              >
                {authLoading
                  ? lang === 'ur'
                    ? 'براہ کرم انتظار کریں...'
                    : 'Please wait...'
                  : authTab === 'login'
                    ? lang === 'ur'
                      ? 'لاگ ان کریں'
                      : 'Login to Islam01'
                    : lang === 'ur'
                      ? 'اکاؤنٹ بنائیں'
                      : 'Create Account'}
              </button>
            </form>

            {/* Divider */}
            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-[var(--bd)]" />
              <span className="text-xs font-medium text-[var(--mut)]">
                {lang === 'ur' ? 'یا' : 'OR'}
              </span>
              <div className="h-px flex-1 bg-[var(--bd)]" />
            </div>

            {/* Google Sign-In */}
            <button
              type="button"
              disabled={authLoading}
              onClick={handleGoogle}
              className="w-full flex items-center justify-center gap-2.5 rounded-2xl border border-[var(--bd)] bg-[var(--bg)] hover:border-[var(--pri)] py-3 px-4 text-sm font-bold text-[var(--tx)] min-h-[48px] transition-colors disabled:opacity-60"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span className="whitespace-nowrap">
                {lang === 'ur' ? 'Google کے ساتھ جاری رکھیں' : 'Continue with Google'}
              </span>
            </button>
          </div>

          {/* Quick Entry Modes: Guest Mode & Kids Mode */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onEnterGuest('standard')}
              className="rounded-3xl border border-[var(--bd)] bg-[var(--card)] p-4 text-start hover:border-[var(--pri)] transition-all flex items-center gap-3.5 min-h-[82px]"
            >
              <span className="w-12 h-12 rounded-2xl bg-[color-mix(in_srgb,var(--pri)_14%,transparent)] text-[var(--pri)] flex items-center justify-center shrink-0">
                <UserCheck className="w-6 h-6" />
              </span>
              <div className="min-w-0">
                <div className="font-bold text-sm text-[var(--tx)]">
                  {lang === 'ur' ? 'مہمان موڈ (Guest Mode)' : 'Continue as Guest'}
                </div>
                <div className="text-xs text-[var(--mut)] mt-0.5 leading-snug">
                  {lang === 'ur'
                    ? 'بغیر لاگ ان کے مکمل ایپ استعمال کریں'
                    : 'Use all features right away without signing in'}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onEnterGuest('kids')}
              className="rounded-3xl border border-[var(--acc)]/50 bg-[var(--card)] p-4 text-start hover:border-[var(--acc)] transition-all flex items-center gap-3.5 min-h-[82px]"
            >
              <span className="w-12 h-12 rounded-2xl bg-[color-mix(in_srgb,var(--acc)_18%,transparent)] text-[var(--acc)] flex items-center justify-center shrink-0">
                <Baby className="w-6 h-6" />
              </span>
              <div className="min-w-0">
                <div className="font-bold text-sm text-[var(--tx)] flex items-center gap-1.5">
                  <span>{lang === 'ur' ? 'بچوں کا موڈ (Kids Mode)' : 'Enter Kids Mode'}</span>
                  <Sparkles className="w-3.5 h-3.5 text-[var(--acc)] shrink-0" />
                </div>
                <div className="text-xs text-[var(--mut)] mt-0.5 leading-snug">
                  {lang === 'ur'
                    ? 'نورانی قاعدہ، بچوں کی دعائیں اور آسان نماز'
                    : 'Noorani Qaida, Kids Duas, Asan Namaz & Practice'}
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
