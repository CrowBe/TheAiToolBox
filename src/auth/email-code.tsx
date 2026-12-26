"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FocusEvent, type FormEvent, type InvalidEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth, useSignIn, useSignUp } from "@clerk/nextjs";
import {
  SESSION_TASK_MESSAGE,
  beginEmailCode,
  messageForClerkError,
  resendCooldownSeconds,
  resendEmailCode,
  resetEmailCode,
  verifyEmailCode,
  type EmailCodeClerk,
  type FlowMode,
  type FlowResult,
} from "./email-code-flow";
import { safeNextPath } from "./next-path";

export function EmailCodeSignIn() {
  const router = useRouter();
  const params = useSearchParams();
  const nextPath = safeNextPath(params.get("next"));
  const { isLoaded, isSignedIn } = useAuth();
  const { signIn, fetchStatus: signInStatus } = useSignIn();
  const { signUp, fetchStatus: signUpStatus } = useSignUp();
  const codeInputRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [mode, setMode] = useState<FlowMode>("sign-in");
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"error" | "status">("error");
  const [pending, setPending] = useState(false);
  const [sentAt, setSentAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const busy = pending || signInStatus === "fetching" || signUpStatus === "fetching";
  const waitSeconds = sentAt === null ? 0 : resendCooldownSeconds(sentAt, now);
  const emailInvalid = emailError !== "";

  useEffect(() => {
    if (isLoaded && isSignedIn) router.replace(nextPath);
  }, [isLoaded, isSignedIn, nextPath, router]);

  useEffect(() => {
    if (step === "code") codeInputRef.current?.focus();
  }, [step]);

  useEffect(() => {
    if (sentAt === null) return;
    const id = window.setInterval(() => {
      const next = Date.now();
      setNow(next);
      if (resendCooldownSeconds(sentAt, next) === 0) window.clearInterval(id);
    }, 1000);
    return () => window.clearInterval(id);
  }, [sentAt]);

  function clerk(): EmailCodeClerk {
    return {
      signIn: {
        create: (input) => signIn.create(input),
        emailCode: {
          sendCode: (input) => signIn.emailCode.sendCode(input?.emailAddress ? { emailAddress: input.emailAddress } : {}),
          verifyCode: (input) => signIn.emailCode.verifyCode(input),
        },
        get status() {
          return signIn.status;
        },
        get isTransferable() {
          return signIn.isTransferable;
        },
        reset: () => signIn.reset(),
      },
      signUp: {
        create: (input) => signUp.create(input),
        verifications: {
          sendEmailCode: () => signUp.verifications.sendEmailCode(),
          verifyEmailCode: (input) => signUp.verifications.verifyEmailCode(input),
        },
        get status() {
          return signUp.status;
        },
        get missingFields() {
          return signUp.missingFields;
        },
        get unverifiedFields() {
          return signUp.unverifiedFields;
        },
        reset: () => signUp.reset(),
      },
    };
  }

  function showMessage(text: string, tone: "error" | "status" = "error") {
    setMessageTone(tone);
    setMessage(text);
  }

  function handleEmailChange(event: ChangeEvent<HTMLInputElement>) {
    setEmail(event.target.value);
    if (emailError && event.target.validity.valid) setEmailError("");
  }

  function handleEmailBlur(event: FocusEvent<HTMLInputElement>) {
    const input = event.target;
    if (!input.value.trim()) {
      setEmailError("");
      return;
    }
    setEmailError(input.validity.valid ? "" : "Enter a valid email address.");
  }

  function handleEmailInvalid(event: InvalidEvent<HTMLInputElement>) {
    event.preventDefault();
    const input = event.currentTarget;
    setEmailError(input.value.trim() ? "Enter a valid email address." : "Enter an email address.");
    input.focus();
  }

  function markSent() {
    const time = Date.now();
    setSentAt(time);
    setNow(time);
  }

  function go(session: { currentTask?: unknown } | null | undefined, decorateUrl: (url: string) => string) {
    if (session?.currentTask) {
      showMessage(SESSION_TASK_MESSAGE, "error");
      return;
    }
    const destination = decorateUrl(nextPath);
    if (destination.startsWith("http")) {
      window.location.assign(destination);
      return;
    }
    router.push(destination);
    router.refresh();
  }

  async function activate(nextMode: FlowMode) {
    const finalized =
      nextMode === "sign-up"
        ? await signUp.finalize({
            navigate: ({ session, decorateUrl }) => go(session, decorateUrl),
          })
        : await signIn.finalize({
            navigate: ({ session, decorateUrl }) => go(session, decorateUrl),
          });
    if (finalized.error) showMessage(messageForClerkError(finalized.error), "error");
  }

  async function apply(result: FlowResult) {
    if (result.step === "signed-in") {
      router.replace(nextPath);
      return;
    }
    if (result.step === "activate") {
      setMode(result.mode);
      await activate(result.mode);
      return;
    }
    if (result.step === "code") {
      setMode(result.mode);
      setStep("code");
      showMessage(result.message, "error");
      return;
    }
    setStep("email");
    showMessage(result.message, "error");
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    setEmailError("");
    try {
      const result = await beginEmailCode(clerk(), email);
      if (result.step === "code") {
        setCode("");
        markSent();
      }
      await apply(result);
    } finally {
      setPending(false);
    }
  }

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    try {
      await apply(await verifyEmailCode(clerk(), mode, code));
    } finally {
      setPending(false);
    }
  }

  async function resend() {
    if (busy || waitSeconds > 0) return;
    setPending(true);
    setMessage("");
    try {
      const sent = await resendEmailCode(clerk(), mode, email);
      if (sent.ok) {
        markSent();
        showMessage(sent.message || "We sent a new code to your email.", "status");
      } else {
        showMessage(sent.message, "error");
      }
    } finally {
      setPending(false);
    }
  }

  async function startOver() {
    setPending(true);
    try {
      await resetEmailCode(clerk());
    } finally {
      setPending(false);
    }
    setStep("email");
    setEmailError("");
    setCode("");
    setMessage("");
    setSentAt(null);
  }

  if (!isLoaded) return <p className="text-muted">Loading sign-in…</p>;
  if (isSignedIn) return <p className="text-muted">You&apos;re signed in. Taking you back…</p>;

  return (
    <section className="mx-auto max-w-md">
      <h1 className="font-display text-4xl tracking-tight">Sign in</h1>
      <p className="mt-3 text-muted">We&apos;ll email you a one-time code. No password.</p>
      {step === "email" ? (
        <form className="mt-8 space-y-4" onSubmit={(event) => void send(event)}>
          <label className="block text-sm font-semibold" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="username"
            spellCheck={false}
            enterKeyHint="next"
            required
            aria-invalid={emailInvalid}
            aria-describedby={emailInvalid ? "email-error" : undefined}
            value={email}
            onChange={handleEmailChange}
            onBlur={handleEmailBlur}
            onInvalid={handleEmailInvalid}
            className="w-full rounded-xl border border-control-border bg-elev px-4 py-3 text-base"
          />
          {emailInvalid ? (
            <p id="email-error" className="text-sm text-danger">
              {emailError}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={busy}
            className="min-h-11 rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-accent-ink transition-colors duration-150 disabled:opacity-60"
          >
            Email me a code
          </button>
        </form>
      ) : (
        <form className="mt-8 space-y-4" onSubmit={(event) => void verify(event)}>
          <p className="text-sm text-muted">
            Enter the code sent to <span className="text-ink">{email}</span>.
          </p>
          <label className="block text-sm font-semibold" htmlFor="code">
            Email code
          </label>
          <input
            ref={codeInputRef}
            id="code"
            name="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            spellCheck={false}
            enterKeyHint="done"
            required
            value={code}
            onChange={(event) => setCode(event.target.value)}
            className="w-full rounded-xl border border-control-border bg-elev px-4 py-3 text-base tracking-widest"
          />
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={busy}
              className="min-h-11 rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-accent-ink transition-colors duration-150 disabled:opacity-60"
            >
              Sign in
            </button>
            <button
              type="button"
              disabled={busy || waitSeconds > 0}
              className="min-h-11 px-2 py-2.5 text-sm text-accent underline-offset-2 transition-colors duration-150 hover:underline disabled:opacity-60 disabled:no-underline"
              onClick={() => void resend()}
            >
              {waitSeconds > 0 ? `Send a new code in ${waitSeconds}s` : "Send a new code"}
            </button>
            <button
              type="button"
              className="min-h-11 px-2 py-2.5 text-sm text-muted underline-offset-2 transition-colors duration-150 hover:underline"
              onClick={() => void startOver()}
            >
              Use a different email
            </button>
          </div>
        </form>
      )}
      {message ? (
        messageTone === "status" ? (
          <p role="status" aria-live="polite" className="mt-4 text-sm text-muted">
            {message}
          </p>
        ) : (
          <p role="alert" className="mt-4 text-sm text-danger">
            {message}
          </p>
        )
      ) : null}
      <div id="clerk-captcha" />
    </section>
  );
}
