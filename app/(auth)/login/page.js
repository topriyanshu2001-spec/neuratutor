"use client";
import { useState, Suspense } from "react";
import { signIn }       from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link             from "next/link";

function LoginForm() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const registered   = searchParams.get("registered");
  const errorParam   = searchParams.get("error");

  const [form,     setForm]     = useState({ email: "", password: "" });
  const [error,    setError]    = useState(
    errorParam === "TOO_MANY_ATTEMPTS" ? "Too many failed attempts. Try again in 15 minutes."
    : errorParam === "AccountDisabled" ? "Account disabled. Contact support."
    : ""
  );
  const [success,  setSuccess]  = useState(registered ? "Account created! Please sign in." : "");
  const [loading,  setLoading]  = useState(false);
  const [gLoading, setGLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(""); setSuccess(""); setLoading(true);
    const res = await signIn("credentials", {
      email: form.email.toLowerCase().trim(), password: form.password, redirect: false,
    });
    setLoading(false);
    if (res?.error === "TOO_MANY_ATTEMPTS") { setError("Too many failed attempts. Try again in 15 minutes."); return; }
    if (res?.error) { setError("Invalid email or password."); return; }
    router.push("/dashboard");
    router.refresh();
  }

  async function handleGoogle() {
    setGLoading(true);
    await signIn("google", { callbackUrl: "/dashboard" });
  }

  return (
    <div className="w-full max-w-md fade-in">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4 font-black text-white text-xl"
          style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)" }}>NT</div>
        <h1 className="text-2xl font-bold text-white">Welcome to NeuraTutor</h1>
        <p className="mt-1 text-sm" style={{ color: "#6b7280" }}>Your AI-powered NEET companion</p>
      </div>

      <div className="card space-y-4">
        <button onClick={handleGoogle} disabled={gLoading}
          className="w-full flex items-center justify-center gap-3 py-3 rounded-xl font-semibold text-sm transition-all"
          style={{ background: "white", color: "#1f1f1f" }}>
          {gLoading ? <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" /> : (
            <svg width="18" height="18" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
          )}
          {gLoading ? "Redirecting..." : "Continue with Google"}
        </button>

        <div className="flex items-center gap-3">
          <div className="flex-1 h-px" style={{ background: "#2d2d44" }} />
          <span className="text-xs" style={{ color: "#4a4a6a" }}>admin email login</span>
          <div className="flex-1 h-px" style={{ background: "#2d2d44" }} />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input className="input" type="email" placeholder="Email" required
            value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input className="input" type="password" placeholder="Password" required
            value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />

          {success && <div className="text-sm px-3 py-2 rounded-lg" style={{ background: "#05291680", color: "#4ade80" }}>✓ {success}</div>}
          {error   && <div className="text-sm px-3 py-2 rounded-lg" style={{ background: "#2d050580", color: "#f87171" }}>{error}</div>}

          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading ? "Signing in..." : "Sign In with Email"}
          </button>
        </form>
      </div>

      <p className="text-center text-sm mt-4" style={{ color: "#6b7280" }}>
        New student? <Link href="/register" style={{ color: "#a5b4fc" }}>Create account</Link>
      </p>
      <p className="text-center text-xs mt-6" style={{ color: "#2d2d44" }}>© {new Date().getFullYear()} NeuraTutor</p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4"
      style={{ background: "radial-gradient(ellipse at 50% 0%, #6366f115 0%, #0f0f13 70%)" }}>
      <Suspense fallback={
        <div className="text-white text-center">
          <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Loading...
        </div>
      }>
        <LoginForm />
      </Suspense>
    </div>
  );
}