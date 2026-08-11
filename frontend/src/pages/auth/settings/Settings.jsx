import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  Building2,
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  Loader2,
  LockKeyhole,
  Mail,
  Settings2,
  ShieldCheck,
  Trash2,
  User,
  X,
} from "lucide-react";

import Navbar from "../../../components/navbar/Navbar.jsx";
import API from "../../../api/axios.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_LENGTH = 6;
const RESEND_SECONDS = 60;

// Change these values only if your backend uses different purpose names.
const OTP_PURPOSE = {
  EMAIL_CHANGE: "EMAIL_CHANGE",
  PASSWORD_CHANGE: "PASSWORD_CHANGE",
  ACCOUNT_DELETE: "DELETE_ACCOUNT",
};

const inputClass =
  "h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

function getErrorMessage(error, fallback) {
  return error?.response?.data?.message || fallback;
}

function Spinner({ className = "h-4 w-4" }) {
  return <Loader2 className={`${className} animate-spin`} aria-hidden="true" />;
}

function StatusBadge({ tone = "neutral", children }) {
  const styles = {
    neutral: "border-slate-200 bg-slate-50 text-slate-600",
    warning: "border-amber-200 bg-amber-50 text-amber-700",
    success: "border-emerald-200 bg-emerald-50 text-emerald-700",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${styles[tone]}`}
    >
      {tone === "success" && <Check className="h-3 w-3" />}
      {children}
    </span>
  );
}

function Field({ label, hint, children }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <label className="text-xs font-semibold text-slate-700">{label}</label>
        {hint && <span className="text-[11px] text-slate-400">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

function PasswordField({ label, value, onChange, placeholder, autoComplete }) {
  const [visible, setVisible] = useState(false);

  return (
    <Field label={label}>
      <div className="relative">
        <input
          className={`${inputClass} pr-11`}
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </Field>
  );
}

function SectionCard({ id, icon: Icon, title, description, badge, children, danger = false }) {
  return (
    <section
      id={id}
      className={`settings-card scroll-mt-32 overflow-hidden rounded-2xl border bg-white shadow-sm ${
        danger ? "border-red-200" : "border-slate-200"
      }`}
    >
      <header
        className={`flex flex-wrap items-center gap-3 border-b px-5 py-4 sm:px-6 ${
          danger ? "border-red-100 bg-red-50/60" : "border-slate-200 bg-white"
        }`}
      >
        <div
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border ${
            danger
              ? "border-red-200 bg-white text-red-600"
              : "border-slate-200 bg-slate-50 text-slate-700"
          }`}
        >
          <Icon className="h-4.5 w-4.5" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className={`text-sm font-semibold ${danger ? "text-red-950" : "text-slate-950"}`}>
            {title}
          </h2>
          <p className={`mt-0.5 text-xs ${danger ? "text-red-700/70" : "text-slate-500"}`}>
            {description}
          </p>
        </div>
        {badge}
      </header>
      {children}
    </section>
  );
}

function useOtpFlow() {
  const [otp, setOtpValue] = useState("");
  const [sent, setSent] = useState(false);
  const [verified, setVerified] = useState(false);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    if (resendTimer <= 0) return undefined;
    const timer = window.setTimeout(
      () => setResendTimer((seconds) => Math.max(0, seconds - 1)),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [resendTimer]);

  const setOtp = useCallback((value) => {
    setOtpValue(String(value).replace(/\D/g, "").slice(0, OTP_LENGTH));
  }, []);

  const reset = useCallback(() => {
    setOtpValue("");
    setSent(false);
    setVerified(false);
    setSending(false);
    setVerifying(false);
    setResendTimer(0);
  }, []);

  const markSent = useCallback(() => {
    setSent(true);
    setOtpValue("");
    setVerified(false);
    setResendTimer(RESEND_SECONDS);
  }, []);

  return {
    otp,
    setOtp,
    sent,
    verified,
    setVerified,
    sending,
    setSending,
    verifying,
    setVerifying,
    resendTimer,
    markSent,
    reset,
  };
}

function OtpVerification({
  title = "Email verification",
  description,
  flow,
  onSend,
  onVerify,
  tone = "neutral",
}) {
  const isWarning = tone === "warning";

  return (
    <div
      className={`rounded-xl border p-4 ${
        isWarning ? "border-amber-200 bg-amber-50/60" : "border-slate-200 bg-slate-50/70"
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div
            className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
              isWarning ? "bg-amber-100 text-amber-700" : "bg-white text-slate-600 shadow-sm ring-1 ring-slate-200"
            }`}
          >
            <Mail className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className={`text-xs font-semibold ${isWarning ? "text-amber-950" : "text-slate-900"}`}>
              {title}
            </p>
            <p className={`mt-1 break-all text-[11px] ${isWarning ? "text-amber-700" : "text-slate-500"}`}>
              {description}
            </p>
          </div>
        </div>

        {flow.verified ? (
          <StatusBadge tone="success">Verified</StatusBadge>
        ) : (
          <button
            type="button"
            onClick={onSend}
            disabled={flow.sending || flow.resendTimer > 0}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg bg-slate-900 px-3.5 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-slate-900/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {flow.sending && <Spinner className="h-3.5 w-3.5" />}
            {flow.sending
              ? "Sending"
              : flow.resendTimer > 0
                ? `Resend in ${flow.resendTimer}s`
                : flow.sent
                  ? "Resend code"
                  : "Send code"}
          </button>
        )}
      </div>

      {flow.sent && !flow.verified && (
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            value={flow.otp}
            onChange={(event) => flow.setOtp(event.target.value)}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={OTP_LENGTH}
            placeholder="Enter 6-digit code"
            aria-label="Six-digit verification code"
            className={`${inputClass} text-center font-mono tracking-[0.35em] sm:flex-1`}
          />
          <button
            type="button"
            onClick={onVerify}
            disabled={flow.verifying || flow.otp.length !== OTP_LENGTH}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-600/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {flow.verifying && <Spinner className="h-3.5 w-3.5" />}
            Verify code
          </button>
        </div>
      )}
    </div>
  );
}

function DeleteAccountModal({ open, onClose, onConfirm, loading, email, flow, password, setPassword, onSendOtp, onVerifyOtp }) {
  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEscape = (event) => {
      if (event.key === "Escape" && !loading) onClose();
    };

    document.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open, loading, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="delete-account-title">
      <button
        type="button"
        aria-label="Close delete account dialog"
        onClick={loading ? undefined : onClose}
        className="absolute inset-0 cursor-default bg-slate-950/55 backdrop-blur-sm"
      />

      <div className="settings-modal relative w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/20">
        <div className="border-b border-slate-200 px-6 py-5">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="grid h-11 w-11 place-items-center rounded-xl border border-red-200 bg-red-50 text-red-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <h3 id="delete-account-title" className="mt-4 text-lg font-semibold tracking-tight text-slate-950">
            Permanently delete account?
          </h3>
          <p className="mt-1.5 max-w-md text-sm leading-6 text-slate-500">
            This action cannot be undone. Your account, orders, saved addresses, and related data will be permanently removed.
          </p>
        </div>

        <div className="space-y-4 px-6 py-5">
          <OtpVerification
            title="Confirm your identity"
            description={`A six-digit code will be sent to ${email || "your registered email"}. It remains valid for 5 minutes.`}
            flow={flow}
            onSend={onSendOtp}
            onVerify={onVerifyOtp}
          />

          <PasswordField
            label="Account password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your current password"
            autoComplete="current-password"
          />
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50 px-6 py-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading || !password || !flow.verified}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 focus:outline-none focus:ring-4 focus:ring-red-600/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? <Spinner /> : <Trash2 className="h-4 w-4" />}
            {loading ? "Deleting account" : "Delete account permanently"}
          </button>
        </div>
      </div>
    </div>
  );
}

function PageSkeleton() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-slate-50 pt-16">
        <div className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />
            <div className="mt-4 h-8 w-64 animate-pulse rounded bg-slate-200" />
            <div className="mt-3 h-4 w-96 max-w-full animate-pulse rounded bg-slate-100" />
          </div>
        </div>
        <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
          {[280, 360, 130].map((height) => (
            <div key={height} style={{ height }} className="animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ))}
        </div>
      </main>
    </>
  );
}

export default function Settings() {
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [originalEmail, setOriginalEmail] = useState("");
  const [profileForm, setProfileForm] = useState({ name: "", email: "" });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleting, setDeleting] = useState(false);

  const profileOtp = useOtpFlow();
  const passwordOtp = useOtpFlow();
  const deleteOtp = useOtpFlow();

  const normalizedEmail = profileForm.email.trim().toLowerCase();
  const normalizedOriginalEmail = originalEmail.trim().toLowerCase();
  const isEmailChanged = normalizedEmail !== normalizedOriginalEmail;
  const registeredEmail = originalEmail || profile?.email || "";

  const fetchProfile = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await API.get("/settings/profile");
      const user = data.user || data;
      const email = user?.email || "";

      setProfile(user);
      setProfileForm({ name: user?.name || "", email });
      setOriginalEmail(email);
    } catch (error) {
      toast.error(getErrorMessage(error, "We could not load your account settings."));
      if (error?.response?.status === 401) navigate("/login", { replace: true });
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const updateProfileField = (field, value) => {
    setProfileForm((current) => ({ ...current, [field]: value }));
    if (field === "email") profileOtp.reset();
  };

  const sendOtp = async ({ email, purpose, flow, successMessage }) => {
    try {
      flow.setSending(true);
      await API.post("/email-verification/send-otp", { email, purpose });
      flow.markSent();
      toast.success(successMessage || `Verification code sent to ${email}`);
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to send the verification code."));
    } finally {
      flow.setSending(false);
    }
  };

  const verifyOtp = async ({ email, purpose, flow, successMessage }) => {
    if (flow.otp.length !== OTP_LENGTH) {
      toast.error("Enter the complete six-digit verification code.");
      return;
    }

    try {
      flow.setVerifying(true);
      await API.post("/email-verification/verify-otp", {
        email,
        otp: flow.otp,
        purpose,
      });
      flow.setVerified(true);
      toast.success(successMessage || "Email successfully verified.");
    } catch (error) {
      toast.error(getErrorMessage(error, "The verification code is invalid or has expired."));
    } finally {
      flow.setVerifying(false);
    }
  };

  const handleUpdateProfile = async (event) => {
    event.preventDefault();

    const name = profileForm.name.trim();
    const email = normalizedEmail;

    if (name.length < 2) return toast.error("Enter a valid full name.");
    if (!EMAIL_REGEX.test(email)) return toast.error("Enter a valid email address.");
    if (isEmailChanged && !profileOtp.verified) return toast.error("Verify your new email address first.");

    try {
      setSavingProfile(true);
      const { data } = await API.put("/settings/profile", {
        name,
        email,
        ...(isEmailChanged ? { otp: profileOtp.otp, purpose: OTP_PURPOSE.EMAIL_CHANGE } : {}),
      });
      const user = data.user || { ...profile, name, email };

      setProfile(user);
      setOriginalEmail(user.email);
      setProfileForm({ name: user.name, email: user.email });
      profileOtp.reset();

      const storedUser = JSON.parse(localStorage.getItem("user") || "{}");
      localStorage.setItem("user", JSON.stringify({ ...storedUser, name: user.name, email: user.email }));
      window.dispatchEvent(new Event("user-updated"));

      toast.success(data.message || "Profile information updated.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to update your profile."));
    } finally {
      setSavingProfile(false);
    }
  };

  const validateNewPassword = () => {
    if (passwordForm.newPassword.length < 8) {
      toast.error("Your new password must contain at least 8 characters.");
      return false;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error("The new passwords do not match.");
      return false;
    }
    return true;
  };

  const handleSendPasswordOtp = () => {
    if (!validateNewPassword()) return;
    sendOtp({
      email: registeredEmail,
      purpose: OTP_PURPOSE.PASSWORD_CHANGE,
      flow: passwordOtp,
    });
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();
    const { currentPassword, newPassword, confirmPassword } = passwordForm;

    if (!currentPassword || !newPassword || !confirmPassword) return toast.error("Complete all password fields.");
    if (!validateNewPassword()) return;
    if (currentPassword === newPassword) return toast.error("Your new password must be different from your current password.");
    if (!passwordOtp.verified) return toast.error("Verify your email before changing the password.");

    try {
      setSavingPassword(true);
      const { data } = await API.put("/settings/password", {
        currentPassword,
        newPassword,
        confirmPassword,
        otp: passwordOtp.otp,
        purpose: OTP_PURPOSE.PASSWORD_CHANGE,
      });

      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      passwordOtp.reset();
      toast.success(data.message || "Password changed successfully.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to change your password."));
    } finally {
      setSavingPassword(false);
    }
  };

  const closeDeleteModal = useCallback(() => {
    if (deleting) return;
    setDeleteOpen(false);
    setDeletePassword("");
    deleteOtp.reset();
  }, [deleting, deleteOtp.reset]);

  const handleSendDeleteOtp = async () => {
    try {
      deleteOtp.setSending(true);

      const response = await API.post("/email-verification/send-otp", {
        purpose: "DELETE_ACCOUNT",
      });

      deleteOtp.markSent();
      toast.success(
        response.data?.message || `Verification code sent to ${registeredEmail}`,
      );
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Unable to send the verification code."),
      );
    } finally {
      deleteOtp.setSending(false);
    }
  };

  const handleVerifyDeleteOtp = async () => {
    if (deleteOtp.otp.length !== OTP_LENGTH) {
      toast.error("Enter the complete six-digit verification code.");
      return;
    }

    try {
      deleteOtp.setVerifying(true);

      await API.post("/email-verification/verify-otp", {
        otp: deleteOtp.otp,
        purpose: "DELETE_ACCOUNT",
      });

      deleteOtp.setVerified(true);
      toast.success("Identity successfully verified.");
    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          "The verification code is invalid or has expired.",
        ),
      );
    } finally {
      deleteOtp.setVerifying(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!deletePassword) return toast.error("Enter your account password.");
    if (!deleteOtp.verified) return toast.error("Verify your email before deleting the account.");

    try {
      setDeleting(true);
      const { data } = await API.delete("/settings/account", {
        data: {
          password: deletePassword,
          otp: deleteOtp.otp,
          purpose: OTP_PURPOSE.ACCOUNT_DELETE,
        },
      });

      localStorage.removeItem("token");
      localStorage.removeItem("user");
      toast.success(data.message || "Your account has been deleted.");
      navigate("/register", { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to delete your account."));
    } finally {
      setDeleting(false);
    }
  };

  const profileUnchanged = useMemo(() => {
    return profileForm.name.trim() === (profile?.name || "").trim() && normalizedEmail === normalizedOriginalEmail;
  }, [profileForm.name, profile?.name, normalizedEmail, normalizedOriginalEmail]);

  if (loading) return <PageSkeleton />;

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-slate-50 pt-16">
        <div className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-5xl px-4 py-7 sm:px-6 lg:px-8">
            <nav className="flex items-center gap-1.5 text-xs font-medium text-slate-400" aria-label="Breadcrumb">
              <span>Account</span>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="text-slate-700">Settings</span>
            </nav>

            <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-slate-950">Account settings</h1>
                <p className="mt-1.5 text-sm text-slate-500">
                  Manage your business profile, security credentials, and account access.
                </p>
              </div>
              <div className="inline-flex w-fit items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                <ShieldCheck className="h-4 w-4" />
                Account protected
              </div>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
          <SectionCard
            icon={User}
            title="Business profile"
            description="Update the identity and contact information associated with your account."
            badge={isEmailChanged ? <StatusBadge tone="warning">Email verification required</StatusBadge> : <StatusBadge>Up to date</StatusBadge>}
          >
            <form onSubmit={handleUpdateProfile} className="space-y-5 p-5 sm:p-6">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Full name">
                  <input
                    className={inputClass}
                    value={profileForm.name}
                    onChange={(event) => updateProfileField("name", event.target.value)}
                    placeholder="Enter your full name"
                    autoComplete="name"
                  />
                </Field>

                <Field label="Business email" hint={isEmailChanged ? "Unsaved change" : "Primary contact"}>
                  <input
                    className={`${inputClass} ${isEmailChanged ? "border-amber-300 focus:border-amber-500 focus:ring-amber-500/10" : ""}`}
                    type="email"
                    value={profileForm.email}
                    onChange={(event) => updateProfileField("email", event.target.value)}
                    placeholder="name@company.com"
                    autoComplete="email"
                  />
                </Field>
              </div>

              {isEmailChanged && (
                <OtpVerification
                  title="Verify the new business email"
                  description={`We will send a six-digit code to ${normalizedEmail || "the new email address"}.`}
                  tone="warning"
                  flow={profileOtp}
                  onSend={() => {
                    if (!EMAIL_REGEX.test(normalizedEmail)) return toast.error("Enter a valid new email address.");
                    sendOtp({ email: normalizedEmail, purpose: OTP_PURPOSE.EMAIL_CHANGE, flow: profileOtp });
                  }}
                  onVerify={() =>
                    verifyOtp({ email: normalizedEmail, purpose: OTP_PURPOSE.EMAIL_CHANGE, flow: profileOtp })
                  }
                />
              )}

              <div className="flex justify-end border-t border-slate-100 pt-5">
                <button
                  type="submit"
                  disabled={savingProfile || profileUnchanged || (isEmailChanged && !profileOtp.verified)}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-600/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {savingProfile && <Spinner />}
                  {savingProfile ? "Saving changes" : "Save changes"}
                </button>
              </div>
            </form>
          </SectionCard>

          <SectionCard
            icon={LockKeyhole}
            title="Password and authentication"
            description="Use a strong, unique password to keep your business account secure."
            badge={passwordOtp.verified ? <StatusBadge tone="success">Identity verified</StatusBadge> : null}
          >
            <form onSubmit={handleChangePassword} className="space-y-5 p-5 sm:p-6">
              <PasswordField
                label="Current password"
                value={passwordForm.currentPassword}
                onChange={(event) => setPasswordForm((current) => ({ ...current, currentPassword: event.target.value }))}
                placeholder="Enter current password"
                autoComplete="current-password"
              />

              <div className="grid gap-5 sm:grid-cols-2">
                <PasswordField
                  label="New password"
                  value={passwordForm.newPassword}
                  onChange={(event) => {
                    setPasswordForm((current) => ({ ...current, newPassword: event.target.value }));
                    passwordOtp.reset();
                  }}
                  placeholder="Minimum 8 characters"
                  autoComplete="new-password"
                />
                <PasswordField
                  label="Confirm new password"
                  value={passwordForm.confirmPassword}
                  onChange={(event) => {
                    setPasswordForm((current) => ({ ...current, confirmPassword: event.target.value }));
                    passwordOtp.reset();
                  }}
                  placeholder="Re-enter new password"
                  autoComplete="new-password"
                />
              </div>

              <OtpVerification
                title="Security verification"
                description={`A six-digit code will be sent to ${registeredEmail}. It remains valid for 5 minutes.`}
                flow={passwordOtp}
                onSend={handleSendPasswordOtp}
                onVerify={() =>
                  verifyOtp({
                    email: registeredEmail,
                    purpose: OTP_PURPOSE.PASSWORD_CHANGE,
                    flow: passwordOtp,
                  })
                }
              />

              <div className="flex justify-end border-t border-slate-100 pt-5">
                <button
                  type="submit"
                  disabled={savingPassword || !passwordOtp.verified}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-slate-900/10 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {savingPassword ? <Spinner /> : <KeyRound className="h-4 w-4" />}
                  {savingPassword ? "Updating password" : "Update password"}
                </button>
              </div>
            </form>
          </SectionCard>

          <SectionCard
            icon={AlertTriangle}
            title="Danger zone"
            description="Irreversible actions that affect your account and business data."
            danger
          >
            <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div>
                <p className="text-sm font-semibold text-slate-900">Delete this account</p>
                <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500">
                  Permanently remove your profile, orders, saved addresses, and all associated account data.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-red-300 bg-white px-4 text-sm font-semibold text-red-700 shadow-sm transition hover:bg-red-50 focus:outline-none focus:ring-4 focus:ring-red-600/10"
              >
                <Trash2 className="h-4 w-4" />
                Delete account
              </button>
            </div>
          </SectionCard>
        </div>
      </main>

      <DeleteAccountModal
        open={deleteOpen}
        onClose={closeDeleteModal}
        onConfirm={handleDeleteAccount}
        loading={deleting}
        email={registeredEmail}
        flow={deleteOtp}
        password={deletePassword}
        setPassword={setDeletePassword}
        onSendOtp={handleSendDeleteOtp}
        onVerifyOtp={handleVerifyDeleteOtp}
      />
    </>
  );
}
