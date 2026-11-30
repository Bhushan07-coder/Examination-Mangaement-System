"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

type Student = {
  _id?: string;
  name?: string;
  email?: string;
};

type Exam = {
  _id?: string;
  title?: string;
  subject?: string;
  totalMarks?: number;
  duration?: number;
};

type Answer = {
  questionId?: string;
  selectedAnswer?: string;
  isCorrect?: boolean;
  marks?: number;
};

type ResultData = {
  _id?: string;
  student?: Student;
  exam?: Exam;
  totalMarks: number;
  obtainedMarks: number;
  attemptedQuestions?: number;
  correctAnswers?: number;
  wrongAnswers?: number;
  totalQuestions?: number;
  submittedAt?: string;
  createdAt?: string;
  answers?: Answer[];
};

export default function StudentResultPage() {
  const params = useParams();
  const router = useRouter();

  const examId = params.examId as string;

  const [result, setResult] = useState<ResultData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchResult = async () => {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          router.replace("/login");
          return;
        }

        const response = await fetch(
          `http://localhost:5001/api/student/results/${examId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          setError(data.message || "Failed to load result.");
          return;
        }

        setResult(data.result || data);
      } catch (error) {
        console.error(error);
        setError("Unable to connect to backend.");
      } finally {
        setLoading(false);
      }
    };

    fetchResult();
  }, [examId, router]);

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-100 flex items-center justify-center">
        <p className="text-xl font-semibold text-gray-800">
          Loading Result...
        </p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-gray-100 flex items-center justify-center p-6">
        <div className="bg-white shadow-lg rounded-xl p-8 max-w-lg w-full text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">
            Result Error
          </h1>

          <p className="text-gray-700 mb-6">
            {error}
          </p>

          <button
            onClick={() => router.push("/dashboard")}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg"
          >
            Back to Dashboard
          </button>
        </div>
      </main>
    );
  }

  if (!result) {
    return (
      <main className="min-h-screen bg-gray-100 flex items-center justify-center">
        <p className="text-gray-700">
          Result not found.
        </p>
      </main>
    );
  }

  const percentage =
    result.totalMarks > 0
      ? (result.obtainedMarks / result.totalMarks) * 100
      : 0;

  const passed = percentage >= 40;

  const answers = result.answers || [];

  const attemptedQuestions =
    result.attemptedQuestions ??
    answers.filter(
      (answer) =>
        answer.selectedAnswer !== undefined &&
        answer.selectedAnswer !== ""
    ).length;

  const correctAnswers =
    result.correctAnswers ??
    answers.filter((answer) => answer.isCorrect === true).length;

  const wrongAnswers =
    result.wrongAnswers ??
    Math.max(attemptedQuestions - correctAnswers, 0);

  const totalQuestions =
    result.totalQuestions ??
    answers.length;

  return (
    <main className="min-h-screen bg-gray-100 py-10 px-4">
      <div className="max-w-3xl mx-auto">

        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">

          <div className="bg-slate-900 text-white p-8 text-center">
            <h1 className="text-3xl font-bold">
              Examination Result
            </h1>

            {result.exam?.title && (
              <p className="text-gray-300 mt-2">
                {result.exam.title}
              </p>
            )}

            {result.exam?.subject && (
              <p className="text-gray-400 mt-1">
                Subject: {result.exam.subject}
              </p>
            )}
          </div>

          <div className="p-8">

            {result.student?.name && (
              <div className="mb-6">
                <p className="text-gray-500 text-sm">
                  Student
                </p>

                <p className="text-xl font-semibold text-gray-800">
                  {result.student.name}
                </p>

                {result.student.email && (
                  <p className="text-gray-500">
                    {result.student.email}
                  </p>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

              <div className="bg-blue-50 border border-blue-200 rounded-xl p-5">
                <p className="text-gray-600">
                  Obtained Marks
                </p>

                <p className="text-3xl font-bold text-blue-700 mt-2">
                  {result.obtainedMarks} / {result.totalMarks}
                </p>
              </div>

              <div className="bg-purple-50 border border-purple-200 rounded-xl p-5">
                <p className="text-gray-600">
                  Percentage
                </p>

                <p className="text-3xl font-bold text-purple-700 mt-2">
                  {percentage.toFixed(1)}%
                </p>
              </div>

            </div>

            <div className="mt-6 bg-gray-50 rounded-xl p-5 space-y-3 text-gray-700">

              <p>
                Attempted Questions:{" "}
                <span className="font-semibold">
                  {attemptedQuestions}
                  {totalQuestions > 0
                    ? ` / ${totalQuestions}`
                    : ""}
                </span>
              </p>

              <p>
                Correct Answers:{" "}
                <span className="font-semibold text-green-600">
                  {correctAnswers}
                </span>
              </p>

              <p>
                Wrong Answers:{" "}
                <span className="font-semibold text-red-600">
                  {wrongAnswers}
                </span>
              </p>

            </div>

            <div className="text-center mt-8">

              <span
                className={`inline-block px-8 py-3 rounded-full text-xl font-bold ${
                  passed
                    ? "bg-green-100 text-green-700"
                    : "bg-red-100 text-red-700"
                }`}
              >
                {passed ? "PASS" : "FAIL"}
              </span>

            </div>

            <button
              onClick={() => router.push("/dashboard")}
              className="w-full mt-8 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-semibold"
            >
              Back to Dashboard
            </button>

          </div>
        </div>

      </div>
    </main>
  );
}