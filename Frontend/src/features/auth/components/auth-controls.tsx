"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { supabase } from "@/shared/lib/supabase/client";
import styles from "./auth-controls.module.css";

type AuthMode = "Login" | "Signin";
type AuthResult = { kind: "error" | "success" | "info"; title: string; message: string };
type SigninFields = { username: string; email: string; password: string; confirmPassword: string };

function getAuthErrorMessage(error: unknown): string {
  if (typeof error === "string" && error.trim()) return error.trim();
  if (!error || typeof error !== "object") return "The request could not be completed. Check Supabase Auth Logs for details.";

  const value = error as Record<string, unknown>;
  const usefulText = (candidate: unknown): candidate is string =>
    typeof candidate === "string" && candidate.trim().length > 0 && candidate.trim() !== "{}" && candidate.trim() !== "[object Object]";
  for (const key of ["message", "msg", "error_description", "error"]) {
    const candidate = value[key];
    if (usefulText(candidate)) return candidate.trim();
    if (candidate && typeof candidate === "object") {
      const nested = candidate as Record<string, unknown>;
      for (const nestedKey of ["message", "msg", "error_description", "error"]) {
        if (usefulText(nested[nestedKey])) {
          return (nested[nestedKey] as string).trim();
        }
      }
    }
  }

  if (typeof value.code === "string" && value.code.trim()) return `Request failed (code: ${value.code.trim()}). Check Supabase Auth Logs.`;
  const status = typeof value.status === "number" ? value.status : typeof value.statusCode === "number" ? value.statusCode : null;
  const statusHint = status === null ? "" : ` (HTTP ${status})`;
  return `Supabase returned an empty error response${statusHint}. The page cannot identify the cause from this response. Open Supabase Dashboard → Logs → Auth Logs and inspect the failed signup at this time.`;
}

function getSignupErrorGuidance(errorMessage: string): string {
  const normalized = errorMessage.toLowerCase();
  if (/smtp|535|authentication failed|username and password not accepted|invalid login/.test(normalized)) {
    return "Gmail rejected the SMTP sign-in. Check that the SMTP username is the full Gmail address and the saved password is a Google App Password. Then check Supabase Authentication → Logs for the SMTP response.";
  }
  if (/timeout|timed out|deadline exceeded|connection refused|could not connect/.test(normalized)) {
    return "Supabase could not connect to the SMTP server in time. Check the SMTP host and port, then review Supabase Authentication → Logs.";
  }
  if (/rate limit|too many requests/.test(normalized)) {
    return "The email sending limit was reached. Wait for the limit window to reset, or review the Auth rate limit settings.";
  }
  if (/database error creating new user|database error/.test(normalized)) {
    return "The account request reached the database but a database rule or trigger rejected it. Check Supabase Authentication → Logs and Database → Logs.";
  }
  return errorMessage;
}

export function AuthControls() {
  const [mode, setMode] = useState<AuthMode>("Login");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const [loginEmailValue, setLoginEmailValue] = useState("");
  const [loginFieldErrors, setLoginFieldErrors] = useState({ email: false, password: false });
  const [signinFields, setSigninFields] = useState<SigninFields>({ username: "", email: "", password: "", confirmPassword: "" });
  const [signinFieldErrors, setSigninFieldErrors] = useState({ username: false, email: false, password: false, confirmPassword: false });
  const [authResult, setAuthResult] = useState<AuthResult | null>(null);
  const [isResultClosing, setIsResultClosing] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const resultDialogRef = useRef<HTMLDialogElement>(null);
  const resultActionRef = useRef<HTMLButtonElement>(null);
  const signOutDialogRef = useRef<HTMLDialogElement>(null);
  const signOutConfirmRef = useRef<HTMLButtonElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const usernameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const previousOverflowRef = useRef<string | null>(null);
  const closingRef = useRef(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resultTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const formAnimationRef = useRef<Animation | null>(null);
  const id = useId();
  const isSignin = mode === "Signin";

  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => {
      setSignedInEmail(data.user?.email ?? null);
    });
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedInEmail(session?.user.email ?? null);
    });

    return () => {
      authListener.subscription.unsubscribe();
      if (closeTimerRef.current !== null) clearTimeout(closeTimerRef.current);
      if (resultTimerRef.current !== null) clearTimeout(resultTimerRef.current);
      if (resultDialogRef.current?.open) resultDialogRef.current.close();
      formAnimationRef.current?.cancel();
      if (previousOverflowRef.current !== null) {
        document.body.style.overflow = previousOverflowRef.current;
      }
    };
  }, []);

  useEffect(() => {
    const resultDialog = resultDialogRef.current;
    if (!resultDialog) return;

    if (authResult && !resultDialog.open) {
      resultDialog.showModal();
      resultActionRef.current?.focus({ preventScroll: true });
    } else if (!authResult && resultDialog.open) {
      resultDialog.close();
    }
  }, [authResult]);

  function openDialog(nextMode: AuthMode, trigger: HTMLButtonElement) {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;

    setMode(nextMode);
    setShowPassword(false);
    setShowConfirmPassword(false);
    setLoginEmailValue("");
    setLoginFieldErrors({ email: false, password: false });
    setSigninFields({ username: "", email: "", password: "", confirmPassword: "" });
    setSigninFieldErrors({ username: false, email: false, password: false, confirmPassword: false });
    setIsClosing(false);
    closingRef.current = false;
    formAnimationRef.current?.cancel();
    formAnimationRef.current = null;
    formRef.current?.reset();
    triggerRef.current = trigger;
    previousOverflowRef.current = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    dialog.scrollTop = 0;
    usernameRef.current?.focus({ preventScroll: true });
  }

  function handleClose() {
    formAnimationRef.current?.cancel();
    formAnimationRef.current = null;
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    closingRef.current = false;
    setIsClosing(false);
    formRef.current?.reset();
    setShowPassword(false);
    setShowConfirmPassword(false);
    setIsSubmitting(false);
    setLoginEmailValue("");
    setLoginFieldErrors({ email: false, password: false });
    setSigninFields({ username: "", email: "", password: "", confirmPassword: "" });
    setSigninFieldErrors({ username: false, email: false, password: false, confirmPassword: false });

    if (previousOverflowRef.current !== null) {
      document.body.style.overflow = previousOverflowRef.current;
      previousOverflowRef.current = null;
    }

    triggerRef.current?.focus({ preventScroll: true });
    triggerRef.current = null;
  }

  function requestClose() {
    if (!dialogRef.current?.open || closingRef.current) return;

    formAnimationRef.current?.cancel();
    formAnimationRef.current = null;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      dialogRef.current.close();
      return;
    }

    closingRef.current = true;
    setIsClosing(true);
    // Keep the dialog modal until the exit finishes, including when animations are interrupted.
    closeTimerRef.current = setTimeout(() => dialogRef.current?.close(), 320);
  }

  function switchMode(nextMode: AuthMode) {
    if (nextMode === mode || closingRef.current) return;

    const form = formRef.current;
    const previousAnimation = formAnimationRef.current;
    const currentStyle = form && previousAnimation ? window.getComputedStyle(form) : null;
    const fromTransform = currentStyle?.transform ?? `translateX(${nextMode === "Signin" ? 20 : -20}px)`;
    const fromOpacity = currentStyle?.opacity ?? "0.45";
    previousAnimation?.cancel();
    formAnimationRef.current = null;

    if (form && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const animation = form.animate(
        [{ transform: fromTransform, opacity: fromOpacity }, { transform: "translateX(0)", opacity: 1 }],
        { duration: 420, easing: "cubic-bezier(.22, 1, .36, 1)" },
      );
      formAnimationRef.current = animation;
      animation.onfinish = () => {
        if (formAnimationRef.current === animation) formAnimationRef.current = null;
      };
    }

    setMode(nextMode);
    setShowPassword(false);
    setShowConfirmPassword(false);
    setAuthResult(null);
    setLoginEmailValue("");
    setLoginFieldErrors({ email: false, password: false });
    setSigninFields({ username: "", email: "", password: "", confirmPassword: "" });
    setSigninFieldErrors({ username: false, email: false, password: false, confirmPassword: false });
    formRef.current?.reset();
    if (confirmPasswordRef.current) {
      confirmPasswordRef.current.value = "";
    }
  }

  function clearPasswordValidity() {
    if (!isSignin) setLoginFieldErrors((errors) => ({ ...errors, password: false }));
  }

  function closeAuthResult() {
    if (isResultClosing) return;
    if (resultTimerRef.current !== null) {
      clearTimeout(resultTimerRef.current);
    }
    setIsResultClosing(true);
    resultTimerRef.current = setTimeout(() => {
      setAuthResult(null);
      setIsResultClosing(false);
      resultTimerRef.current = null;
    }, 220);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (closingRef.current || isSubmitting) return;

    const password = passwordRef.current?.value ?? "";
    const loginEmail = usernameRef.current?.value.trim() ?? "";
    const signupUsername = usernameRef.current?.value.trim() ?? "";
    const signupEmail = emailRef.current?.value.trim() ?? "";

    if (isSignin) {
      const usernameIsValid = /^[A-Za-z]{4,20}$/.test(signupUsername);
      const emailIsValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(signupEmail);
      const passwordIsValid = password.length >= 6;
      const confirmPasswordIsValid = Boolean(confirmPasswordRef.current?.value) && password === confirmPasswordRef.current?.value;
      const errors = {
        username: !usernameIsValid,
        email: !emailIsValid,
        password: !passwordIsValid,
        confirmPassword: !confirmPasswordIsValid,
      };
      setSigninFieldErrors(errors);

      const firstInvalidField = Object.entries(errors).find(([, invalid]) => invalid)?.[0];
      if (firstInvalidField) {
        const validationMessages: Record<string, { title: string; message: string }> = {
          username: { title: "Check your username", message: "Use 4 to 20 English letters, with no spaces or numbers." },
          email: { title: "Check your email", message: "Enter a valid email address to receive your confirmation link." },
          password: { title: "Check your password", message: "Your password must contain at least 6 characters." },
          confirmPassword: { title: "Passwords do not match", message: "Re-enter the same password in both password fields." },
        };
        setIsResultClosing(false);
        setAuthResult({ kind: "error", ...validationMessages[firstInvalidField] });
        return;
      }
    }

    setIsSubmitting(true);

    try {
      if (isSignin) {
        const { data, error } = await supabase.auth.signUp({
          email: signupEmail,
          password,
          options: {
            data: { username: signupUsername },
            emailRedirectTo: window.location.origin,
          },
        });
        if (error) throw error;

        if (data.session) {
          dialogRef.current?.close();
          setIsResultClosing(false);
          setAuthResult({ kind: "success", title: "Complete", message: "Your account is ready. Welcome to the battlefield." });
          resultTimerRef.current = setTimeout(closeAuthResult, 1200);
        } else {
          dialogRef.current?.close();
          setIsResultClosing(false);
          setAuthResult({
            kind: "info",
            title: "Check your email",
            message: "Your account was created. Open the confirmation link we sent to your email before logging in.",
          });
        }
      } else {
        const emailIsValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginEmail);
        const passwordIsPresent = password.length > 0;
        if (!emailIsValid || !passwordIsPresent) {
          setLoginFieldErrors({ email: !emailIsValid, password: !passwordIsPresent });
          setIsResultClosing(false);
          setAuthResult({
            kind: "error",
            title: "Check your details",
            message: !emailIsValid ? "Enter a valid email address, then try again." : "Enter your password, then try again.",
          });
          return;
        }

        const { error } = await supabase.auth.signInWithPassword({ email: loginEmail, password });
        if (error) throw error;
        setLoginFieldErrors({ email: false, password: false });
        dialogRef.current?.close();
        setIsResultClosing(false);
        setAuthResult({ kind: "success", title: "Complete", message: "You are now signed in. Welcome to the battlefield." });
        resultTimerRef.current = setTimeout(closeAuthResult, 1200);
      }
    } catch (error) {
      const errorMessage = getAuthErrorMessage(error);
      if (!isSignin) {
        const isCredentialError = /invalid login credentials/i.test(errorMessage);
        setLoginFieldErrors({ email: isCredentialError, password: isCredentialError });
        setIsResultClosing(false);
        setAuthResult({
          kind: "error",
          title: isCredentialError ? "Login failed" : "Unable to log in",
          message: isCredentialError
            ? "The email or password is incorrect. Check both fields and try again."
            : /email not confirmed/i.test(errorMessage)
              ? "Confirm your email address before logging in."
              : errorMessage,
        });
      } else {
        const normalizedError = errorMessage.toLowerCase();
        const usernameTaken = /username.*(already|taken|unique)|users_username/.test(normalizedError);
        const emailTaken = /already registered|already been registered|user already exists/.test(normalizedError);
        const passwordRejected = /password.*(weak|short|at least|length)|weak password/.test(normalizedError);
        setSigninFieldErrors({
          username: usernameTaken,
          email: emailTaken,
          password: passwordRejected,
          confirmPassword: false,
        });
        const friendlyMessage = emailTaken
          ? "This email already has an account. Try logging in instead."
          : usernameTaken
            ? "That username is already in use. Please choose another one."
            : passwordRejected
              ? "Choose a stronger password and try again."
              : getSignupErrorGuidance(errorMessage);
        setIsResultClosing(false);
        setAuthResult({ kind: "error", title: "Sign up failed", message: friendlyMessage });
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  function openSignOutConfirm() {
    if (isSigningOut || signOutDialogRef.current?.open) return;
    setSignOutError("");
    signOutDialogRef.current?.showModal();
    signOutConfirmRef.current?.focus({ preventScroll: true });
  }

  async function handleSignOut() {
    if (isSigningOut) return;
    setIsSigningOut(true);
    setSignOutError("");

    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setSignedInEmail(null);
      signOutDialogRef.current?.close();
    } catch (error) {
      setSignOutError(error instanceof Error ? error.message : "Unable to sign out. Please try again.");
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <>
      <div className={styles.authActions} role="group" aria-label="Account">
        {signedInEmail ? (
          <>
            <span className={styles.signedInLabel} title={signedInEmail}>Signed in</span>
            <button type="button" className={styles.authButton} onClick={openSignOutConfirm}>Sign out</button>
          </>
        ) : <>
        <button
          type="button"
          className={styles.authButton}
          aria-haspopup="dialog"
          onClick={(event) => openDialog("Login", event.currentTarget)}
        >
          Login
        </button>
        <button
          type="button"
          className={`${styles.authButton} ${styles.signinButton}`}
          aria-haspopup="dialog"
          onClick={(event) => openDialog("Signin", event.currentTarget)}
        >
          Signin
        </button>
        </>}
      </div>

      <dialog
        ref={dialogRef}
        className={styles.dialog}
        data-closing={isClosing}
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-description ${id}-notice`}
        onClose={handleClose}
        onCancel={(event) => {
          event.preventDefault();
          requestClose();
        }}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget && closingRef.current) {
            dialogRef.current?.close();
          }
        }}
      >
        <button
          type="button"
          className={styles.closeButton}
          aria-label="Close account dialog"
          onClick={requestClose}
        >
          <span aria-hidden="true">×</span>
        </button>

        <div className={styles.ornament} aria-hidden="true"><span /></div>
        <p className={styles.eyebrow}>ENDLESS WAR BATTLEFIELD</p>
        <h2 id={`${id}-title`} className={styles.title}>{mode}</h2>
        <p id={`${id}-description`} className={styles.description}>
          {isSignin ? "Begin a new chapter in the battlefield." : "Your next chapter awaits."}
        </p>

        <div className={styles.modeSwitch} role="group" aria-label="Account access mode" data-signin={isSignin}>
          <span className={styles.modeIndicator} aria-hidden="true" />
          <button type="button" aria-pressed={!isSignin} onClick={() => switchMode("Login")}>Login</button>
          <button type="button" aria-pressed={isSignin} onClick={() => switchMode("Signin")}>Signin</button>
        </div>

        <form
          ref={formRef}
          className={styles.form}
          autoComplete="off"
          noValidate
          onSubmit={handleSubmit}
        >
          <div className={styles.field}>
            <label htmlFor={`${id}-username`}>
              {isSignin ? "Username" : "Email"}
              {isSignin ? <span className={styles.labelHint}> (4–20 letters)</span> : null}
            </label>
            <input
              ref={usernameRef}
              id={`${id}-username`}
              className={styles.input}
              data-validation={isSignin
                ? signinFieldErrors.username ? "invalid" : signinFields.username ? /^[A-Za-z]{4,20}$/.test(signinFields.username) ? "valid" : "invalid" : "idle"
                : loginFieldErrors.email ? "invalid" : loginEmailValue.trim() ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginEmailValue.trim()) ? "valid" : "invalid" : "idle"}
              aria-invalid={isSignin
                ? signinFieldErrors.username || Boolean(signinFields.username) && !/^[A-Za-z]{4,20}$/.test(signinFields.username)
                : loginFieldErrors.email || Boolean(loginEmailValue.trim()) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginEmailValue.trim())}
              onChange={(event) => {
                if (isSignin) {
                  setSigninFields((fields) => ({ ...fields, username: event.target.value }));
                  setSigninFieldErrors((errors) => ({ ...errors, username: false }));
                } else {
                  setLoginEmailValue(event.target.value);
                  setLoginFieldErrors((errors) => ({ ...errors, email: false }));
                }
              }}
              placeholder={isSignin ? "Choose a username" : "Enter your email address"}
              type={isSignin ? "text" : "email"}
              autoComplete={isSignin ? "username" : "email"}
              autoCapitalize="none"
              spellCheck={false}
              required
            />
          </div>

          <div className={styles.registrationField} data-visible={isSignin} aria-hidden={!isSignin} inert={!isSignin}>
            <div className={styles.fieldClip}>
              <div className={styles.field}>
                <label htmlFor={`${id}-email`}>Email</label>
                <input
                  id={`${id}-email`}
                  ref={emailRef}
                  className={styles.input}
                  data-validation={signinFieldErrors.email ? "invalid" : signinFields.email ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(signinFields.email) ? "valid" : "invalid" : "idle"}
                  aria-invalid={signinFieldErrors.email || Boolean(signinFields.email) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(signinFields.email)}
                  onChange={(event) => {
                    setSigninFields((fields) => ({ ...fields, email: event.target.value }));
                    setSigninFieldErrors((errors) => ({ ...errors, email: false }));
                  }}
                  type="email"
                  placeholder="Enter your email"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  disabled={!isSignin}
                  required={isSignin}
                />
              </div>
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor={`${id}-password`}>Password</label>
            <div className={styles.passwordField}>
              <input
                ref={passwordRef}
                id={`${id}-password`}
                className={styles.input}
                data-validation={isSignin
                  ? signinFieldErrors.password ? "invalid" : signinFields.password ? signinFields.password.length >= 6 ? "valid" : "invalid" : "idle"
                  : loginFieldErrors.password ? "invalid" : "idle"}
                aria-invalid={isSignin ? signinFieldErrors.password || Boolean(signinFields.password) && signinFields.password.length < 6 : loginFieldErrors.password}
                onChange={(event) => {
                  if (isSignin) {
                    setSigninFields((fields) => ({ ...fields, password: event.target.value }));
                    setSigninFieldErrors((errors) => ({ ...errors, password: false }));
                  }
                }}
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                autoComplete={isSignin ? "new-password" : "current-password"}
                onInput={clearPasswordValidity}
                required
              />
              <button
                type="button"
                className={styles.passwordToggle}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                aria-controls={`${id}-password`}
                onClick={() => setShowPassword((visible) => !visible)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <div className={styles.registrationField} data-visible={isSignin} aria-hidden={!isSignin} inert={!isSignin}>
            <div className={styles.fieldClip}>
              <div className={styles.field}>
                <label htmlFor={`${id}-confirm-password`}>Confirm Password</label>
                <div className={styles.passwordField}>
                  <input
                    ref={confirmPasswordRef}
                    id={`${id}-confirm-password`}
                    className={styles.input}
                    data-validation={signinFieldErrors.confirmPassword
                      ? "invalid"
                      : signinFields.confirmPassword
                        ? signinFields.confirmPassword === signinFields.password ? "valid" : "invalid"
                        : "idle"}
                    aria-invalid={signinFieldErrors.confirmPassword || Boolean(signinFields.confirmPassword) && signinFields.confirmPassword !== signinFields.password}
                    onChange={(event) => {
                      setSigninFields((fields) => ({ ...fields, confirmPassword: event.target.value }));
                      setSigninFieldErrors((errors) => ({ ...errors, confirmPassword: false }));
                    }}
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Re-enter your password"
                    autoComplete="off"
                    onInput={clearPasswordValidity}
                    disabled={!isSignin}
                    required={isSignin}
                  />
                  <button
                    type="button"
                    className={styles.passwordToggle}
                    aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                    aria-pressed={showConfirmPassword}
                    aria-controls={`${id}-confirm-password`}
                    disabled={!isSignin}
                    onClick={() => setShowConfirmPassword((visible) => !visible)}
                  >
                    {showConfirmPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <button type="submit" className={styles.submitButton} disabled={isSubmitting}>
            <span className={styles.diamond} aria-hidden="true" />
            {isSubmitting ? "Please wait…" : mode}
          </button>
          <p id={`${id}-notice`} className={styles.notice}>
            {isSignin ? "Your password is securely managed by Supabase Auth." : "Login with the email address linked to your account."}
          </p>
        </form>
      </dialog>

      <dialog
        ref={resultDialogRef}
        className={styles.resultDialog}
        data-result={authResult?.kind ?? "error"}
        data-closing={isResultClosing}
        aria-labelledby={`${id}-result-title`}
        aria-describedby={`${id}-result-message`}
        onCancel={(event) => {
          event.preventDefault();
          if (authResult?.kind !== "success") closeAuthResult();
        }}
      >
        <div className={styles.resultOrnament} aria-hidden="true">
          <span><b>{authResult?.kind === "success" ? "✓" : authResult?.kind === "info" ? "i" : "!"}</b></span>
        </div>
        <p className={styles.resultEyebrow}>ENDLESS WAR BATTLEFIELD</p>
        <h2 id={`${id}-result-title`} className={styles.resultTitle}>{authResult?.title}</h2>
        <p id={`${id}-result-message`} className={styles.resultMessage}>{authResult?.message}</p>
        <button
          ref={resultActionRef}
          type="button"
          className={styles.resultButton}
          onClick={closeAuthResult}
        >
          {authResult?.kind === "success" ? "Welcome" : authResult?.kind === "info" ? "Got it" : "Try again"}
        </button>
      </dialog>

      <dialog
        ref={signOutDialogRef}
        className={styles.resultDialog}
        data-result="confirm"
        aria-labelledby={`${id}-signout-title`}
        aria-describedby={`${id}-signout-description`}
        onCancel={(event) => {
          event.preventDefault();
          if (!isSigningOut) signOutDialogRef.current?.close();
        }}
        onClose={() => setSignOutError("")}
      >
        <div className={styles.resultOrnament} aria-hidden="true">
          <span><b>?</b></span>
        </div>
        <p className={styles.resultEyebrow}>ENDLESS WAR BATTLEFIELD</p>
        <h2 id={`${id}-signout-title`} className={styles.resultTitle}>Sign out?</h2>
        <p id={`${id}-signout-description`} className={styles.resultMessage}>
          Are you sure you want to leave the battlefield?
        </p>
        {signOutError ? <p className={styles.signOutError} role="alert">{signOutError}</p> : null}
        <div className={styles.signOutActions}>
          <button
            type="button"
            className={styles.cancelButton}
            disabled={isSigningOut}
            onClick={() => signOutDialogRef.current?.close()}
          >
            Cancel
          </button>
          <button
            ref={signOutConfirmRef}
            type="button"
            className={styles.confirmSignOutButton}
            disabled={isSigningOut}
            onClick={() => void handleSignOut()}
          >
            {isSigningOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </dialog>
    </>
  );
}
