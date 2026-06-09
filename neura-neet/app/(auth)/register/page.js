"use client";
import { useState }  from "react";
import { useRouter } from "next/navigation";
import Link          from "next/link";

export default function RegisterPage() {
  const router = useRouter();
  const [form,    setForm]    = useState({ name: "", email: "", password: "", confirm: "" });
  const [error,   setError]   = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm) { setError("Passwords do not match"); return; }
    if (form.password.length < 8)       { setError("Password must be at least 8 characters"); return; }

    setLoading(true);
    const res  = await fetch("/api/auth/register", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body:   JSON.stringify({ name: form.name, email: form.email, password: form.password }),
    });
    const data = await res.json();
    setLoading(false);

    if (!res.ok) { setError(data.error || "Registration failed"); return; }
    router.push("/login?registered=1");
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4"
      style={{ background: "radial-gradient(ellipse at 50% 0%, #6366f115 0%, #0f0f13 70%)" }}>
      <div className="w-full max-w-md fade-in">

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4 font-black text-white text-xl"
            style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)" }}>NT</div>
          <h1 className="text-2xl font-bold text-white">Join NeuraTutor</h1>
          <p className="mt-1 text-sm" style={{ color: "#6b7280" }}>Start your NEET journey with AI</p>
        </div>

        <div className="card">
          <form onSubmit={handleSubmit} className="space-y-4">
            {[
              { key: "name",     label: "Full Name",        type: "text",     placeholder: "Rahul Sharma" },
              { key: "email",    label: "Email",            type: "email",    placeholder: "you@example.com" },
              { key: "password", label: "Password",         type: "password", placeholder: "Min 8 characters" },
              { key: "confirm",  label: "Confirm Password", type: "password", placeholder: "Repeat password" },
            ].map(({ key, label, type, placeholder }) => (
              <div key={key}>
                <label className="block text-sm font-medium mb-2" style={{ color: "#a5b4fc" }}>{label}</label>
                <input className="input" type={type} placeholder={placeholder} required
                  value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
              </div>
            ))}

            {error && (
              <div className="text-sm px-3 py-2 rounded-lg"
                style={{ background: "#2d050580", color: "#f87171", border: "1px solid #f8717130" }}>
                {error}
              </div>
            )}

            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? "Creating account..." : "Create Account"}
            </button>
          </form>

          <p className="mt-4 text-center text-sm" style={{ color: "#6b7280" }}>
            Already have an account?{" "}
            <Link href="/login" className="font-medium" style={{ color: "#a5b4fc" }}>Sign in</Link>
          </p>
        </div>

        <p className="text-center text-xs mt-6" style={{ color: "#2d2d44" }}>
          © {new Date().getFullYear()} NeuraTutor. All rights reserved.
        </p>
      </div>
    </div>
  );
}
