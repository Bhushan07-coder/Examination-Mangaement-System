"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Student = {
  _id: string;
  name: string;
  email: string;
  department?: string;
};

type Exam = {
  _id: string;
  title: string;
  subject: string;
  totalMarks: number;
  duration: number;
};

type ResultItem = {
  _id: string;
  student: Student | null;
  exam: Exam | null;
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
  status: string;
  attemptedQuestions: number;
  correctAnswers: number;
  wrongAnswers: number;
  totalQuestions: number;
  submittedAt: string;
};

export default function AdminResultsPage() {
  const router = useRouter();

  const [results, setResults] = useState<ResultItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedDepartment, setSelectedDepartment] =
    useState("All");

  useEffect(() => {
    const fetchResults = async () => {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          router.push("/login");
          return;
        }

        const response = await fetch(
          "http://localhost:5001/api/admin/results",
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          setError(
            data.message || "Failed to fetch results"
          );
          return;
        }

        setResults(data.results || []);
      } catch (error) {
        console.error(error);

        setError(
          "Cannot connect to backend server."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, [router]);

  const departments = useMemo(() => {
    const departmentList = results
      .map((result) =>
        result.student?.department?.trim()
      )
      .filter(
        (department): department is string =>
          Boolean(department)
      );

    return [
      ...new Set(departmentList),
    ].sort();
  }, [results]);

  const filteredResults = useMemo(() => {
    if (selectedDepartment === "All") {
      return results;
    }

    return results.filter(
      (result) =>
        result.student?.department ===
        selectedDepartment
    );
  }, [results, selectedDepartment]);

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 flex items-center justify-center">
        <h1 className="text-white text-2xl font-bold">
          Loading Results...
        </h1>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6 md:p-10">
      <div className="max-w-7xl mx-auto">

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">

          <div>
            <h1 className="text-3xl font-bold">
              Admin Results
            </h1>

            <p className="text-slate-400 mt-2">
              View student results department-wise.
            </p>
          </div>

          <button
            onClick={() =>
              router.push("/admin")
            }
            className="bg-slate-700 hover:bg-slate-600 px-5 py-2 rounded-lg font-semibold"
          >
            Back to Dashboard
          </button>

        </div>

        {error && (
          <div className="mb-6 bg-red-950 border border-red-700 text-red-300 p-4 rounded-lg">
            {error}
          </div>
        )}

        {!error && (
          <div className="mb-6 bg-slate-900 border border-slate-800 rounded-xl p-5">

            <label className="block mb-2 font-semibold">
              Select Department
            </label>

            <select
              value={selectedDepartment}
              onChange={(e) =>
                setSelectedDepartment(
                  e.target.value
                )
              }
              className="w-full md:w-80 bg-slate-800 border border-slate-700 text-white px-4 py-3 rounded-lg outline-none"
            >
              <option value="All">
                All Departments
              </option>

              {departments.map(
                (department) => (
                  <option
                    key={department}
                    value={department}
                  >
                    {department}
                  </option>
                )
              )}
            </select>

          </div>
        )}

        {!error &&
          filteredResults.length === 0 && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center">

              <h2 className="text-xl font-semibold">
                No Results Found
              </h2>

              <p className="text-slate-400 mt-2">
                No results are available for this department.
              </p>

            </div>
          )}

        {filteredResults.length > 0 && (
          <div className="overflow-x-auto bg-slate-900 border border-slate-800 rounded-xl">

            <table className="w-full text-left">

              <thead className="bg-slate-800">
                <tr>

                  <th className="p-4">
                    Student
                  </th>

                  <th className="p-4">
                    Department
                  </th>

                  <th className="p-4">
                    Exam
                  </th>

                  <th className="p-4">
                    Subject
                  </th>

                  <th className="p-4">
                    Marks
                  </th>

                  <th className="p-4">
                    Percentage
                  </th>

                  <th className="p-4">
                    Correct
                  </th>

                  <th className="p-4">
                    Wrong
                  </th>

                  <th className="p-4">
                    Status
                  </th>

                </tr>
              </thead>

              <tbody>

                {filteredResults.map(
                  (result) => (
                    <tr
                      key={result._id}
                      className="border-t border-slate-800 hover:bg-slate-800/50"
                    >

                      <td className="p-4">

                        <div className="font-semibold">
                          {result.student?.name ||
                            "Unknown Student"}
                        </div>

                        <div className="text-sm text-slate-400">
                          {result.student?.email ||
                            ""}
                        </div>

                      </td>

                      <td className="p-4">
                        {result.student?.department ||
                          "Not Assigned"}
                      </td>

                      <td className="p-4">
                        {result.exam?.title ||
                          "Deleted Exam"}
                      </td>

                      <td className="p-4">
                        {result.exam?.subject ||
                          "-"}
                      </td>

                      <td className="p-4 font-semibold">
                        {result.obtainedMarks}
                        {" / "}
                        {result.totalMarks}
                      </td>

                      <td className="p-4">
                        {result.percentage}%
                      </td>

                      <td className="p-4 text-green-400 font-semibold">
                        {result.correctAnswers}
                      </td>

                      <td className="p-4 text-red-400 font-semibold">
                        {result.wrongAnswers}
                      </td>

                      <td className="p-4">

                        <span
                          className={`px-3 py-1 rounded-full text-sm font-bold ${
                            result.status === "PASS"
                              ? "bg-green-900 text-green-300"
                              : "bg-red-900 text-red-300"
                          }`}
                        >
                          {result.status}
                        </span>

                      </td>

                    </tr>
                  )
                )}

              </tbody>

            </table>

          </div>
        )}

      </div>
    </main>
  );
}