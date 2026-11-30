"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage("");

    try {
      const response = await fetch("http://localhost:5001/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Login failed");
        return;
      }

     const role = (data.role || data.user?.role || "")
  .toString()
  .trim()
  .toLowerCase();

console.log("LOGIN RESPONSE:", data);
console.log("USER ROLE:", role);

if (!role) {
  setMessage("Login successful, but user role was not received.");
  return;
}

localStorage.setItem("token", data.token);
localStorage.setItem("role", role);

if (role === "admin") {
  router.push("/admin");
} else if (role === "teacher") {
  router.push("/teacher");
} else if (role === "student") {
  router.push("/dashboard");
} else {
  setMessage(`Unknown user role: ${role}`);
}
    } catch {
      setMessage("Cannot connect to server");
    }
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-gradient-to-br from-slate-950 via-violet-950 to-indigo-950 flex items-center justify-center p-6">

      {/* Background Glow */}
      <div className="absolute -top-24 -left-24 w-80 h-80 bg-purple-600/40 rounded-full blur-3xl animate-pulse" />
      <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-blue-600/40 rounded-full blur-3xl animate-pulse" />
      <div className="absolute top-1/3 right-1/4 w-64 h-64 bg-pink-500/20 rounded-full blur-3xl animate-pulse" />

      {/* Floating Dots */}
      <div className="absolute top-20 left-20 w-4 h-4 bg-violet-400 rounded-full animate-bounce" />
      <div className="absolute bottom-24 right-32 w-3 h-3 bg-blue-300 rounded-full animate-bounce" />
      <div className="absolute top-32 right-20 w-2 h-2 bg-pink-300 rounded-full animate-pulse" />

      {/* Login Card */}
      <div className="relative z-10 w-full max-w-md rounded-3xl bg-gradient-to-br from-white/20 to-white/5 p-[1px] shadow-2xl">

        <div className="rounded-3xl bg-slate-950/80 backdrop-blur-2xl p-8 border border-white/10 transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl hover:shadow-violet-500/20">

          {/* DAV University Logo */}
          <div className="flex justify-center mb-5">
            <div className="w-28 h-28 rounded-2xl bg-white flex items-center justify-center shadow-xl shadow-violet-500/30 p-2">
              <img
                src="/dav-logo.jpg"
                alt="DAV University Logo"
                className="w-full h-full object-contain rounded-xl"
              />
            </div>
          </div>

          <h1 className="text-3xl font-bold text-center text-white">
            Examination
          </h1>

          <h2 className="text-xl font-semibold text-center bg-gradient-to-r from-violet-400 to-blue-400 bg-clip-text text-transparent mt-1">
            Management System
          </h2>

          <p className="text-center text-slate-400 mt-3">
            DAV University Examination Portal
          </p>

          {/* User Roles */}
          <div className="flex justify-center gap-2 mt-5">
            <span className="text-xs px-3 py-1 rounded-full bg-violet-500/10 text-violet-300 border border-violet-500/20">
              Admin
            </span>

            <span className="text-xs px-3 py-1 rounded-full bg-blue-500/10 text-blue-300 border border-blue-500/20">
              Teacher
            </span>

            <span className="text-xs px-3 py-1 rounded-full bg-pink-500/10 text-pink-300 border border-pink-500/20">
              Student
            </span>
          </div>

          <form onSubmit={handleLogin}>

            {/* Email */}
            <div className="mt-7">
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Email Address
              </label>

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
                className="w-full bg-white/5 border border-white/10 text-white placeholder:text-slate-500 rounded-xl px-4 py-3 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/20 transition-all duration-300"
              />
            </div>

            {/* Password */}
            <div className="mt-5">
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Password
              </label>

              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  className="w-full bg-white/5 border border-white/10 text-white placeholder:text-slate-500 rounded-xl px-4 py-3 pr-14 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition-all duration-300"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-xl hover:scale-110 transition-transform"
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                >
                  {showPassword ? "🙈" : "👁️"}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {message && (
              <div className="mt-4 bg-red-500/10 border border-red-500/20 rounded-xl p-3">
                <p className="text-center text-sm text-red-300">
                  {message}
                </p>
              </div>
            )}

            {/* Login Button */}
            <button
              type="submit"
              className="w-full mt-7 bg-gradient-to-r from-violet-600 via-purple-600 to-blue-600 text-white py-3.5 rounded-xl font-semibold shadow-lg shadow-violet-500/20 hover:scale-[1.03] hover:shadow-violet-500/40 active:scale-[0.98] transition-all duration-300"
            >
              Login to Dashboard →
            </button>
          </form>

          {/* Footer */}
          <div className="flex items-center justify-center gap-2 mt-6 text-xs text-slate-500">
            <span>🔒</span>
            <span>Secure DAV University Examination Portal</span>
          </div>

        </div>
      </div>
    </main>
  );
}