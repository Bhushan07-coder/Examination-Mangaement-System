"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

// ======================================================
// TYPES
// ======================================================

type Exam = {
  _id: string;
  title: string;
  subject: string;
  department?: string;
  duration: number;
  totalMarks: number;
  status: string;
  canAttempt: boolean;

  // NEW
  alreadyAttempted?: boolean;
  resultId?: string | null;
  accessMessage?: string;
};

type ResultExam = {
  _id: string;
  title: string;
  subject: string;
  department?: string;
  totalMarks: number;
  duration: number;
};

type ResultItem = {
  _id: string;
  exam: ResultExam | null;
  totalMarks: number;
  obtainedMarks: number;
  attemptedQuestions: number;
  correctAnswers: number;
  wrongAnswers: number;
  totalQuestions: number;
  percentage: number;
  status: string;
  submittedAt: string;
};

// ======================================================
// PAGE
// ======================================================

export default function StudentDashboard() {
  const router = useRouter();

  const [exams, setExams] = useState<Exam[]>([]);
  const [results, setResults] = useState<ResultItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [studentName, setStudentName] =
    useState("Student");

  const [
    studentDepartment,
    setStudentDepartment,
  ] = useState("");

  const [error, setError] = useState("");
  const [resultError, setResultError] =
    useState("");

  // ======================================================
  // LOAD DASHBOARD
  // ======================================================

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const token =
          localStorage.getItem("token");

        if (!token) {
          router.replace("/login");
          return;
        }

        setLoading(true);
        setError("");
        setResultError("");

        // ==================================================
        // GET STUDENT PROFILE
        // ==================================================

        try {
          const storedUser =
            localStorage.getItem("user");

          if (storedUser) {
            try {
              const parsedUser =
                JSON.parse(storedUser);

              if (parsedUser?.name) {
                setStudentName(
                  parsedUser.name
                );
              }

              if (
                parsedUser?.department
              ) {
                setStudentDepartment(
                  parsedUser.department
                );
              }
            } catch {
              console.log(
                "Stored user data could not be parsed."
              );
            }
          }

          const profileResponse =
            await fetch(
              "http://localhost:5001/api/profile",
              {
                headers: {
                  Authorization:
                    `Bearer ${token}`,
                },
              }
            );

          const profileData =
            await profileResponse.json();

          if (profileResponse.ok) {
            const profile =
              profileData?.user ||
              profileData?.student ||
              profileData;

            const name =
              profileData?.name ||
              profile?.name ||
              "Student";

            const department =
              profileData?.department ||
              profile?.department ||
              "";

            setStudentName(name);

            if (department) {
              setStudentDepartment(
                department
              );
            }
          } else {
            console.log(
              "Profile could not be loaded:",
              profileData?.message
            );
          }
        } catch (profileError) {
          console.log(
            "Unable to load student profile:",
            profileError
          );
        }

        // ==================================================
        // FETCH AVAILABLE EXAMS
        // ==================================================

        try {
          const examResponse =
            await fetch(
              "http://localhost:5001/api/student/exams",
              {
                headers: {
                  Authorization:
                    `Bearer ${token}`,
                },
              }
            );

          const examData =
            await examResponse.json();

          if (!examResponse.ok) {
            setError(
              examData.message ||
                "Failed to load exams"
            );
          } else {
            setExams(
              examData.exams || []
            );

            // Use department directly from backend
            if (
              examData.studentDepartment
            ) {
              setStudentDepartment(
                examData.studentDepartment
              );
            }
          }
        } catch (examError) {
          console.error(
            "Exam loading error:",
            examError
          );

          setError(
            "Unable to load examinations."
          );
        }

        // ==================================================
        // FETCH PREVIOUS RESULTS
        // ==================================================

        try {
          const resultResponse =
            await fetch(
              "http://localhost:5001/api/student/results",
              {
                headers: {
                  Authorization:
                    `Bearer ${token}`,
                },
              }
            );

          const resultData =
            await resultResponse.json();

          if (!resultResponse.ok) {
            setResultError(
              resultData.message ||
                "Failed to load previous results"
            );
          } else {
            setResults(
              resultData.results || []
            );
          }
        } catch (resultFetchError) {
          console.error(
            "Result loading error:",
            resultFetchError
          );

          setResultError(
            "Unable to load previous results."
          );
        }
      } catch (mainError) {
        console.error(mainError);

        setError(
          "Unable to connect to backend."
        );
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, [router]);

  // ======================================================
  // DASHBOARD CALCULATIONS
  // ======================================================

  const availableExamCount =
    useMemo(() => {
      return exams.filter(
        (exam) =>
          exam.canAttempt &&
          !exam.alreadyAttempted
      ).length;
    }, [exams]);

  const completedExamCount =
    results.length;

  const averageScore =
    useMemo(() => {
      if (
        results.length === 0
      ) {
        return 0;
      }

      const total =
        results.reduce(
          (sum, result) => {
            const percentage =
              typeof result.percentage ===
              "number"
                ? result.percentage
                : result.totalMarks > 0
                ? (result.obtainedMarks /
                    result.totalMarks) *
                  100
                : 0;

            return (
              sum + percentage
            );
          },
          0
        );

      return Math.round(
        total / results.length
      );
    }, [results]);

  const bestScore =
    useMemo(() => {
      if (
        results.length === 0
      ) {
        return 0;
      }

      return Math.round(
        Math.max(
          ...results.map(
            (result) => {
              if (
                typeof result.percentage ===
                "number"
              ) {
                return result.percentage;
              }

              if (
                result.totalMarks > 0
              ) {
                return (
                  (result.obtainedMarks /
                    result.totalMarks) *
                  100
                );
              }

              return 0;
            }
          )
        )
      );
    }, [results]);

  // ======================================================
  // LOGOUT
  // ======================================================

  const handleLogout = () => {
    localStorage.removeItem(
      "token"
    );

    localStorage.removeItem(
      "user"
    );

    router.replace("/login");
  };

  // ======================================================
  // HELPERS
  // ======================================================

  const formatDate = (
    date?: string
  ) => {
    if (!date) {
      return "-";
    }

    return new Date(
      date
    ).toLocaleString(
      "en-IN",
      {
        dateStyle:
          "medium",
        timeStyle:
          "short",
      }
    );
  };

  const getGreeting = () => {
    const hour =
      new Date().getHours();

    if (hour < 12) {
      return "Good Morning";
    }

    if (hour < 17) {
      return "Good Afternoon";
    }

    return "Good Evening";
  };

  const getInitials = (
    name: string
  ) => {
    const words = name
      .trim()
      .split(" ")
      .filter(Boolean);

    if (
      words.length === 0
    ) {
      return "S";
    }

    if (
      words.length === 1
    ) {
      return words[0]
        .charAt(0)
        .toUpperCase();
    }

    return (
      words[0].charAt(0) +
      words[
        words.length - 1
      ].charAt(0)
    ).toUpperCase();
  };

  const getPercentage = (
    result: ResultItem
  ) => {
    if (
      typeof result.percentage ===
      "number"
    ) {
      return Math.round(
        result.percentage
      );
    }

    if (
      result.totalMarks > 0
    ) {
      return Math.round(
        (result.obtainedMarks /
          result.totalMarks) *
          100
      );
    }

    return 0;
  };

  // ======================================================
  // LOADING SCREEN
  // ======================================================

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 flex items-center justify-center px-6">
        <div className="text-center">
          <div className="w-14 h-14 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto" />

          <h2 className="text-xl font-bold text-slate-800 mt-5">
            Loading Dashboard
          </h2>

          <p className="text-slate-500 mt-2">
            Preparing your
            examination portal...
          </p>
        </div>
      </main>
    );
  }

  // ======================================================
  // PAGE
  // ======================================================

  return (
    <main className="min-h-screen bg-slate-50">
      {/* NAVBAR */}

      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center text-white font-black text-xl shadow-md">
              EMS
            </div>

            <div>
              <h1 className="text-lg sm:text-xl font-black text-slate-900">
                Examination
                Management System
              </h1>

              <p className="text-sm text-slate-500 mt-0.5">
                Student Portal
              </p>
            </div>
          </div>

          <button
            onClick={
              handleLogout
            }
            className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-bold px-4 sm:px-6 py-2.5 rounded-xl transition-all duration-200 hover:shadow-lg"
          >
            <span>↪</span>

            <span className="hidden sm:inline">
              Logout
            </span>
          </button>
        </div>
      </header>

      {/* MAIN CONTENT */}

      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-8">
        {/* WELCOME BANNER */}

        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-purple-700 text-white shadow-xl">
          <div className="absolute -right-16 -top-20 w-64 h-64 bg-white/10 rounded-full" />

          <div className="absolute right-36 -bottom-24 w-52 h-52 bg-white/10 rounded-full" />

          <div className="relative p-7 sm:p-10">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
              <div>
                <p className="text-indigo-100 font-medium">
                  {getGreeting()}{" "}
                  👋
                </p>

                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black mt-2 tracking-tight">
                  Welcome,{" "}
                  {studentName.toUpperCase()}
                </h2>

                <p className="text-indigo-100 text-base sm:text-lg mt-4 max-w-2xl leading-relaxed">
                  Manage your
                  examinations,
                  check available
                  tests and review
                  your academic
                  performance from
                  one place.
                </p>

                <div className="flex flex-wrap gap-3 mt-6">
                  <span className="bg-white/15 border border-white/20 backdrop-blur-sm px-4 py-2 rounded-full text-sm font-semibold">
                    🎓 Student
                  </span>

                  {studentDepartment && (
                    <span className="bg-white/15 border border-white/20 backdrop-blur-sm px-4 py-2 rounded-full text-sm font-semibold">
                      📚{" "}
                      {
                        studentDepartment
                      }
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-4 bg-white/10 border border-white/20 backdrop-blur-sm rounded-2xl p-5 lg:min-w-[260px]">
                <div className="w-16 h-16 flex-shrink-0 rounded-2xl bg-white text-indigo-700 flex items-center justify-center font-black text-2xl shadow-lg">
                  {getInitials(
                    studentName
                  )}
                </div>

                <div>
                  <p className="text-xs uppercase tracking-widest text-indigo-200">
                    Logged in as
                  </p>

                  <p className="font-bold text-lg mt-1">
                    {
                      studentName
                    }
                  </p>

                  <p className="text-indigo-200 text-sm">
                    {studentDepartment ||
                      "Student Account"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* STATISTICS */}

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mt-8">
          <div className="group bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-500">
                  Available
                  Exams
                </p>

                <p className="text-3xl font-black text-slate-900 mt-2">
                  {
                    availableExamCount
                  }
                </p>
              </div>

              <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center text-2xl">
                📝
              </div>
            </div>

            <p className="text-xs text-slate-400 mt-4">
              Exams currently
              available to attempt
            </p>
          </div>

          <div className="group bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-500">
                  Exams Completed
                </p>

                <p className="text-3xl font-black text-slate-900 mt-2">
                  {
                    completedExamCount
                  }
                </p>
              </div>

              <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center text-2xl">
                ✅
              </div>
            </div>

            <p className="text-xs text-slate-400 mt-4">
              Total examinations
              submitted
            </p>
          </div>

          <div className="group bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-500">
                  Average Score
                </p>

                <p className="text-3xl font-black text-slate-900 mt-2">
                  {averageScore}%
                </p>
              </div>

              <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center text-2xl">
                📊
              </div>
            </div>

            <p className="text-xs text-slate-400 mt-4">
              Average
              performance
              across exams
            </p>
          </div>

          <div className="group bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-500">
                  Best Score
                </p>

                <p className="text-3xl font-black text-slate-900 mt-2">
                  {bestScore}%
                </p>
              </div>

              <div className="w-12 h-12 rounded-xl bg-purple-50 flex items-center justify-center text-2xl">
                🏆
              </div>
            </div>

            <p className="text-xs text-slate-400 mt-4">
              Your highest
              examination score
            </p>
          </div>
        </div>

        {/* AVAILABLE EXAMINATIONS */}

        <div className="mt-14">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-7">
            <div>
              <p className="text-indigo-600 text-sm font-bold uppercase tracking-wider">
                Examinations
              </p>

              <h3 className="text-3xl font-black text-slate-900 mt-1">
                Available
                Examinations
              </h3>

              <p className="text-slate-500 mt-2">
                Select an available
                examination to
                begin your test.
              </p>
            </div>

            <div className="bg-indigo-50 text-indigo-700 font-bold px-4 py-2 rounded-xl text-sm">
              {
                availableExamCount
              }{" "}
              Available
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl px-5 py-4 mb-6 flex items-start gap-3">
              <span className="text-xl">
                ⚠️
              </span>

              <div>
                <p className="font-bold">
                  Unable to load
                  examinations
                </p>

                <p className="text-sm mt-1">
                  {error}
                </p>
              </div>
            </div>
          )}

          {!error &&
          exams.length ===
            0 ? (
            <div className="bg-white border border-slate-200 rounded-3xl shadow-sm p-10 sm:p-14 text-center">
              <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center text-4xl mx-auto">
                📝
              </div>

              <h4 className="text-2xl font-black text-slate-900 mt-5">
                No Exams
                Available
              </h4>

              <p className="text-slate-500 max-w-lg mx-auto mt-2">
                There are
                currently no
                published
                examinations
                available for your
                department.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {exams.map(
                (exam) => (
                  <div
                    key={
                      exam._id
                    }
                    className="bg-white border border-slate-200 rounded-3xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden"
                  >
                    <div
                      className={`h-1.5 ${
                        exam.alreadyAttempted
                          ? "bg-emerald-500"
                          : exam.canAttempt
                          ? "bg-indigo-600"
                          : "bg-slate-300"
                      }`}
                    />

                    <div className="p-6 sm:p-7">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex gap-4">
                          <div
                            className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl flex-shrink-0 ${
                              exam.alreadyAttempted
                                ? "bg-emerald-50"
                                : exam.canAttempt
                                ? "bg-indigo-50"
                                : "bg-slate-100"
                            }`}
                          >
                            📘
                          </div>

                          <div>
                            <h4 className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">
                              {
                                exam.title
                              }
                            </h4>

                            <p className="text-indigo-600 font-bold mt-1">
                              {
                                exam.subject
                              }
                            </p>
                          </div>
                        </div>

                        <span
                          className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap ${
                            exam.alreadyAttempted
                              ? "bg-emerald-50 text-emerald-700"
                              : exam.canAttempt
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {exam.alreadyAttempted
                            ? "✅ Completed"
                            : exam.canAttempt
                            ? "● Available"
                            : "🔒 Locked"}
                        </span>
                      </div>

                      {exam.department && (
                        <div className="mt-5 flex items-center gap-2 text-sm text-slate-600">
                          <span>
                            🏫
                          </span>

                          <span>
                            Department:
                          </span>

                          <span className="font-bold text-slate-800">
                            {
                              exam.department
                            }
                          </span>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-4 mt-6">
                        <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4">
                          <div className="text-xl mb-2">
                            ⏱️
                          </div>

                          <p className="text-xs uppercase tracking-wide font-semibold text-slate-400">
                            Duration
                          </p>

                          <p className="font-black text-slate-800 mt-1">
                            {
                              exam.duration
                            }{" "}
                            Minutes
                          </p>
                        </div>

                        <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4">
                          <div className="text-xl mb-2">
                            🎯
                          </div>

                          <p className="text-xs uppercase tracking-wide font-semibold text-slate-400">
                            Total Marks
                          </p>

                          <p className="font-black text-slate-800 mt-1">
                            {
                              exam.totalMarks
                            }{" "}
                            Marks
                          </p>
                        </div>
                      </div>

                      {/* ALREADY ATTEMPTED */}

                      {exam.alreadyAttempted ? (
                        <div className="mt-6">
                          <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl px-4 py-3 text-sm text-center">
                            ✅ You have
                            already
                            attempted this
                            examination.
                            Multiple
                            attempts are
                            not allowed.
                          </div>

                          <button
                            onClick={() =>
                              router.push(
                                `/result/${exam._id}`
                              )
                            }
                            className="w-full mt-3 bg-slate-900 hover:bg-indigo-600 text-white font-black py-4 rounded-2xl transition-all duration-200 hover:shadow-lg"
                          >
                            View Result →
                          </button>
                        </div>
                      ) : exam.canAttempt ? (
                        /* AVAILABLE */

                        <button
                          onClick={() =>
                            router.push(
                              `/exam/${exam._id}`
                            )
                          }
                          className="w-full mt-6 bg-indigo-600 hover:bg-indigo-700 text-white font-black py-4 rounded-2xl transition-all duration-200 hover:shadow-lg flex items-center justify-center gap-2"
                        >
                          Start Examination
                          <span>
                            →
                          </span>
                        </button>
                      ) : (
                        /* DEPARTMENT LOCK */

                        <div className="mt-6">
                          <div className="bg-red-50 border border-red-100 text-red-700 rounded-xl px-4 py-3 text-sm text-center">
                            🔒{" "}
                            {exam.accessMessage ||
                              `This examination is only available for ${
                                exam.department ||
                                "another department"
                              } students.`}
                          </div>

                          <button
                            disabled
                            className="w-full mt-3 bg-slate-200 text-slate-500 font-bold py-4 rounded-2xl cursor-not-allowed"
                          >
                            🔒
                            Examination
                            Locked
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )
              )}
            </div>
          )}
        </div>

        {/* PREVIOUS RESULTS */}

        <div className="mt-16 pb-12">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-7">
            <div>
              <p className="text-purple-600 text-sm font-bold uppercase tracking-wider">
                Performance
              </p>

              <h3 className="text-3xl font-black text-slate-900 mt-1">
                My Previous
                Results
              </h3>

              <p className="text-slate-500 mt-2">
                Review your
                examination
                history and
                performance.
              </p>
            </div>

            <div className="bg-purple-50 text-purple-700 font-bold px-4 py-2 rounded-xl text-sm">
              {results.length}{" "}
              Completed
            </div>
          </div>

          {resultError && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl px-5 py-4 mb-6">
              <p className="font-bold">
                Unable to load
                results
              </p>

              <p className="text-sm mt-1">
                {
                  resultError
                }
              </p>
            </div>
          )}

          {!resultError &&
            results.length ===
              0 && (
              <div className="bg-white border border-slate-200 rounded-3xl shadow-sm p-10 sm:p-14 text-center">
                <div className="w-20 h-20 bg-purple-50 rounded-full flex items-center justify-center text-4xl mx-auto">
                  📊
                </div>

                <h4 className="text-2xl font-black text-slate-900 mt-5">
                  No Previous
                  Results
                </h4>

                <p className="text-slate-500 mt-2">
                  Complete an
                  examination and
                  your result will
                  appear here.
                </p>
              </div>
            )}

          {results.length >
            0 && (
            <div className="space-y-5">
              {results.map(
                (result) => {
                  const passed =
                    result.status
                      ?.toUpperCase()
                      .trim() ===
                    "PASS";

                  const percentage =
                    getPercentage(
                      result
                    );

                  return (
                    <div
                      key={
                        result._id
                      }
                      className="bg-white border border-slate-200 rounded-3xl shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden"
                    >
                      <div className="p-6 sm:p-7">
                        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                          <div className="flex gap-4">
                            <div
                              className={`w-14 h-14 rounded-2xl flex-shrink-0 flex items-center justify-center text-2xl ${
                                passed
                                  ? "bg-emerald-50"
                                  : "bg-red-50"
                              }`}
                            >
                              {passed
                                ? "🏆"
                                : "📄"}
                            </div>

                            <div>
                              <h4 className="text-xl font-black text-slate-900">
                                {result
                                  .exam
                                  ?.title ||
                                  "Exam Record"}
                              </h4>

                              <p className="text-indigo-600 font-bold mt-1">
                                {result
                                  .exam
                                  ?.subject ||
                                  "Subject unavailable"}
                              </p>

                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-sm text-slate-500">
                                {result
                                  .exam
                                  ?.department && (
                                  <span>
                                    🏫{" "}
                                    {
                                      result
                                        .exam
                                        .department
                                    }
                                  </span>
                                )}

                                <span>
                                  📅{" "}
                                  {formatDate(
                                    result.submittedAt
                                  )}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-4">
                            <div className="text-right">
                              <p className="text-sm text-slate-500">
                                Score
                              </p>

                              <p className="text-3xl font-black text-slate-900">
                                {
                                  percentage
                                }
                                %
                              </p>
                            </div>

                            <span
                              className={`px-5 py-2.5 rounded-full text-sm font-black ${
                                passed
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-red-100 text-red-700"
                              }`}
                            >
                              {
                                result.status
                              }
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-7">
                          <div className="bg-indigo-50 rounded-xl p-3 text-center">
                            <p className="text-xs text-slate-500">
                              Marks
                            </p>

                            <p className="font-black text-indigo-700 mt-1">
                              {
                                result.obtainedMarks
                              }
                              /
                              {
                                result.totalMarks
                              }
                            </p>
                          </div>

                          <div className="bg-purple-50 rounded-xl p-3 text-center">
                            <p className="text-xs text-slate-500">
                              Percentage
                            </p>

                            <p className="font-black text-purple-700 mt-1">
                              {
                                percentage
                              }
                              %
                            </p>
                          </div>

                          <div className="bg-amber-50 rounded-xl p-3 text-center">
                            <p className="text-xs text-slate-500">
                              Attempted
                            </p>

                            <p className="font-black text-amber-700 mt-1">
                              {
                                result.attemptedQuestions
                              }
                              /
                              {
                                result.totalQuestions
                              }
                            </p>
                          </div>

                          <div className="bg-emerald-50 rounded-xl p-3 text-center">
                            <p className="text-xs text-slate-500">
                              Correct
                            </p>

                            <p className="font-black text-emerald-700 mt-1">
                              {
                                result.correctAnswers
                              }
                            </p>
                          </div>

                          <div className="bg-red-50 rounded-xl p-3 text-center">
                            <p className="text-xs text-slate-500">
                              Wrong
                            </p>

                            <p className="font-black text-red-700 mt-1">
                              {
                                result.wrongAnswers
                              }
                            </p>
                          </div>

                          <div className="bg-slate-100 rounded-xl p-3 text-center">
                            <p className="text-xs text-slate-500">
                              Questions
                            </p>

                            <p className="font-black text-slate-800 mt-1">
                              {
                                result.totalQuestions
                              }
                            </p>
                          </div>
                        </div>

                        <div className="mt-6">
                          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
                            <span>
                              Performance
                            </span>

                            <span>
                              {
                                percentage
                              }
                              %
                            </span>
                          </div>

                          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                passed
                                  ? "bg-emerald-500"
                                  : "bg-red-500"
                              }`}
                              style={{
                                width:
                                  `${Math.min(
                                    Math.max(
                                      percentage,
                                      0
                                    ),
                                    100
                                  )}%`,
                              }}
                            />
                          </div>
                        </div>

                        {result.exam
                          ?._id && (
                          <button
                            onClick={() =>
                              router.push(
                                `/result/${result.exam?._id}`
                              )
                            }
                            className="w-full sm:w-auto mt-6 bg-slate-900 hover:bg-indigo-600 text-white font-bold px-7 py-3 rounded-xl transition-all duration-200"
                          >
                            View Full
                            Result →
                          </button>
                        )}
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          )}
        </div>
      </section>

      <footer className="bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-6 text-center">
          <p className="text-sm text-slate-500">
            Examination
            Management System
            • Student Portal
          </p>
        </div>
      </footer>
    </main>
  );
}