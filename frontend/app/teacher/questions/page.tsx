"use client";

import {
  FormEvent,
  useEffect,
  useState,
} from "react";
import {
  useSearchParams,
  useRouter,
} from "next/navigation";

type Question = {
  _id: string;
  questionText: string;
  options: string[];
  correctAnswer: string;
  marks: number;
  imageUrl?: string;
};

export default function TeacherQuestionsPage() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const examId = searchParams.get("examId");

  const [questionText, setQuestionText] =
    useState("");

  const [optionA, setOptionA] =
    useState("");

  const [optionB, setOptionB] =
    useState("");

  const [optionC, setOptionC] =
    useState("");

  const [optionD, setOptionD] =
    useState("");

  const [correctAnswer, setCorrectAnswer] =
    useState("");

  const [marks, setMarks] =
    useState("1");

  const [questionImage, setQuestionImage] =
    useState<File | null>(null);

  const [imagePreview, setImagePreview] =
    useState("");

  const [existingImageUrl, setExistingImageUrl] =
    useState("");

  const [removeExistingImage, setRemoveExistingImage] =
    useState(false);

  const [fileInputKey, setFileInputKey] =
    useState(0);

  const [questions, setQuestions] =
    useState<Question[]>([]);

  const [editingQuestionId, setEditingQuestionId] =
    useState<string | null>(null);

  const [loading, setLoading] =
    useState(false);

  const [loadingQuestions, setLoadingQuestions] =
    useState(true);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");

  const getQuestionImageSrc = (
    imageUrl?: string
  ) => {
    if (!imageUrl) {
      return "";
    }

    if (
      imageUrl.startsWith("http://") ||
      imageUrl.startsWith("https://")
    ) {
      return imageUrl;
    }

    return `http://localhost:5001${imageUrl}`;
  };

  // =====================================================
  // CLEAR FORM
  // =====================================================

  const clearForm = () => {
    setQuestionText("");
    setOptionA("");
    setOptionB("");
    setOptionC("");
    setOptionD("");
    setCorrectAnswer("");
    setMarks("1");

    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }

    setQuestionImage(null);
    setImagePreview("");
    setExistingImageUrl("");
    setRemoveExistingImage(false);
    setFileInputKey((previous) => previous + 1);

    setEditingQuestionId(null);
  };

  // =====================================================
  // FETCH EXISTING QUESTIONS
  // =====================================================

  const fetchQuestions = async () => {
    if (!examId) {
      setLoadingQuestions(false);
      return;
    }

    try {
      const token =
        localStorage.getItem("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(
        `http://localhost:5001/api/exams/${examId}/questions`,
        {
          headers: {
            Authorization:
              `Bearer ${token}`,
          },
        }
      );

      const data =
        await response.json();

      if (!response.ok) {
        setError(
          data.message ||
            "Failed to load questions."
        );
        return;
      }

      setQuestions(
        data.questions || []
      );
    } catch (err) {
      console.error(err);

      setError(
        "Unable to load questions from server."
      );
    } finally {
      setLoadingQuestions(false);
    }
  };

  useEffect(() => {
    fetchQuestions();
  }, [examId]);

  // =====================================================
  // KEEP CORRECT ANSWER IN SYNC IF OPTION IS EDITED
  // =====================================================

  const updateOption = (
    oldValue: string,
    newValue: string,
    setter: (value: string) => void
  ) => {
    setter(newValue);

    if (correctAnswer === oldValue) {
      setCorrectAnswer(newValue);
    }
  };

  // =====================================================
  // ADD OR UPDATE QUESTION
  // =====================================================

  const handleSubmitQuestion = async (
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
        setError(
          "Please login first."
        );
        setLoading(false);
        return;
      }

      if (!examId) {
        setError(
          "Exam ID is missing."
        );
        setLoading(false);
        return;
      }

      const options = [
        optionA.trim(),
        optionB.trim(),
        optionC.trim(),
        optionD.trim(),
      ];

      if (
        options.some(
          (option) => !option
        )
      ) {
        setError(
          "All four options are required."
        );
        setLoading(false);
        return;
      }

      if (
        !correctAnswer ||
        !options.includes(
          correctAnswer.trim()
        )
      ) {
        setError(
          "Please select a valid correct answer."
        );
        setLoading(false);
        return;
      }

      const isEditing =
        Boolean(editingQuestionId);

      const url = isEditing
        ? `http://localhost:5001/api/exams/${examId}/questions/${editingQuestionId}`
        : `http://localhost:5001/api/exams/${examId}/questions`;

      const formData = new FormData();

      formData.append(
        "questionText",
        questionText.trim()
      );

      formData.append(
        "options",
        JSON.stringify(options)
      );

      formData.append(
        "correctAnswer",
        correctAnswer.trim()
      );

      formData.append(
        "marks",
        String(Number(marks))
      );

      if (questionImage) {
        formData.append(
          "image",
          questionImage
        );
      }

      if (
        isEditing &&
        removeExistingImage
      ) {
        formData.append(
          "removeImage",
          "true"
        );
      }

      const response =
        await fetch(url, {
          method: isEditing
            ? "PATCH"
            : "POST",

          headers: {
            Authorization:
              `Bearer ${token}`,
          },

          body: formData,
        });

      const data =
        await response.json();

      if (!response.ok) {
        setError(
          data.message ||
            (isEditing
              ? "Failed to update question."
              : "Failed to add question.")
        );

        setLoading(false);
        return;
      }

      setMessage(
        isEditing
          ? "Question updated successfully!"
          : "Question added successfully!"
      );

      clearForm();

      await fetchQuestions();
    } catch (err) {
      console.error(err);

      setError(
        "Unable to connect to server."
      );
    }

    setLoading(false);
  };

  // =====================================================
  // START EDIT
  // =====================================================

  const handleEditQuestion = (
    question: Question
  ) => {
    setEditingQuestionId(
      question._id
    );

    setQuestionText(
      question.questionText || ""
    );

    setOptionA(
      question.options?.[0] || ""
    );

    setOptionB(
      question.options?.[1] || ""
    );

    setOptionC(
      question.options?.[2] || ""
    );

    setOptionD(
      question.options?.[3] || ""
    );

    setCorrectAnswer(
      question.correctAnswer || ""
    );

    setMarks(
      String(question.marks || 1)
    );

    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }

    setQuestionImage(null);
    setImagePreview("");
    setExistingImageUrl(
      question.imageUrl || ""
    );
    setRemoveExistingImage(false);
    setFileInputKey(
      (previous) => previous + 1
    );

    setMessage("");
    setError("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // =====================================================
  // CANCEL EDIT
  // =====================================================

  const handleCancelEdit = () => {
    clearForm();
    setMessage("");
    setError("");
  };

  return (
    <main className="min-h-screen bg-slate-950 p-8 text-white">
      <div className="mx-auto max-w-4xl">

        {/* Back Button */}
        <button
          onClick={() =>
            router.push(
              "/teacher/exams"
            )
          }
          className="mb-6 rounded-lg bg-slate-800 px-5 py-2.5 text-sm font-semibold hover:bg-slate-700"
        >
          ← Back to Manage Exams
        </button>

        {/* Heading */}
        <h1 className="text-4xl font-bold">
          Manage Questions
        </h1>

        <p className="mt-2 mb-8 text-slate-400">
          Add and edit multiple-choice questions for your examination.
        </p>

        {/* Exam ID */}
        <div className="mb-6 rounded-xl border border-slate-700 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">
            Exam ID
          </p>

          <p className="mt-1 break-all font-mono text-sm text-blue-400">
            {examId ||
              "No Exam ID"}
          </p>
        </div>

        {/* Question Form */}
        <div className="rounded-2xl border border-slate-700 bg-slate-900 p-8 shadow-2xl">

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

            <div>
              <h2 className="text-2xl font-bold">
                {editingQuestionId
                  ? "Edit Question"
                  : "Create Question"}
              </h2>

              <p className="mt-2 text-sm text-slate-400">
                {editingQuestionId
                  ? "Update the question and save your changes."
                  : "Enter the question, four options, correct answer, marks and optional image/diagram."}
              </p>
            </div>

            {editingQuestionId && (
              <span className="w-fit rounded-full bg-yellow-950 px-4 py-2 text-sm font-bold text-yellow-300">
                Editing Mode
              </span>
            )}
          </div>

          <form
            onSubmit={
              handleSubmitQuestion
            }
            className="mt-8 space-y-6"
          >

            {/* Question */}
            <div>
              <label className="mb-2 block font-semibold">
                Question
              </label>

              <textarea
                value={
                  questionText
                }
                onChange={(e) =>
                  setQuestionText(
                    e.target.value
                  )
                }
                placeholder="Example: Which data structure follows FIFO?"
                required
                rows={4}
                className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-3 text-white placeholder-slate-500 outline-none focus:border-blue-500"
              />
            </div>

            {/* Option A */}
            <div>
              <label className="mb-2 block font-semibold">
                Option A
              </label>

              <input
                type="text"
                value={optionA}
                onChange={(e) =>
                  updateOption(
                    optionA,
                    e.target.value,
                    setOptionA
                  )
                }
                placeholder="Enter option A"
                required
                className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-3 text-white placeholder-slate-500 outline-none focus:border-blue-500"
              />
            </div>

            {/* Option B */}
            <div>
              <label className="mb-2 block font-semibold">
                Option B
              </label>

              <input
                type="text"
                value={optionB}
                onChange={(e) =>
                  updateOption(
                    optionB,
                    e.target.value,
                    setOptionB
                  )
                }
                placeholder="Enter option B"
                required
                className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-3 text-white placeholder-slate-500 outline-none focus:border-blue-500"
              />
            </div>

            {/* Option C */}
            <div>
              <label className="mb-2 block font-semibold">
                Option C
              </label>

              <input
                type="text"
                value={optionC}
                onChange={(e) =>
                  updateOption(
                    optionC,
                    e.target.value,
                    setOptionC
                  )
                }
                placeholder="Enter option C"
                required
                className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-3 text-white placeholder-slate-500 outline-none focus:border-blue-500"
              />
            </div>

            {/* Option D */}
            <div>
              <label className="mb-2 block font-semibold">
                Option D
              </label>

              <input
                type="text"
                value={optionD}
                onChange={(e) =>
                  updateOption(
                    optionD,
                    e.target.value,
                    setOptionD
                  )
                }
                placeholder="Enter option D"
                required
                className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-3 text-white placeholder-slate-500 outline-none focus:border-blue-500"
              />
            </div>

            {/* Correct Answer */}
            <div>
              <label className="mb-2 block font-semibold">
                Correct Answer
              </label>

              <select
                value={
                  correctAnswer
                }
                onChange={(e) =>
                  setCorrectAnswer(
                    e.target.value
                  )
                }
                required
                className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-3 text-white outline-none focus:border-blue-500"
              >
                <option value="">
                  Select correct answer
                </option>

                {optionA && (
                  <option
                    value={optionA}
                  >
                    Option A -{" "}
                    {optionA}
                  </option>
                )}

                {optionB && (
                  <option
                    value={optionB}
                  >
                    Option B -{" "}
                    {optionB}
                  </option>
                )}

                {optionC && (
                  <option
                    value={optionC}
                  >
                    Option C -{" "}
                    {optionC}
                  </option>
                )}

                {optionD && (
                  <option
                    value={optionD}
                  >
                    Option D -{" "}
                    {optionD}
                  </option>
                )}
              </select>
            </div>

            {/* Marks */}
            <div>
              <label className="mb-2 block font-semibold">
                Marks
              </label>

              <input
                type="number"
                value={marks}
                onChange={(e) =>
                  setMarks(
                    e.target.value
                  )
                }
                min="1"
                required
                className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-3 text-white outline-none focus:border-blue-500"
              />
            </div>

            {/* Question Image / Diagram */}
            <div>
              <label className="mb-2 block font-semibold">
                Question Image / Diagram{" "}
                <span className="font-normal text-slate-400">
                  (Optional)
                </span>
              </label>

              <input
                key={fileInputKey}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  const file =
                    e.target.files?.[0];

                  if (!file) {
                    return;
                  }

                  const allowedTypes = [
                    "image/jpeg",
                    "image/png",
                    "image/webp",
                  ];

                  if (
                    !allowedTypes.includes(
                      file.type
                    )
                  ) {
                    setError(
                      "Only JPG, JPEG, PNG or WEBP images are allowed."
                    );

                    e.target.value = "";
                    return;
                  }

                  if (
                    file.size >
                    5 * 1024 * 1024
                  ) {
                    setError(
                      "Question image must be 5 MB or smaller."
                    );

                    e.target.value = "";
                    return;
                  }

                  if (imagePreview) {
                    URL.revokeObjectURL(
                      imagePreview
                    );
                  }

                  setQuestionImage(file);
                  setImagePreview(
                    URL.createObjectURL(
                      file
                    )
                  );

                  setRemoveExistingImage(
                    false
                  );

                  setError("");
                }}
                className="block w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-3 text-sm text-white file:mr-4 file:rounded-lg file:border-0 file:bg-blue-600 file:px-4 file:py-2 file:font-semibold file:text-white hover:file:bg-blue-500"
              />

              <p className="mt-2 text-xs text-slate-400">
                JPG, JPEG, PNG or WEBP. Maximum size 5 MB.
              </p>

              {(imagePreview ||
                (existingImageUrl &&
                  !removeExistingImage)) && (
                <div className="mt-4 rounded-xl border border-slate-700 bg-slate-950 p-4">
                  <p className="mb-3 text-sm font-semibold text-slate-300">
                    Image Preview
                  </p>

                  <img
                    src={
                      imagePreview ||
                      getQuestionImageSrc(
                        existingImageUrl
                      )
                    }
                    alt="Question diagram preview"
                    className="max-h-80 w-auto max-w-full rounded-lg border border-slate-700 object-contain"
                  />

                  <button
                    type="button"
                    onClick={() => {
                      if (
                        imagePreview
                      ) {
                        URL.revokeObjectURL(
                          imagePreview
                        );
                      }

                      setQuestionImage(
                        null
                      );
                      setImagePreview("");

                      if (
                        existingImageUrl
                      ) {
                        setRemoveExistingImage(
                          true
                        );
                      }

                      setFileInputKey(
                        (previous) =>
                          previous + 1
                      );
                    }}
                    className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-500"
                  >
                    Remove Image
                  </button>
                </div>
              )}
            </div>

            {/* Success */}
            {message && (
              <div className="rounded-lg border border-green-700 bg-green-950 p-4 text-green-300">
                {message}
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="rounded-lg border border-red-700 bg-red-950 p-4 text-red-300">
                {error}
              </div>
            )}

            {/* Buttons */}
            <div className="flex flex-col gap-3 sm:flex-row">

              <button
                type="submit"
                disabled={loading}
                className={`flex-1 rounded-lg px-5 py-3.5 font-bold text-white disabled:bg-slate-700 ${
                  editingQuestionId
                    ? "bg-yellow-600 hover:bg-yellow-500"
                    : "bg-blue-600 hover:bg-blue-500"
                }`}
              >
                {loading
                  ? editingQuestionId
                    ? "Updating Question..."
                    : "Adding Question..."
                  : editingQuestionId
                    ? "Update Question"
                    : "Add Question"}
              </button>

              {editingQuestionId && (
                <button
                  type="button"
                  onClick={
                    handleCancelEdit
                  }
                  disabled={loading}
                  className="rounded-lg bg-slate-700 px-5 py-3.5 font-bold text-white hover:bg-slate-600 disabled:bg-slate-800"
                >
                  Cancel Edit
                </button>
              )}

            </div>

          </form>
        </div>

        {/* Existing Questions */}
        <div className="mt-8 rounded-2xl border border-slate-700 bg-slate-900 p-8 shadow-2xl">

          <div className="mb-6">
            <h2 className="text-2xl font-bold">
              Existing Questions
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Select Edit to change any saved question.
            </p>
          </div>

          {loadingQuestions ? (
            <div className="rounded-xl border border-slate-700 bg-slate-800 p-5 text-slate-300">
              Loading questions...
            </div>
          ) : questions.length === 0 ? (
            <div className="rounded-xl border border-slate-700 bg-slate-800 p-5 text-slate-400">
              No questions added yet.
            </div>
          ) : (
            <div className="space-y-5">
              {questions.map(
                (
                  question,
                  index
                ) => (
                  <div
                    key={
                      question._id
                    }
                    className="rounded-xl border border-slate-700 bg-slate-800 p-5"
                  >

                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">

                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-white">
                          {index + 1}.{" "}
                          {
                            question.questionText
                          }
                        </h3>

                        {question.imageUrl && (
                          <div className="mt-4 rounded-xl border border-slate-700 bg-slate-950 p-3">
                            <img
                              src={getQuestionImageSrc(
                                question.imageUrl
                              )}
                              alt={`Diagram for question ${index + 1}`}
                              className="max-h-64 w-auto max-w-full rounded-lg object-contain"
                            />
                          </div>
                        )}

                        <div className="mt-4 grid gap-2 text-sm text-slate-300 sm:grid-cols-2">
                          {question.options?.map(
                            (
                              option,
                              optionIndex
                            ) => (
                              <div
                                key={
                                  optionIndex
                                }
                                className={`rounded-lg border px-3 py-2 ${
                                  option ===
                                  question.correctAnswer
                                    ? "border-green-700 bg-green-950/50 text-green-300"
                                    : "border-slate-700 bg-slate-900"
                                }`}
                              >
                                {String.fromCharCode(
                                  65 +
                                    optionIndex
                                )}
                                .{" "}
                                {
                                  option
                                }

                                {option ===
                                  question.correctAnswer &&
                                  " ✓"}
                              </div>
                            )
                          )}
                        </div>

                        <p className="mt-4 text-sm text-slate-400">
                          Marks:{" "}
                          <span className="font-bold text-white">
                            {
                              question.marks
                            }
                          </span>
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          handleEditQuestion(
                            question
                          )
                        }
                        className="rounded-lg bg-yellow-600 px-5 py-2.5 font-bold text-white hover:bg-yellow-500"
                      >
                        Edit
                      </button>

                    </div>

                  </div>
                )
              )}
            </div>
          )}

        </div>

      </div>
    </main>
  );
}
