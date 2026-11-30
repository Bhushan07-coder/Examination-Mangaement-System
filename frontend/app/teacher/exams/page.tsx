"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { DEPARTMENTS } from "../../lib/departments";

type Exam = {
  _id: string;
  title: string;
  subject: string;
  department?: string;
  duration: number;
  totalMarks: number;
  status: string;
  startTime?: string;
  endTime?: string;
};

type ResultSummary = {
  _id: string;
  student?: string | { _id?: string } | null;
};

const API_URL = "http://localhost:5001";

const inputClass =
  "w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500";

const labelClass = "block text-sm text-gray-200 mb-2";

function formatDateTime(value?: string) {
  if (!value) return "Not set";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not set";

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getStatusClass(status: string) {
  if (status === "published") {
    return "bg-green-900 text-green-200";
  }

  if (status === "archived") {
    return "bg-purple-900 text-purple-200";
  }

  if (status === "completed") {
    return "bg-blue-900 text-blue-200";
  }

  return "bg-yellow-900 text-yellow-200";
}

export default function TeacherExamsPage() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [department, setDepartment] = useState("");
  const [duration, setDuration] = useState("");
  const [totalMarks, setTotalMarks] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");

  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState("");
  const [listError, setListError] = useState("");

  const [busyExam, setBusyExam] = useState<string | null>(null);

  // Number = loaded count, null = count could not be loaded.
  const [submittedCounts, setSubmittedCounts] = useState<
    Record<string, number | null>
  >({});

  const fetchExams = useCallback(async () => {
    setRefreshing(true);
    setListError("");

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(
        `${API_URL}/api/teacher/exams`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load exams.");
      }

      const examList: Exam[] = Array.isArray(data)
        ? data
        : Array.isArray(data.exams)
          ? data.exams
          : [];

      setExams(examList);
      setSubmittedCounts({});
      setLoading(false);

      // Read each exam's submitted results using the existing API.
      // Small batches avoid sending too many requests together.
      for (let index = 0; index < examList.length; index += 4) {
        const batch = examList.slice(index, index + 4);

        const entries = await Promise.all(
          batch.map(async (exam): Promise<[string, number | null]> => {
            try {
              const resultResponse = await fetch(
                `${API_URL}/api/exams/${exam._id}/results`,
                {
                  headers: {
                    Authorization: `Bearer ${token}`,
                  },
                  cache: "no-store",
                }
              );

              if (!resultResponse.ok) {
                return [exam._id, null];
              }

              const resultData = await resultResponse.json();

              if (!Array.isArray(resultData.results)) {
                return [exam._id, null];
              }

              const submittedResults: ResultSummary[] =
                resultData.results;

              // Count each student once.
              // For a deleted student, retain their saved result.
              const studentIds = new Set(
                submittedResults.map((result) => {
                  const studentId =
                    typeof result.student === "string"
                      ? result.student
                      : result.student?._id;

                  return studentId
                    ? `student:${studentId}`
                    : `result:${result._id}`;
                })
              );

              return [exam._id, studentIds.size];
            } catch (error) {
              console.error(error);
              return [exam._id, null];
            }
          })
        );

        setSubmittedCounts((previous) => {
          const updated = { ...previous };

          for (const [examId, count] of entries) {
            updated[examId] = count;
          }

          return updated;
        });
      }
    } catch (error) {
      console.error(error);

      setListError(
        error instanceof Error
          ? error.message
          : "Unable to connect to backend."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [router]);

  useEffect(() => {
    void fetchExams();
  }, [fetchExams]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.replace("/login");
    router.refresh();
  };

  const handleCreateExam = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setCreating(true);
    setMessage("");

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      if (!department) {
        setMessage("Please select a department.");
        return;
      }

      if (!startTime || !endTime) {
        setMessage("Please select start and end date/time.");
        return;
      }

      const startDate = new Date(startTime);
      const endDate = new Date(endTime);

      if (
        Number.isNaN(startDate.getTime()) ||
        Number.isNaN(endDate.getTime()) ||
        endDate <= startDate
      ) {
        setMessage("End time must be after start time.");
        return;
      }

      const response = await fetch(`${API_URL}/api/exams`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          subject,
          department,
          duration: Number(duration),
          totalMarks: Number(totalMarks),
          startTime,
          endTime,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Failed to create exam.");
        return;
      }

      setMessage(
        `Exam created successfully for ${department} department!`
      );

      setTitle("");
      setSubject("");
      setDepartment("");
      setDuration("");
      setTotalMarks("");
      setStartTime("");
      setEndTime("");

      await fetchExams();
    } catch (error) {
      console.error(error);
      setMessage("Unable to connect to backend.");
    } finally {
      setCreating(false);
    }
  };

  const handleExamAction = async (
    examId: string,
    action: "publish" | "archive" | "delete"
  ) => {
    if (
      action === "archive" &&
      !window.confirm(
        "Are you sure you want to archive this exam?\n\nThe exam, question paper and student results will remain saved for Teacher/Admin records."
      )
    ) {
      return;
    }

    if (
      action === "delete" &&
      !window.confirm(
        "WARNING!\n\nThis will permanently delete this exam, all questions and all student results.\n\nThis action cannot be undone.\n\nDo you want to continue?"
      )
    ) {
      return;
    }

    setBusyExam(examId);
    setMessage("");

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      // Same endpoints used in your original file.
      const suffix =
        action === "publish"
          ? "/publish"
          : action === "delete"
            ? "/permanent"
            : "";

      const response = await fetch(
        `${API_URL}/api/exams/${examId}${suffix}`,
        {
          method: action === "publish" ? "PATCH" : "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(
          data.message || `Failed to ${action} exam.`
        );
        return;
      }

      setMessage(
        action === "publish"
          ? "Exam published successfully!"
          : action === "archive"
            ? "Exam archived successfully!"
            : "Exam permanently deleted successfully!"
      );

      await fetchExams();
    } catch (error) {
      console.error(error);
      setMessage("Unable to connect to backend.");
    } finally {
      setBusyExam(null);
    }
  };

  return (
    <main className="min-h-screen bg-gray-950 text-white p-5 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-start justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold">
              Manage Exams
            </h1>

            <p className="text-gray-300 mt-2">
              Create and manage your examinations department-wise.
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="bg-red-600 hover:bg-red-700 px-6 py-3 rounded-lg font-semibold"
          >
            Logout
          </button>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-10">
          <h2 className="text-2xl font-semibold mb-6">
            Create New Exam
          </h2>

          <form onSubmit={handleCreateExam} className="space-y-5">
            <div>
              <label htmlFor="title" className={labelClass}>
                Exam Title
              </label>
              <input
                id="title"
                type="text"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Enter exam title"
                required
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="subject" className={labelClass}>
                Subject
              </label>
              <input
                id="subject"
                type="text"
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                placeholder="Enter subject"
                required
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="department" className={labelClass}>
                Department
              </label>
              <select
                id="department"
                value={department}
                onChange={(event) => setDepartment(event.target.value)}
                required
                className={inputClass}
              >
                <option value="">Select Department</option>
                {DEPARTMENTS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-300 mt-2">
                Select the department for which this exam is being created.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="duration" className={labelClass}>
                  Duration (minutes)
                </label>
                <input
                  id="duration"
                  type="number"
                  value={duration}
                  onChange={(event) => setDuration(event.target.value)}
                  placeholder="60"
                  min="1"
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="totalMarks" className={labelClass}>
                  Total Marks
                </label>
                <input
                  id="totalMarks"
                  type="number"
                  value={totalMarks}
                  onChange={(event) => setTotalMarks(event.target.value)}
                  placeholder="100"
                  min="1"
                  required
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="startTime" className={labelClass}>
                  Start Date & Time
                </label>
                <input
                  id="startTime"
                  type="datetime-local"
                  value={startTime}
                  onChange={(event) => setStartTime(event.target.value)}
                  required
                  className={inputClass}
                />
                <p className="text-xs text-gray-300 mt-2">
                  Students can start the exam from this time.
                </p>
              </div>

              <div>
                <label htmlFor="endTime" className={labelClass}>
                  End Date & Time
                </label>
                <input
                  id="endTime"
                  type="datetime-local"
                  value={endTime}
                  onChange={(event) => setEndTime(event.target.value)}
                  required
                  className={inputClass}
                />
                <p className="text-xs text-gray-300 mt-2">
                  Students cannot access the exam after this time.
                </p>
              </div>
            </div>

            <button
              type="submit"
              disabled={creating || refreshing || busyExam !== null}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 px-6 py-3 rounded-lg font-medium"
            >
              {creating ? "Creating..." : "Create Exam"}
            </button>
          </form>

          {message && (
            <p role="status" className="mt-4 text-gray-100">
              {message}
            </p>
          )}
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <h2 className="text-2xl font-semibold">
              My Exams
            </h2>

            <button
              type="button"
              onClick={() => void fetchExams()}
              disabled={refreshing || creating || busyExam !== null}
              className="bg-blue-700 hover:bg-blue-600 disabled:bg-gray-700 px-5 py-2 rounded-lg font-medium"
            >
              {refreshing ? "Refreshing..." : "Refresh Counts"}
            </button>
          </div>

          {listError && (
            <p
              role="alert"
              className="bg-red-950 border border-red-800 text-red-200 p-4 rounded-lg mb-5"
            >
              {listError}
            </p>
          )}

          {loading ? (
            <p className="text-gray-300">Loading exams...</p>
          ) : exams.length === 0 ? (
            !listError && (
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
                <p className="text-gray-300">
                  No exams created yet.
                </p>
              </div>
            )
          ) : (
            <div className="space-y-5">
              {exams.map((exam) => {
                const count = submittedCounts[exam._id];
                const busy = busyExam === exam._id;
                const disableActions =
                  refreshing || creating || busyExam !== null;

                return (
                  <div
                    key={exam._id}
                    className="bg-gray-900 border border-gray-800 rounded-xl p-6"
                  >
                    <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4">
                      <div>
                        <h3 className="text-2xl font-semibold">
                          {exam.title}
                        </h3>

                        <p className="text-gray-300 mt-2">
                          Subject: {exam.subject}
                        </p>

                        <p className="text-blue-300 mt-2 font-semibold">
                          Department: {exam.department || "Not Assigned"}
                        </p>

                        <div className="flex flex-wrap gap-5 mt-3 text-sm text-gray-300">
                          <span>
                            Duration: {exam.duration} minutes
                          </span>
                          <span>
                            Total Marks: {exam.totalMarks}
                          </span>
                        </div>

                        <div className="mt-4 space-y-2 text-sm text-gray-200">
                          <p>
                            Start: {formatDateTime(exam.startTime)}
                          </p>
                          <p>
                            End: {formatDateTime(exam.endTime)}
                          </p>
                        </div>

                        <p className="text-xs text-gray-300 mt-3">
                          Exam ID: {exam._id}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 md:justify-end">
                        <span
                          className={`px-4 py-2 rounded-full text-sm font-medium ${getStatusClass(
                            exam.status
                          )}`}
                        >
                          {exam.status.toUpperCase()}
                        </span>

                        <span
                          aria-live="polite"
                          className="bg-blue-950 border border-blue-700 text-blue-100 px-4 py-2 rounded-full text-sm font-semibold"
                        >
                          Students Submitted:{" "}
                          {count === undefined
                            ? "Loading..."
                            : count === null
                              ? "Unavailable"
                              : count}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 mt-6">
                      {exam.status !== "archived" && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              router.push(
                                `/teacher/questions?examId=${exam._id}`
                              )
                            }
                            className="bg-blue-600 hover:bg-blue-700 px-5 py-2 rounded-lg font-medium"
                          >
                            Add Questions
                          </button>

                          {exam.status === "draft" && (
                            <button
                              type="button"
                              disabled={disableActions}
                              onClick={() =>
                                void handleExamAction(exam._id, "publish")
                              }
                              className="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 px-5 py-2 rounded-lg font-medium"
                            >
                              {busy ? "Please wait..." : "Publish Exam"}
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={disableActions}
                            onClick={() =>
                              void handleExamAction(exam._id, "archive")
                            }
                            className="bg-orange-600 hover:bg-orange-700 disabled:bg-gray-600 px-5 py-2 rounded-lg font-medium"
                          >
                            {busy ? "Please wait..." : "Archive Exam"}
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          router.push(
                            `/teacher/exams/${exam._id}/results`
                          )
                        }
                        className="bg-purple-600 hover:bg-purple-700 px-5 py-2 rounded-lg font-medium"
                      >
                        View Results
                      </button>

                      <button
                        type="button"
                        disabled={disableActions}
                        onClick={() =>
                          void handleExamAction(exam._id, "delete")
                        }
                        className="bg-red-700 hover:bg-red-800 disabled:bg-gray-600 px-5 py-2 rounded-lg font-medium"
                      >
                        {busy ? "Please wait..." : "Delete Permanently"}
                      </button>

                      {exam.status === "archived" && (
                        <div className="bg-gray-800 border border-gray-700 text-gray-200 px-5 py-2 rounded-lg">
                          Saved in Teacher/Admin Records
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}