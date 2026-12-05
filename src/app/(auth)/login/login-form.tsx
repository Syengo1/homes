"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  requestPasswordResetAction,
  signInAdminAction,
  type AuthActionState,
} from "./actions";

interface LoginFormProps {
  nextPath: string;
  initialNotice?: string | null;
}

const INITIAL_STATE: AuthActionState = { status: "idle" };
const EASE = [0.22, 1, 0.36, 1] as const;

export function LoginForm({ nextPath, initialNotice }: LoginFormProps) {
  const [mode, setMode] = useState<"signin" | "reset">("signin");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [elapsedForState, setElapsedForState] = useState<{
    source: AuthActionState;
    elapsed: number;
  }>({ source: INITIAL_STATE, elapsed: 0 });

  const [loginState, loginAction, isLoggingIn] = useActionState(
    signInAdminAction,
    INITIAL_STATE
  );
  const [resetState, resetAction, isResetting] = useActionState(
    requestPasswordResetAction,
    INITIAL_STATE
  );

  const totalCooldown = loginState.retryAfterSeconds ?? 0;
  const elapsed =
    elapsedForState.source === loginState ? elapsedForState.elapsed : 0;
  const cooldown = Math.max(0, totalCooldown - elapsed);

  useEffect(() => {
    if (totalCooldown <= 0) return;

    const timer = window.setInterval(() => {
      setElapsedForState((prev) => {
        const nextElapsed = prev.source === loginState ? prev.elapsed + 1 : 1;
        if (nextElapsed >= totalCooldown) {
          window.clearInterval(timer);
        }
        return { source: loginState, elapsed: nextElapsed };
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [loginState, totalCooldown]);

  const handlePasswordKeyEvent = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof event.getModifierState === "function") {
      setCapsLockOn(event.getModifierState("CapsLock"));
    }
  };

  return (
    <div className="w-full max-w-md">
      <div className="mb-8 text-center">
        <p className="text-[10px] font-medium tracking-[0.28em] text-muted-foreground uppercase">
          Purity Homes
        </p>
        <div className="mx-auto my-3 flex items-center justify-center gap-3">
          <span className="h-px w-8 bg-border" />
          <span className="text-[10px] tracking-[0.24em] text-muted-foreground uppercase">
            Realtor Studio
          </span>
          <span className="h-px w-8 bg-border" />
        </div>
        <h1 className="font-display text-3xl font-medium text-foreground sm:text-4xl">
          {mode === "signin" ? "Private Access" : "Account Recovery"}
        </h1>
      </div>

      <div className="rounded-sm border border-border bg-card p-7 shadow-sm sm:p-9">
        {initialNotice && (
          <div
            role="status"
            className="mb-5 flex items-start gap-2.5 rounded-sm border border-border bg-muted/60 px-3.5 py-3 text-xs leading-relaxed text-foreground"
          >
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
            <span>{initialNotice}</span>
          </div>
        )}

        <AnimatePresence mode="wait">
          {mode === "signin" ? (
            <motion.form
              key="signin-form"
              action={loginAction}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: EASE }}
              className="space-y-5"
              noValidate
            >
              <input type="hidden" name="next" value={nextPath} />

              {/* Honeypot field: hidden from humans & screen readers */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="website">Website</label>
                <input
                  id="website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="login-email"
                  className="text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase"
                >
                  Email Address
                </Label>
                <Input
                  id="login-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="purity@purityhomes.com"
                  disabled={isLoggingIn || cooldown > 0}
                  className="h-11 rounded-sm"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label
                    htmlFor="login-password"
                    className="text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase"
                  >
                    Password
                  </Label>
                  <button
                    type="button"
                    onClick={() => setMode("reset")}
                    className="text-[11px] tracking-[0.08em] text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>

                <div className="relative">
                  <Input
                    id="login-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    disabled={isLoggingIn || cooldown > 0}
                    onKeyUp={handlePasswordKeyEvent}
                    onKeyDown={handlePasswordKeyEvent}
                    className="h-11 rounded-sm pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" strokeWidth={1.5} />
                    ) : (
                      <Eye className="size-4" strokeWidth={1.5} />
                    )}
                  </button>
                </div>

                {capsLockOn && (
                  <p className="text-[11px] text-muted-foreground">
                    Caps Lock is currently active.
                  </p>
                )}
              </div>

              {loginState.status === "error" && loginState.message && (
                <motion.div
                  role="alert"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-start gap-2.5 rounded-sm border border-destructive/40 bg-destructive/5 px-3.5 py-3 text-xs leading-relaxed text-destructive"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" strokeWidth={1.5} />
                  <span>
                    {loginState.message}
                    {cooldown > 0 ? ` (${cooldown}s remaining)` : ""}
                  </span>
                </motion.div>
              )}

              <Button
                type="submit"
                size="lg"
                disabled={isLoggingIn || cooldown > 0}
                className="h-11 w-full rounded-sm text-xs tracking-[0.18em] uppercase"
              >
                {isLoggingIn ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" strokeWidth={1.5} />
                    Verifying Access
                  </>
                ) : (
                  <>
                    <Lock className="mr-2 size-3.5" strokeWidth={1.5} />
                    Enter Studio
                  </>
                )}
              </Button>
            </motion.form>
          ) : (
            <motion.form
              key="reset-form"
              action={resetAction}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: EASE }}
              className="space-y-5"
              noValidate
            >
              <p className="text-xs leading-relaxed text-muted-foreground">
                Enter your studio email address and we will send a time-limited
                recovery link.
              </p>

              <div className="space-y-2">
                <Label
                  htmlFor="reset-email"
                  className="text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase"
                >
                  Administrator Email
                </Label>
                <Input
                  id="reset-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="purity@purityhomes.com"
                  disabled={isResetting}
                  className="h-11 rounded-sm"
                />
              </div>

              {resetState.status === "error" && resetState.message && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-sm border border-destructive/40 bg-destructive/5 px-3.5 py-3 text-xs text-destructive"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" strokeWidth={1.5} />
                  <span>{resetState.message}</span>
                </div>
              )}

              {resetState.status === "success" && resetState.message && (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-sm border border-border bg-muted/60 px-3.5 py-3 text-xs text-foreground"
                >
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0" strokeWidth={1.5} />
                  <span>{resetState.message}</span>
                </div>
              )}

              <Button
                type="submit"
                size="lg"
                disabled={isResetting}
                className="h-11 w-full rounded-sm text-xs tracking-[0.18em] uppercase"
              >
                {isResetting ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" strokeWidth={1.5} />
                    Sending Link
                  </>
                ) : (
                  <>
                    <KeyRound className="mr-2 size-3.5" strokeWidth={1.5} />
                    Send Recovery Link
                  </>
                )}
              </Button>

              <button
                type="button"
                onClick={() => setMode("signin")}
                className="flex w-full items-center justify-center gap-1.5 pt-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
              >
                <ArrowLeft className="size-3.5" strokeWidth={1.5} />
                Return to Sign In
              </button>
            </motion.form>
          )}
        </AnimatePresence>

        <Separator className="my-6" />

        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="size-3.5" strokeWidth={1.25} />
            Encrypted Session
          </span>
          <Link
            href="/"
            className="underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            Back to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}