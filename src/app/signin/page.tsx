'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import FloatingWhatsApp from '@/components/FloatingWhatsApp';
import OrderSuccessModal from '@/components/OrderSuccessModal';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { validateEmail } from '@/lib/validation';

export default function SignInPage() {
  const { user, signIn, signOut } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Forgot password flow
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSuccess, setForgotSuccess] = useState('');
  const [forgotError, setForgotError] = useState('');

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) {
      setErrorMsg(emailCheck.error || 'Please enter a valid email address.');
      return;
    }

    if (!password.trim()) {
      setErrorMsg('Password is required.');
      return;
    }

    setLoading(true);
    const res = await signIn(email.trim(), password);
    setLoading(false);

    if (res.success) {
      setSuccessMsg('Signed in successfully! Redirecting to store...');
      setTimeout(() => {
        router.push('/');
      }, 1000);
    } else {
      setErrorMsg(res.error || 'Invalid email or password.');
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    setForgotSuccess('');

    const check = validateEmail(forgotEmail);
    if (!check.valid) {
      setForgotError(check.error || 'Please enter a valid email address.');
      return;
    }

    setForgotLoading(true);
    try {
      const res = await fetch('/api/user/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        setForgotSuccess(data.message || 'Password reset link has been sent to your email.');
      } else {
        setForgotError(data.error || 'Failed to send password reset link.');
      }
    } catch {
      setForgotError('Network error. Please try again.');
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex flex-col bg-transparent text-[#f0f0f0] transition-colors relative z-10">
      <Navbar />

      <div className="flex-1 flex items-center justify-center px-4 py-12 sm:py-20">
        <div className="w-full max-w-md bg-[#111111] border border-white/10 rounded-3xl p-6 sm:p-9 shadow-2xl transition-all">
          
          {/* Back link */}
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#888888] hover:text-[#FFE600] dark:hover:text-[#FFE600] mb-6 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Store</span>
          </Link>

          {user ? (
            /* Already Logged In Card */
            <div className="text-center py-4 space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center justify-center mx-auto">
                <UserCheck className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-black text-[#f0f0f0]">
                You are currently signed in
              </h2>
              <div className="p-3.5 rounded-xl bg-[#111111] border border-white/10 text-xs">
                <p className="font-bold text-[#f0f0f0] text-sm">{user.name}</p>
                <p className="text-[#888888] font-mono mt-0.5">{user.email}</p>
              </div>

              <div className="pt-2 space-y-2">
                <Link
                  href="/"
                  className="w-full py-3 px-4 rounded-full bg-[#FFE600] hover:bg-[#E0CA00] text-black font-bold text-xs flex items-center justify-center transition shadow-lg shadow-[#FFE600]/25"
                >
                  Return to Store Home
                </Link>
                <button
                  type="button"
                  onClick={() => signOut()}
                  className="w-full py-2.5 text-xs font-bold text-[#888888] hover:text-red-500 transition cursor-pointer"
                >
                  Sign Out of Account
                </button>
              </div>
            </div>
          ) : showForgot ? (
            /* Forgot Password View */
            <div>
              <div className="text-center mb-6">
                <h2 className="text-xl sm:text-2xl font-black text-[#f0f0f0] tracking-tight">
                  Reset Password
                </h2>
                <p className="text-xs text-[#888888] mt-1.5">
                  Enter your registered email address to receive a secure password reset link.
                </p>
              </div>

              {forgotError && (
                <div className="mb-4 p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{forgotError}</span>
                </div>
              )}

              {forgotSuccess && (
                <div className="mb-4 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{forgotSuccess}</span>
                </div>
              )}

              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#f0f0f0]/85 mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#888888]" />
                    <input
                      type="email"
                      required
                      placeholder="e.g. yourname@gmail.com"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#1A1A1A] border border-white/10 text-xs text-[#f0f0f0] placeholder-[#9ca3af] focus:outline-none focus:border-[#FFE600] dark:focus:border-[#FFE600] transition"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="w-full py-3.5 rounded-full bg-[#FFE600] hover:bg-[#E0CA00] text-black font-black text-xs flex items-center justify-center gap-2 transition shadow-lg shadow-[#FFE600]/25 disabled:opacity-50 cursor-pointer active:scale-95"
                >
                  {forgotLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Sending Reset Link...</span>
                    </>
                  ) : (
                    <span>Send Reset Link</span>
                  )}
                </button>

                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => setShowForgot(false)}
                    className="text-xs font-bold text-[#FFE600] dark:text-[#FFE600] hover:underline cursor-pointer"
                  >
                    ← Back to Sign In
                  </button>
                </div>
              </form>
            </div>
          ) : (
            /* Sign In Form */
            <div>
              <div className="text-center mb-5">
                <div className="w-12 h-12 rounded-2xl bg-[#FFE600]/10 dark:bg-[#FFE600]/30 text-[#FFE600] dark:text-[#FFE600] border border-[#FFE600]/20 flex items-center justify-center mx-auto mb-3">
                  <LogIn className="w-6 h-6" />
                </div>
                <h1 className="text-2xl font-black text-[#f0f0f0] tracking-tight">
                  Welcome Back
                </h1>
                <p className="text-xs text-[#888888] mt-1">
                  Sign in to access your synchronized cart, orders &amp; saved details.
                </p>
              </div>

              {/* Tab Switcher: Sign In vs Sign Up */}
              <div className="flex rounded-2xl bg-[#1A1A1A] dark:bg-[#14141e] p-1 mb-6 border border-white/10">
                <div className="flex-1 py-2 text-center text-xs font-black rounded-xl bg-[#FFE600] text-black shadow-sm">
                  Sign In
                </div>
                <Link
                  href="/signup"
                  className="flex-1 py-2 text-center text-xs font-bold text-[#888888] hover:text-[#FFE600] dark:hover:text-white transition rounded-xl"
                >
                  Sign Up
                </Link>
              </div>

              {errorMsg && (
                <div className="mb-4 p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {successMsg && (
                <div className="mb-4 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              <form onSubmit={handleSignIn} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#f0f0f0]/85 mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#888888]" />
                    <input
                      type="email"
                      required
                      placeholder="e.g. yourname@gmail.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#1A1A1A] border border-white/10 text-xs text-[#f0f0f0] placeholder-[#9ca3af] focus:outline-none focus:border-[#FFE600] dark:focus:border-[#FFE600] transition"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-[#f0f0f0]/85">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowForgot(true)}
                      className="text-[11px] font-bold text-[#FFE600] dark:text-[#FFE600] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#888888]" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#1A1A1A] border border-white/10 text-xs text-[#f0f0f0] placeholder-[#9ca3af] focus:outline-none focus:border-[#FFE600] dark:focus:border-[#FFE600] transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#888888] hover:text-[#f0f0f0] dark:hover:text-white cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-full bg-[#FFE600] hover:bg-[#E0CA00] text-black font-black text-xs flex items-center justify-center gap-2 transition shadow-lg shadow-[#FFE600]/25 disabled:opacity-50 cursor-pointer active:scale-95"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Signing In...</span>
                    </>
                  ) : (
                    <span>Sign In to Account</span>
                  )}
                </button>
              </form>

              {/* Prominent Sign Up CTA Button */}
              <div className="mt-6 pt-5 border-t border-white/10 text-center space-y-3">
                <p className="text-xs font-semibold text-[#888888]">
                  Don&apos;t have an account yet?
                </p>
                <Link
                  href="/signup"
                  className="w-full py-3 px-4 rounded-full border-2 border-[#FFE600] dark:border-[#FFE600] text-[#FFE600] dark:text-[#FFE600] hover:bg-[#FFE600] hover:text-black dark:hover:bg-[#FFE600] dark:hover:text-black font-extrabold text-xs flex items-center justify-center gap-2 transition active:scale-95 shadow-sm"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Create Account / Sign Up</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>

      <Footer />
      <OrderSuccessModal />
      <FloatingWhatsApp />
    </main>
  );
}
