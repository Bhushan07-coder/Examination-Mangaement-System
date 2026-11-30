"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { DEPARTMENTS } from "../../lib/departments";

export default function AdminExamsPage() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");

  // Department
  const [department, setDepartment] = useState("");

  const [duration, setDuration] = useState("");
  const [totalMarks, setTotalMarks] = useState("");

  // Separate Date & Time
  const [startDate, setStartDate] = useState("");
  const [startClock, setStartClock] = useState("");

  const [endDate, setEndDate] = useState("");
  const [endClock, setEndClock] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Create time options every 15 minutes
  const timeOptions = Array.from(
    { length: 96 },
    (_, index) => {
      const hours = Math.floor(index / 4);
      const minutes = (index % 4) * 15;

      const value = `${String(hours).padStart(
        2,
        "0"
      )}:${String(minutes).padStart(2, "0")}`;

      const period = hours >= 12 ? "PM" : "AM";

      const displayHour =
        hours % 12 === 0 ? 12 : hours % 12;

      const label = `${displayHour}:${String(
        minutes
      ).padStart(2, "0")} ${period}`;

      return {
        value,
        label,
      };
    }
  );

  const handleCreateExam = async (
    e: FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    setLoading(true);
    setMessage("");
    setError("");

    try {
      const token =
        localStorage.getItem("token");

      if (!token) {
        setError("Please login first.");
        setLoading(false);
        return;
      }

      // Check Department
      if (!department) {
        setError(
          "Please select a department."
        );
        setLoading(false);
        return;
      }

      // Check all date/time fields
      if (
        !startDate ||
        !startClock ||
        !endDate ||
        !endClock
      ) {
        setError(
          "Please select start date, start time, end date and end time."
        );
        setLoading(false);
        return;
      }

      // Combine Date + Time
      const startTime =
        `${startDate}T${startClock}`;

      const endTime =
        `${endDate}T${endClock}`;

      // Check End Time
      if (
        new Date(endTime) <=
        new Date(startTime)
      ) {
        setError(
          "End date and time must be after start date and time."
        );
        setLoading(false);
        return;
      }

      const response = await fetch(
        "http://localhost:5001/api/exams",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",

            Authorization:
              `Bearer ${token}`,
          },

          body: JSON.stringify({
            title,
            subject,

            // Department sent to backend
            department,

            duration:
              Number(duration),

            totalMarks:
              Number(totalMarks),

            startTime,
            endTime,
          }),
        }
      );

      const data =
        await response.json();

      if (!response.ok) {
        setError(
          data.message ||
            "Failed to create exam."
        );

        setLoading(false);
        return;
      }

      setMessage(
        `Exam created successfully for ${department} department!`
      );

      // Clear Form
      setTitle("");
      setSubject("");

      setDepartment("");

      setDuration("");
      setTotalMarks("");

      setStartDate("");
      setStartClock("");

      setEndDate("");
      setEndClock("");

      console.log(
        "Created Exam:",
        data
      );
    } catch (err) {
      console.error(err);

      setError(
        "Unable to connect to server."
      );
    }

    setLoading(false);
  };

  return (
    <main className="min-h-screen bg-slate-950 p-8 text-white">

      <div className="mx-auto max-w-4xl">

        {/* Header */}
        <div className="mb-8">

          <button
            onClick={() =>
              router.push("/admin")
            }
            className="mb-6 rounded-lg bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
          >
            ← Back to Admin Dashboard
          </button>

          <h1 className="text-4xl font-bold text-white">
            Manage Exams
          </h1>

          <p className="mt-2 text-slate-400">
            Create and manage examinations
            department-wise.
          </p>

        </div>

        {/* Main Card */}
        <div className="rounded-2xl border border-slate-700 bg-slate-900 p-8 shadow-2xl">

          <div className="mb-8 border-b border-slate-700 pb-5">

            <h2 className="text-2xl font-bold text-white">
              Create New Exam
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Enter the details of the examination.
            </p>

          </div>

          <form
            onSubmit={handleCreateExam}
            className="space-y-6"
          >

            {/* Exam Title */}
            <div>

              <label className="mb-2 block text-sm font-semibold text-slate-200">
                Exam Title
              </label>

              <input
                type="text"
                value={title}
                onChange={(e) =>
                  setTitle(e.target.value)
                }
                placeholder="Example: Data Structures Final Exam"
                required
                className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-3 text-white placeholder-slate-500 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />

            </div>

            {/* Subject */}
            <div>

              <label className="mb-2 block text-sm font-semibold text-slate-200">
                Subject
              </label>

              <input
                type="text"
                value={subject}
                onChange={(e) =>
                  setSubject(e.target.value)
                }
                placeholder="Example: DBMS"
                required
                className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-3 text-white placeholder-slate-500 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />

            </div>

            {/* Department */}
            <div>

              <label className="mb-2 block text-sm font-semibold text-slate-200">
                Department
              </label>

              <select
                value={department}
                onChange={(e) =>
                  setDepartment(
                    e.target.value
                  )
                }
                required
                className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-3 text-white outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              >

                <option value="">
                  Select Department
                </option>

                {DEPARTMENTS.map(
                  (item) => (
                    <option
                      key={item}
                      value={item}
                    >
                      {item}
                    </option>
                  )
                )}

              </select>

              <p className="mt-2 text-xs text-slate-400">
                Only students from this
                department will be allowed to
                access this exam.
              </p>

            </div>

            {/* Duration */}
            <div>

              <label className="mb-2 block text-sm font-semibold text-slate-200">
                Duration (minutes)
              </label>

              <input
                type="number"
                value={duration}
                onChange={(e) =>
                  setDuration(
                    e.target.value
                  )
                }
                placeholder="Example: 60"
                min="1"
                required
                className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-3 text-white placeholder-slate-500 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />

            </div>

            {/* Total Marks */}
            <div>

              <label className="mb-2 block text-sm font-semibold text-slate-200">
                Total Marks
              </label>

              <input
                type="number"
                value={totalMarks}
                onChange={(e) =>
                  setTotalMarks(
                    e.target.value
                  )
                }
                placeholder="Example: 100"
                min="1"
                required
                className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-3 text-white placeholder-slate-500 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />

            </div>

            {/* Start Section */}
            <div className="rounded-xl border border-green-900 bg-slate-950/40 p-5">

              <h3 className="mb-4 text-lg font-bold text-green-400">
                Exam Start
              </h3>

              <div className="grid gap-5 md:grid-cols-2">

                {/* Start Date */}
                <div>

                  <label className="mb-2 block text-sm font-semibold text-slate-200">
                    Start Date
                  </label>

                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) =>
                      setStartDate(
                        e.target.value
                      )
                    }
                    required
                    className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-3 text-white outline-none focus:border-green-500"
                  />

                </div>

                {/* Start Time */}
                <div>

                  <label className="mb-2 block text-sm font-semibold text-slate-200">
                    Start Time
                  </label>

                  <select
                    value={startClock}
                    onChange={(e) =>
                      setStartClock(
                        e.target.value
                      )
                    }
                    required
                    className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-3 text-white outline-none focus:border-green-500"
                  >

                    <option value="">
                      Select Start Time
                    </option>

                    {timeOptions.map(
                      (time) => (
                        <option
                          key={time.value}
                          value={time.value}
                        >
                          {time.label}
                        </option>
                      )
                    )}

                  </select>

                </div>

              </div>

              <p className="mt-3 text-xs text-slate-400">
                Students can start the exam
                from this date and time.
              </p>

            </div>

            {/* End Section */}
            <div className="rounded-xl border border-red-900 bg-slate-950/40 p-5">

              <h3 className="mb-4 text-lg font-bold text-red-400">
                Exam End
              </h3>

              <div className="grid gap-5 md:grid-cols-2">

                {/* End Date */}
                <div>

                  <label className="mb-2 block text-sm font-semibold text-slate-200">
                    End Date
                  </label>

                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) =>
                      setEndDate(
                        e.target.value
                      )
                    }
                    required
                    className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-3 text-white outline-none focus:border-red-500"
                  />

                </div>

                {/* End Time */}
                <div>

                  <label className="mb-2 block text-sm font-semibold text-slate-200">
                    End Time
                  </label>

                  <select
                    value={endClock}
                    onChange={(e) =>
                      setEndClock(
                        e.target.value
                      )
                    }
                    required
                    className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-3 text-white outline-none focus:border-red-500"
                  >

                    <option value="">
                      Select End Time
                    </option>

                    {timeOptions.map(
                      (time) => (
                        <option
                          key={time.value}
                          value={time.value}
                        >
                          {time.label}
                        </option>
                      )
                    )}

                  </select>

                </div>

              </div>

              <p className="mt-3 text-xs text-slate-400">
                Students cannot access the
                exam after this date and time.
              </p>

            </div>

            {/* Success Message */}
            {message && (
              <div className="rounded-lg border border-green-700 bg-green-950 p-4 text-green-300">
                {message}
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="rounded-lg border border-red-700 bg-red-950 p-4 text-red-300">
                {error}
              </div>
            )}

            {/* Create Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-blue-600 px-5 py-3.5 font-bold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-slate-700"
            >
              {loading
                ? "Creating Exam..."
                : "Create Exam"}
            </button>

          </form>

        </div>

      </div>

    </main>
  );
}