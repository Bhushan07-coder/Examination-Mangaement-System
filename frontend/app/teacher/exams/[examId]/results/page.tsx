"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

type Student = {
  _id: string;
  name: string;
  email: string;
  registrationNumber?: string;
  section?: string;
  department?: string;
};

type Exam = {
  _id: string;
  title: string;
  subject: string;
  totalMarks: number;
};

type AntiCheatingReport = {
  screenshotAttempts: number;
  tabSwitches: number;
  fullscreenExits: number;
  copyAttempts: number;
  pasteAttempts: number;
  rightClickAttempts: number;
  totalSeriousViolations: number;
  totalLoggedEvents: number;
};

type ResultItem = {
  _id: string;
  student: Student | null;
  exam: Exam | null;
  totalMarks: number;
  obtainedMarks: number;
  attemptedQuestions: number;
  correctAnswers: number;
  wrongAnswers: number;
  totalQuestions: number;
  submittedAt?: string;
  antiCheating?: Partial<AntiCheatingReport>;
};

const EMPTY_REPORT: AntiCheatingReport = {
  screenshotAttempts: 0,
  tabSwitches: 0,
  fullscreenExits: 0,
  copyAttempts: 0,
  pasteAttempts: 0,
  rightClickAttempts: 0,
  totalSeriousViolations: 0,
  totalLoggedEvents: 0,
};

function formatDate(value?: string) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
  });
}

function getPercentage(result: ResultItem) {
  return result.totalMarks > 0
    ? (result.obtainedMarks / result.totalMarks) * 100
    : 0;
}

export default function TeacherExamResultsPage() {
  const params = useParams();
  const router = useRouter();

  const examIdParam = params.examId;
  const examId = Array.isArray(examIdParam)
    ? examIdParam[0]
    : examIdParam;

  const [exam, setExam] = useState<Exam | null>(null);
  const [results, setResults] = useState<ResultItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const fetchResults = async () => {
      setLoading(true);
      setError("");

      try {
        if (!examId) {
          setError("Exam ID is missing.");
          return;
        }

        const token = localStorage.getItem("token");

        if (!token) {
          router.replace("/login");
          return;
        }

        const response = await fetch(
          `http://localhost:5001/api/exams/${examId}/results`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok) {
          setError(data.message || "Failed to load results.");
          return;
        }

        setExam(data.exam || null);
        setResults(
          Array.isArray(data.results) ? data.results : []
        );
      } catch (err) {
        if (controller.signal.aborted) return;

        console.error(err);
        setError("Unable to load results from backend.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void fetchResults();

    return () => {
      controller.abort();
    };
  }, [examId, router]);

  const downloadExcel = async () => {
    if (!exam || results.length === 0 || downloading) {
      return;
    }

    setDownloading(true);
    setDownloadError("");

    try {
      const ExcelJS = (await import("exceljs")).default;

      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet("Exam Results");

      sheet.columns = [
        { header: "S.No.", key: "serial", width: 8 },
        { header: "Exam", key: "exam", width: 30 },
        { header: "Subject", key: "subject", width: 24 },
        { header: "Student Name", key: "name", width: 26 },
        {
          header: "Registration Number",
          key: "registration",
          width: 24,
        },
        { header: "Section", key: "section", width: 16 },
        { header: "Department", key: "department", width: 20 },
        { header: "Email", key: "email", width: 32 },
        {
          header: "Obtained Marks",
          key: "obtained",
          width: 18,
        },
        { header: "Total Marks", key: "total", width: 16 },
        { header: "Percentage", key: "percentage", width: 16 },
        {
          header: "Result (40% pass)",
          key: "status",
          width: 22,
        },
        {
          header: "Attempted Questions",
          key: "attempted",
          width: 24,
        },
        {
          header: "Total Questions",
          key: "questions",
          width: 20,
        },
        {
          header: "Correct Answers",
          key: "correct",
          width: 20,
        },
        { header: "Wrong Answers", key: "wrong", width: 20 },
        {
          header: "Submitted At (IST)",
          key: "submitted",
          width: 28,
        },
      ];

      results.forEach((result, index) => {
        const percentage = getPercentage(result);

        sheet.addRow({
          serial: index + 1,
          exam: exam.title,
          subject: exam.subject,
          name: result.student?.name || "Unknown Student",
          registration: String(
            result.student?.registrationNumber || "Not Assigned"
          ),
          section: result.student?.section || "Not Assigned",
          department:
            result.student?.department || "Not Assigned",
          email: result.student?.email || "Not available",
          obtained: result.obtainedMarks,
          total: result.totalMarks,
          percentage: percentage / 100,
          status: percentage >= 40 ? "PASS" : "FAIL",
          attempted: result.attemptedQuestions,
          questions: result.totalQuestions,
          correct: result.correctAnswers,
          wrong: result.wrongAnswers,
          submitted: formatDate(result.submittedAt),
        });
      });

      sheet.getColumn("registration").numFmt = "@";
      sheet.getColumn("percentage").numFmt = "0.0%";

      sheet.views = [
        {
          state: "frozen",
          ySplit: 1,
        },
      ];

      sheet.autoFilter = {
        from: "A1",
        to: "Q1",
      };

      const headerRow = sheet.getRow(1);
      headerRow.height = 32;

      headerRow.eachCell((cell) => {
        cell.font = {
          bold: true,
          color: { argb: "FFFFFFFF" },
        };

        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FF1E3A5F" },
        };

        cell.alignment = {
          vertical: "middle",
          wrapText: true,
        };
      });

      const buffer = await workbook.xlsx.writeBuffer();

      const bytes = new Uint8Array(buffer.byteLength);
      bytes.set(new Uint8Array(buffer));

      const blob = new Blob([bytes], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      const filename =
        exam.title
          .replace(/[^a-zA-Z0-9_-]+/g, "_")
          .slice(0, 80) || "Exam";

      link.href = url;
      link.download = `${filename}_Results.xlsx`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 10000);
    } catch (err) {
      console.error(err);
      setDownloadError(
        "Excel download failed. Please try again."
      );
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-950 text-white flex items-center justify-center">
        <p className="text-xl">Loading Results...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-950 text-white p-5 md:p-8">
      <div className="max-w-6xl mx-auto">
        <button
          type="button"
          onClick={() => router.push("/teacher/exams")}
          className="mb-6 text-blue-400 hover:underline"
        >
          ← Back to Exams
        </button>

        <h1 className="text-3xl font-bold mb-2">
          Exam Results
        </h1>

        {exam && (
          <div className="mb-6">
            <p className="text-xl text-gray-200">
              {exam.title}
            </p>

            <p className="text-gray-300 mt-1">
              Subject: {exam.subject}
            </p>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="bg-red-900 border border-red-700 text-red-100 p-4 rounded-lg mb-6"
          >
            {error}
          </div>
        )}

        {!error && exam && results.length > 0 && (
          <div className="mb-8">
            <button
              type="button"
              onClick={() => void downloadExcel()}
              disabled={downloading}
              className="bg-green-700 hover:bg-green-600 disabled:opacity-60 disabled:cursor-wait text-white px-6 py-3 rounded-lg font-semibold"
            >
              {downloading
                ? "Preparing Excel..."
                : "Download Excel"}
            </button>

            <p className="text-gray-300 text-sm mt-3">
              {results.length} result(s) available for download.
              Refresh this page after new submissions.
            </p>

            {results.some(
              (result) =>
                !result.student?.registrationNumber ||
                !result.student?.section ||
                !result.student?.department
            ) && (
              <p className="text-amber-200 text-sm mt-2">
                Some student details are unavailable. These
                cells will show Not Assigned.
              </p>
            )}
          </div>
        )}

        {downloadError && (
          <p
            role="alert"
            className="text-red-200 mb-6"
          >
            {downloadError}
          </p>
        )}

        {!error && results.length === 0 && (
          <div className="bg-gray-900 border border-gray-800 p-8 rounded-xl text-center">
            <p className="text-gray-200">
              No submitted results are available for this exam yet.
            </p>
          </div>
        )}

        {!error && results.length > 0 && (
          <div className="space-y-5">
            {results.map((result) => {
              const percentage = getPercentage(result);
              const passed = percentage >= 40;

              const antiCheating = {
                ...EMPTY_REPORT,
                ...result.antiCheating,
              };

              const suspicious =
                antiCheating.totalSeriousViolations > 0;

              const activityItems = [
                {
                  label: "Screenshot Attempts",
                  count: antiCheating.screenshotAttempts,
                },
                {
                  label: "Tab / App Switches",
                  count: antiCheating.tabSwitches,
                },
                {
                  label: "Fullscreen Exits",
                  count: antiCheating.fullscreenExits,
                },
                {
                  label: "Copy Attempts",
                  count: antiCheating.copyAttempts,
                },
                {
                  label: "Paste Attempts",
                  count: antiCheating.pasteAttempts,
                },
                {
                  label: "Right-Click Attempts",
                  count: antiCheating.rightClickAttempts,
                },
              ];

              return (
                <div
                  key={result._id}
                  className="bg-gray-900 border border-gray-800 rounded-xl p-6"
                >
                  <div className="flex flex-col md:flex-row md:justify-between gap-4">
                    <div>
                      <h2 className="text-2xl font-semibold">
                        {result.student?.name ||
                          "Unknown Student"}
                      </h2>

                      <p className="text-gray-300 mt-1 break-all">
                        {result.student?.email || "No email"}
                      </p>

                      <div className="mt-5 space-y-2 text-gray-200">
                        <p>
                          Registration Number:{" "}
                          <span className="font-semibold text-white">
                            {result.student?.registrationNumber ||
                              "Not Assigned"}
                          </span>
                        </p>

                        <p>
                          Section:{" "}
                          <span className="text-white">
                            {result.student?.section ||
                              "Not Assigned"}
                          </span>
                        </p>

                        <p>
                          Department:{" "}
                          <span className="text-white">
                            {result.student?.department ||
                              "Not Assigned"}
                          </span>
                        </p>

                        <p>
                          Marks:{" "}
                          <span className="text-white font-semibold">
                            {result.obtainedMarks} /{" "}
                            {result.totalMarks}
                          </span>
                        </p>

                        <p>
                          Percentage:{" "}
                          <span className="text-white font-semibold">
                            {percentage.toFixed(1)}%
                          </span>
                        </p>

                        <p>
                          Attempted Questions:{" "}
                          <span className="text-white">
                            {result.attemptedQuestions} /{" "}
                            {result.totalQuestions}
                          </span>
                        </p>

                        <p>
                          Correct Answers:{" "}
                          <span className="text-green-300">
                            {result.correctAnswers}
                          </span>
                        </p>

                        <p>
                          Wrong Answers:{" "}
                          <span className="text-red-300">
                            {result.wrongAnswers}
                          </span>
                        </p>

                        <p>
                          Submitted At (IST):{" "}
                          <span className="text-white">
                            {formatDate(result.submittedAt)}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div>
                      <span
                        className={`inline-block px-5 py-2 rounded-full font-bold ${
                          passed
                            ? "bg-green-900 text-green-200"
                            : "bg-red-900 text-red-200"
                        }`}
                      >
                        {passed ? "PASS" : "FAIL"}
                      </span>
                    </div>
                  </div>

                  <div
                    className={`mt-7 border rounded-xl p-5 ${
                      suspicious
                        ? "bg-red-950/40 border-red-800"
                        : "bg-green-950/30 border-green-800"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <h3 className="text-xl font-bold">
                        Anti-Cheating Report
                      </h3>

                      <span
                        className={`inline-block w-fit px-4 py-2 rounded-full text-sm font-bold ${
                          suspicious
                            ? "bg-red-900 text-red-200"
                            : "bg-green-900 text-green-200"
                        }`}
                      >
                        {suspicious
                          ? "Suspicious Activity Detected"
                          : "No Serious Violations"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-5">
                      {activityItems.map((item) => (
                        <div
                          key={item.label}
                          className="bg-gray-950/60 rounded-lg p-4"
                        >
                          <p className="text-gray-300 text-sm">
                            {item.label}
                          </p>

                          <p className="text-2xl font-bold mt-1 text-white">
                            {item.count ?? 0}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 bg-gray-950/70 rounded-lg p-4 flex flex-col sm:flex-row sm:justify-between gap-2">
                      <p className="text-gray-200">
                        Serious Violations:{" "}
                        <span className="font-bold text-white">
                          {antiCheating.totalSeriousViolations}
                        </span>
                      </p>

                      <p className="text-gray-200">
                        Total Logged Events:{" "}
                        <span className="font-bold text-white">
                          {antiCheating.totalLoggedEvents}
                        </span>
                      </p>
                    </div>

                    <p className="text-xs text-gray-300 mt-4">
                      Screenshot count represents detected
                      screenshot attempts. Operating-system level
                      screenshots may not always be detectable by
                      a browser.
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}