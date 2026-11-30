"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function TeacherDashboard() {
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      router.push("/login");
      return;
    }

    try {
      const payload = JSON.parse(atob(token.split(".")[1]));

      if (payload.role !== "teacher") {
        router.push("/login");
      }
    } catch (error) {
      console.error("Invalid token");
      router.push("/login");
    }
  }, [router]);

  return (
    <main className="min-h-screen bg-slate-950 p-8 text-white">
      <div className="mx-auto max-w-4xl">

        <h1 className="text-3xl font-bold mb-2">
          Teacher Dashboard
        </h1>

        <p className="text-slate-400 mb-8">
          Welcome to Examination Management System
        </p>

        <div className="flex flex-col gap-6">

          {/* Manage Exams */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-lg">
            <h2 className="text-xl font-semibold mb-2">
              Manage Exams
            </h2>

            <p className="text-slate-400 mb-4">
              Create and manage examinations for students.
            </p>

            <button
              onClick={() => router.push("/teacher/exams")}
              className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg transition"
            >
              Manage Exams
            </button>
          </div>

          {/* Questions */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-lg">
            <h2 className="text-xl font-semibold mb-2">
              Manage Questions
            </h2>

            <p className="text-slate-400 mb-4">
              Add and manage questions for examinations.
            </p>

            <button
              onClick={() => router.push("/teacher/questions")}
              className="bg-green-600 hover:bg-green-700 text-white px-5 py-2 rounded-lg transition"
            >
              Manage Questions
            </button>
          </div>

          {/* Results */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-lg">
            <h2 className="text-xl font-semibold mb-2">
              Results
            </h2>

            <p className="text-slate-400 mb-4">
              View examination results of students.
            </p>

            <button
              onClick={() => router.push("/teacher/exams")}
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