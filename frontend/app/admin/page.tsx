"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AdminDashboard() {
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      router.replace("/login");
    }
  }, [router]);

  // =========================
  // Logout
  // =========================
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    router.replace("/login");
    router.refresh();
  };

  return (
    <main className="min-h-screen bg-slate-950 p-8 text-white">
      <div className="max-w-4xl mx-auto">

        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">
              Admin Dashboard
            </h1>

            <p className="text-slate-400">
              Welcome to Examination Management System
            </p>
          </div>

          {/* Logout Button */}
          <button
            onClick={handleLogout}
            className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg font-semibold transition"
          >
            Logout
          </button>
        </div>

        {/* Dashboard Cards - Vertical */}
        <div className="flex flex-col gap-6">

          {/* Manage Users */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-lg">
            <h2 className="text-xl font-semibold mb-2 text-white">
              Manage Users
            </h2>

            <p className="text-slate-400 mb-4">
              Create and manage students and teachers.
            </p>

            <button
              onClick={() => router.push("/admin/users")}
              className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg transition"
            >
              Manage Users
            </button>
          </div>

          {/* Manage Exams */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-lg">
            <h2 className="text-xl font-semibold mb-2 text-white">
              Manage Exams
            </h2>

            <p className="text-slate-400 mb-4">
              Create exams, add questions and publish exams.
            </p>

            <button
              onClick={() => router.push("/admin/exams")}
              className="bg-green-600 hover:bg-green-700 text-white px-5 py-2 rounded-lg transition"
            >
              Manage Exams
            </button>
          </div>

          {/* Results */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-lg">
            <h2 className="text-xl font-semibold mb-2 text-white">
              Results
            </h2>

            <p className="text-slate-400 mb-4">
              View examination results.
            </p>

            <button
              onClick={() => router.push("/admin/results")}
              className="bg-purple-600 hover:bg-purple-700 text-white px-5 py-2 rounded-lg transition"
            >
              View Results
            </button>
          </div>

        </div>
      </div>
    </main>
  );
}