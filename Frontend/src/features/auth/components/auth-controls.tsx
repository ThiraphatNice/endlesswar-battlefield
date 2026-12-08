"use client";

import { useEffect, useId, useRef, useState } from "react";
import styles from "./auth-controls.module.css";

type AuthMode = "Login" | "Signin";

export function AuthControls() {
  const [mode, setMode] = useState<AuthMode>("Login");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const previousOverflowRef = useRef<string | null>(null);
  const closingRef = useRef(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const formAnimationRef = useRef<Animation | null>(null);
  const id = useId();
  const isSignin = mode === "Signin";

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) clearTimeout(closeTimerRef.current);
      formAnimationRef.current?.cancel();
      if (previousOverflowRef.current !== null) {
        document.body.style.overflow = previousOverflowRef.current;
      }
    };
  }, []);

  function openDialog(nextMode: AuthMode, trigger: HTMLButtonElement) {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;

    setMode(nextMode);
    setShowPassword(false);
    setShowConfirmPassword(false);
    setSubmitted(false);
    setIsClosing(false);
    closingRef.current = false;
    formAnimationRef.current?.cancel();
    formAnimationRef.current = null;
    formRef.current?.reset();
    confirmPasswordRef.current?.setCustomValidity("");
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
    confirmPasswordRef.current?.setCustomValidity("");
    setShowPassword(false);
    setShowConfirmPassword(false);
    setSubmitted(false);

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
    setSubmitted(false);
    if (passwordRef.current) passwordRef.current.value = "";
    if (confirmPasswordRef.current) {
      confirmPasswordRef.current.value = "";
      confirmPasswordRef.current.setCustomValidity("");
    }
  }

  function clearPasswordValidity() {
    confirmPasswordRef.current?.setCustomValidity("");
    setSubmitted(false);
  }

  return (
    <>
      <div className={styles.authActions} role="group" aria-label="Account">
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
          onSubmit={(event) => {
            event.preventDefault();
            if (closingRef.current) return;
            if (isSignin && confirmPasswordRef.current && passwordRef.current?.value !== confirmPasswordRef.current.value) {
              confirmPasswordRef.current.setCustomValidity("Passwords do not match.");
              confirmPasswordRef.current.reportValidity();
              return;
            }
            setSubmitted(true);
          }}
        >
          <div className={styles.field}>
            <label htmlFor={`${id}-username`}>
              {isSignin ? "Username" : "Username / Email"}
              {isSignin ? <span className={styles.labelHint}> (4–20 letters)</span> : null}
            </label>
            <input
              ref={usernameRef}
              id={`${id}-username`}
              className={styles.input}
              type="text"
              placeholder="Enter your username"
              autoComplete="off"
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
                  className={styles.input}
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
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                autoComplete="off"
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

          <button type="submit" className={styles.submitButton}>
            <span className={styles.diamond} aria-hidden="true" />
            {mode}
          </button>
          <p id={`${id}-notice`} className={styles.notice}>Account access is coming soon.</p>
          <p className={styles.status} role="status">
            {submitted ? "This is a preview. Your details have not been sent or saved." : ""}
          </p>
        </form>
      </dialog>
    </>
  );
}
