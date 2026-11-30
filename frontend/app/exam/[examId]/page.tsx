"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";

type Exam = {
  _id: string;
  title: string;
  subject: string;
  duration: number;
  totalMarks: number;
};

type Question = {
  _id: string;
  questionText: string;
  options: string[];
  marks: number;
  imageUrl?: string;
};

export default function ExamPage() {
  const params = useParams();
  const router = useRouter();

  const examId = params.examId as string;

  const [exam, setExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);

  const [answers, setAnswers] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [examStarted, setExamStarted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [violationCount, setViolationCount] = useState(0);
  const [warningMessage, setWarningMessage] = useState("");
  const [screenProtected, setScreenProtected] = useState(false);

  const [timeLeft, setTimeLeft] = useState(0);

  const examEndingRef = useRef(false);
  const autoSubmittingRef = useRef(false);
  const violationCountRef = useRef(0);
  const answersRef = useRef<Record<string, string>>({});
  const lastSeriousViolationRef = useRef<{
    type: string;
    time: number;
  } | null>(null);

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
  // FETCH EXAM + QUESTIONS
  // =====================================================

  useEffect(() => {
    const fetchExam = async () => {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          router.replace("/login");
          return;
        }

        const response = await fetch(
          `http://localhost:5001/api/student/exams/${examId}/questions`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          setError(
            data.message || "Unable to load examination."
          );
          return;
        }

        setExam(data.exam || null);
        setQuestions(data.questions || []);

        if (data.exam?.duration) {
          setTimeLeft(Number(data.exam.duration) * 60);
        }
      } catch (error) {
        console.error(error);

        setError(
          "Unable to connect to backend."
        );
      } finally {
        setLoading(false);
      }
    };

    if (examId) {
      fetchExam();
    }
  }, [examId, router]);

  // =====================================================
  // FORMAT TIMER
  // =====================================================

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(
      2,
      "0"
    )}:${String(remainingSeconds).padStart(2, "0")}`;
  };

  // =====================================================
  // SAVE ANTI-CHEATING VIOLATION TO BACKEND
  // =====================================================

  const recordViolation = async (
    type:
      | "SCREENSHOT_ATTEMPT"
      | "TAB_SWITCH"
      | "FULLSCREEN_EXIT"
      | "COPY_ATTEMPT"
      | "PASTE_ATTEMPT"
      | "RIGHT_CLICK",
    warning: string
  ) => {
    if (examEndingRef.current) {
      return;
    }

    const isSeriousType = [
      "SCREENSHOT_ATTEMPT",
      "TAB_SWITCH",
      "FULLSCREEN_EXIT",
    ].includes(type);

    if (isSeriousType) {
      const now = Date.now();
      const last = lastSeriousViolationRef.current;

      // A tab/app switch can also trigger fullscreen exit.
      // Treat those near-simultaneous browser events as one violation.
      if (
        last &&
        now - last.time < 1500 &&
        last.type !== type
      ) {
        setWarningMessage(warning);
        return;
      }

      lastSeriousViolationRef.current = {
        type,
        time: now,
      };
    }

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(
        `http://localhost:5001/api/student/exams/${examId}/violation`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            type,
            message: warning,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        console.error(
          "Unable to save violation:",
          data.message || response.statusText
        );

        setWarningMessage(warning);
        return;
      }

      const seriousCount = Math.min(
        Number(data.seriousViolationCount || 0),
        2
      );

      violationCountRef.current = seriousCount;
      setViolationCount(seriousCount);

      if (data.shouldAutoSubmit) {
        setWarningMessage(
          "Maximum violations reached. Your exam is being submitted automatically."
        );

        if (!autoSubmittingRef.current) {
          submitExam(true);
        }

        return;
      }

      const isSeriousViolation = [
        "SCREENSHOT_ATTEMPT",
        "TAB_SWITCH",
        "FULLSCREEN_EXIT",
      ].includes(type);

      if (isSeriousViolation) {
        setWarningMessage(
          `${warning} Violation ${seriousCount}/2`
        );
      } else {
        setWarningMessage(warning);
      }
    } catch (error) {
      console.error("Violation logging error:", error);
      setWarningMessage(warning);
    }
  };

  // =====================================================
  // SUBMIT EXAM
  // =====================================================

  const submitExam = async (automatic = false) => {
    if (submitting || examEndingRef.current) {
      return;
    }

    examEndingRef.current = true;

    if (automatic) {
      autoSubmittingRef.current = true;
    }

    setSubmitting(true);
    setError("");

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const formattedAnswers = Object.entries(answersRef.current).map(
        ([questionId, selectedAnswer]) => ({
          questionId,
          selectedAnswer,
        })
      );

      const response = await fetch(
        `http://localhost:5001/api/student/exams/${examId}/submit`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },

          body: JSON.stringify({
            answers: formattedAnswers,
          }),
        }
      );

      const data = await response.json();

      // Already submitted
      if (response.status === 409) {
        if (document.fullscreenElement) {
          try {
            await document.exitFullscreen();
          } catch (error) {
            console.error(error);
          }
        }

        router.replace(`/result/${examId}`);
        return;
      }

      if (!response.ok) {
        examEndingRef.current = false;
        autoSubmittingRef.current = false;
        setSubmitting(false);

        setError(
          data.message || "Failed to submit examination."
        );

        return;
      }

      if (document.fullscreenElement) {
        try {
          await document.exitFullscreen();
        } catch (error) {
          console.error(error);
        }
      }

      router.replace(`/result/${examId}`);
    } catch (error) {
      console.error(error);

      examEndingRef.current = false;
      autoSubmittingRef.current = false;
      setSubmitting(false);

      setError(
        "Unable to submit examination."
      );
    }
  };

  // =====================================================
  // TIMER
  // =====================================================

  useEffect(() => {
    if (
      !examStarted ||
      submitting ||
      examEndingRef.current
    ) {
      return;
    }

    if (timeLeft <= 0) {
      if (!autoSubmittingRef.current) {
        submitExam(true);
      }

      return;
    }

    const timer = window.setInterval(() => {
      setTimeLeft((previous) => {
        if (previous <= 1) {
          window.clearInterval(timer);
          return 0;
        }

        return previous - 1;
      });
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [examStarted, timeLeft, submitting]);

  // =====================================================
  // FULLSCREEN CHANGE
  // =====================================================

  useEffect(() => {
    const handleFullscreenChange = () => {
      const fullscreen =
        Boolean(document.fullscreenElement);

      setIsFullscreen(fullscreen);

      if (
        examStarted &&
        !fullscreen &&
        !examEndingRef.current
      ) {
        void recordViolation(
          "FULLSCREEN_EXIT",
          "Fullscreen mode was exited. Please return to fullscreen to continue the exam."
        );
      }
    };

    document.addEventListener(
      "fullscreenchange",
      handleFullscreenChange
    );

    return () => {
      document.removeEventListener(
        "fullscreenchange",
        handleFullscreenChange
      );
    };
  }, [examStarted]);

  // =====================================================
  // ANTI CHEATING
  // =====================================================

  useEffect(() => {
    if (!examStarted) {
      return;
    }

    const handleContextMenu = (
      event: MouseEvent
    ) => {
      if (examEndingRef.current) {
        return;
      }

      event.preventDefault();

      void recordViolation(
        "RIGHT_CLICK",
        "Right-click is disabled during the examination."
      );
    };

    const handleCopy = (
      event: ClipboardEvent
    ) => {
      if (examEndingRef.current) {
        return;
      }

      event.preventDefault();

      void recordViolation(
        "COPY_ATTEMPT",
        "Copy is disabled during the examination."
      );
    };

    const handleCut = (
      event: ClipboardEvent
    ) => {
      if (examEndingRef.current) {
        return;
      }

      event.preventDefault();

      setWarningMessage(
        "Cut is disabled during the examination."
      );
    };

    const handlePaste = (
      event: ClipboardEvent
    ) => {
      if (examEndingRef.current) {
        return;
      }

      event.preventDefault();

      void recordViolation(
        "PASTE_ATTEMPT",
        "Paste is disabled during the examination."
      );
    };

    const handleKeyDown = (
      event: KeyboardEvent
    ) => {
      if (examEndingRef.current) {
        return;
      }

      const key = event.key.toLowerCase();

      // DEMO SHORTCUT:
      // Mac/Windows: Control + Shift + S
      // This demonstrates screenshot-attempt logging in the browser.
      const screenshotDemoAttempt =
        event.ctrlKey &&
        event.shiftKey &&
        key === "s";

      if (screenshotDemoAttempt) {
        event.preventDefault();

        void recordViolation(
          "SCREENSHOT_ATTEMPT",
          "Screenshot attempt detected."
        );

        return;
      }

      const printScreenAttempt =
        event.key === "PrintScreen";

      const windowsSnippingAttempt =
        event.metaKey &&
        event.shiftKey &&
        key === "s";

      const macScreenshotAttempt =
        event.metaKey &&
        event.shiftKey &&
        ["3", "4", "5"].includes(event.key);

      if (
        printScreenAttempt ||
        windowsSnippingAttempt ||
        macScreenshotAttempt
      ) {
        event.preventDefault();

        void recordViolation(
          "SCREENSHOT_ATTEMPT",
          "Screenshot attempt detected. Screenshots are not allowed during the examination."
        );

        return;
      }

      const blockedKeys = [
        "c",
        "v",
        "x",
        "a",
      ];

      if (
        (event.ctrlKey || event.metaKey) &&
        blockedKeys.includes(
          event.key.toLowerCase()
        )
      ) {
        event.preventDefault();

        setWarningMessage(
          "Keyboard shortcuts are disabled during the examination."
        );
      }
    };

    window.addEventListener(
      "contextmenu",
      handleContextMenu
    );

    window.addEventListener(
      "copy",
      handleCopy
    );

    window.addEventListener(
      "cut",
      handleCut
    );

    window.addEventListener(
      "paste",
      handlePaste
    );

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      window.removeEventListener(
        "contextmenu",
        handleContextMenu
      );

      window.removeEventListener(
        "copy",
        handleCopy
      );

      window.removeEventListener(
        "cut",
        handleCut
      );

      window.removeEventListener(
        "paste",
        handlePaste
      );

      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [examStarted]);

  // =====================================================
  // TAB / APP SWITCH DETECTION
  // =====================================================

  useEffect(() => {
    if (!examStarted) {
      return;
    }

    const handleVisibilityChange = () => {
      if (
        document.hidden &&
        !examEndingRef.current
      ) {
        void recordViolation(
          "TAB_SWITCH",
          "Warning: Tab/App switching detected."
        );
      }
    };

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, [examStarted]);

  // =====================================================
  // START EXAM
  // =====================================================

  const startSecureExam = async () => {
    setError("");
    setWarningMessage("");

    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }

      setIsFullscreen(true);
      setExamStarted(true);
    } catch (error) {
      console.error(error);

      setError(
        "Fullscreen permission is required to start the examination."
      );
    }
  };

  // =====================================================
  // RETURN TO FULLSCREEN
  // =====================================================

  const returnToFullscreen = async () => {
    try {
      await document.documentElement.requestFullscreen();

      setIsFullscreen(true);
      setWarningMessage("");
    } catch (error) {
      console.error(error);

      setError(
        "Unable to enter fullscreen mode."
      );
    }
  };

  // =====================================================
  // SELECT ANSWER
  // =====================================================

  const handleAnswerChange = (
    questionId: string,
    option: string
  ) => {
    const updatedAnswers = {
      ...answersRef.current,
      [questionId]: option,
    };

    answersRef.current = updatedAnswers;
    setAnswers(updatedAnswers);
  };

  // =====================================================
  // LOADING
  // =====================================================

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 flex items-center justify-center text-white">
        <p className="text-xl font-semibold">
          Loading Examination...
        </p>
      </main>
    );
  }

  // =====================================================
  // ERROR
  // =====================================================

  if (!exam) {
    return (
      <main className="min-h-screen bg-slate-950 flex items-center justify-center p-6 text-white">

        <div className="max-w-xl w-full bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center">

          <h1 className="text-2xl font-bold mb-4">
            Unable to Open Exam
          </h1>

          <p className="text-red-400">
            {error || "Exam not found."}
          </p>

          <button
            onClick={() =>
              router.replace("/dashboard")
            }
            className="mt-6 bg-blue-600 hover:bg-blue-700 px-6 py-3 rounded-lg font-semibold"
          >
            Back to Dashboard
          </button>

        </div>

      </main>
    );
  }

  // =====================================================
  // BEFORE START SCREEN
  // =====================================================

  if (!examStarted) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">

        <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-xl">

          <h1 className="text-3xl font-bold mb-2">
            {exam.title}
          </h1>

          <p className="text-blue-400 text-lg font-semibold">
            {exam.subject}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-7">

            <div className="bg-slate-800 rounded-xl p-4">
              <p className="text-slate-400">
                Duration
              </p>

              <p className="text-xl font-bold mt-1">
                {exam.duration} Minutes
              </p>
            </div>

            <div className="bg-slate-800 rounded-xl p-4">
              <p className="text-slate-400">
                Total Marks
              </p>

              <p className="text-xl font-bold mt-1">
                {exam.totalMarks}
              </p>
            </div>

          </div>

          <div className="mt-7 bg-yellow-950/50 border border-yellow-800 rounded-xl p-5">

            <h2 className="font-bold text-yellow-300 mb-3">
              Examination Rules
            </h2>

            <p className="text-slate-300 mb-2">
              • Exam will open in fullscreen mode.
            </p>

            <p className="text-slate-300 mb-2">
              • Copy, paste and right-click are disabled.
            </p>

            <p className="text-slate-300 mb-2">
              • Switching tabs/apps will count as a violation.
            </p>

            <p className="text-slate-300">
              • After 2 violations, the exam will be submitted automatically.
            </p>

          </div>

          {error && (
            <div className="mt-5 bg-red-950 border border-red-800 text-red-300 rounded-xl p-4">
              {error}
            </div>
          )}

          <button
            onClick={startSecureExam}
            className="w-full mt-7 bg-blue-600 hover:bg-blue-700 py-4 rounded-xl text-lg font-bold transition"
          >
            Start Exam
          </button>

        </div>

      </main>
    );
  }

  // =====================================================
  // FULLSCREEN EXIT SCREEN
  // =====================================================

  if (
    examStarted &&
    !isFullscreen &&
    !examEndingRef.current
  ) {
    return (
      <main className="min-h-screen bg-slate-950 flex items-center justify-center p-6 text-white">

        <div className="max-w-xl w-full bg-slate-900 border border-red-800 rounded-2xl p-8 text-center">

          <h1 className="text-3xl font-bold text-red-400">
            Fullscreen Required
          </h1>

          <p className="text-slate-300 mt-4">
            You exited fullscreen mode.
          </p>

          <p className="text-slate-400 mt-2">
            Return to fullscreen to continue your examination.
          </p>

          <button
            onClick={returnToFullscreen}
            className="mt-7 bg-blue-600 hover:bg-blue-700 px-7 py-3 rounded-xl font-bold"
          >
            Return to Fullscreen
          </button>

        </div>

      </main>
    );
  }

  // =====================================================
  // EXAM SCREEN
  // =====================================================

  return (
    <main className="min-h-screen bg-slate-100 select-none">

{/* SCREENSHOT SECURITY WATERMARK */}
<div className="fixed inset-0 pointer-events-none z-40 overflow-hidden opacity-[0.08]">
  <div className="w-full h-full flex flex-wrap gap-20 rotate-[-25deg] items-center justify-center">
    {Array.from({ length: 30 }).map((_, index) => (
      <span
        key={index}
        className="text-slate-900 text-xl font-bold whitespace-nowrap"
      >
        SECURE EXAM • {examId}
      </span>
    ))}
  </div>
</div>
      {/* HEADER */}

      <header className="sticky top-0 z-50 bg-slate-950 text-white shadow-lg">

        <div className="max-w-5xl mx-auto px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">

          <div>

            <h1 className="text-xl font-bold">
              {exam.title}
            </h1>

            <p className="text-slate-400 text-sm mt-1">
              {exam.subject}
            </p>

          </div>

          <div className="flex items-center gap-3">

            <div className="bg-slate-800 px-4 py-2 rounded-lg">

              <p className="text-xs text-slate-400">
                Time Left
              </p>

              <p className="font-bold text-lg">
                {formatTime(timeLeft)}
              </p>

            </div>

            <div className="bg-red-950 border border-red-800 px-4 py-2 rounded-lg">

              <p className="text-xs text-red-300">
                Violations
              </p>

              <p className="font-bold text-lg text-red-300">
                {violationCount}/2
              </p>

            </div>

          </div>

        </div>

      </header>

      <section className="max-w-5xl mx-auto px-6 py-8">

        {warningMessage && (
          <div className="mb-6 bg-yellow-100 border border-yellow-400 text-yellow-900 rounded-xl p-4 font-semibold">
            ⚠️ {warningMessage}
          </div>
        )}

        {error && (
          <div className="mb-6 bg-red-100 border border-red-300 text-red-700 rounded-xl p-4">
            {error}
          </div>
        )}

        {questions.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-700">
            No questions available for this exam.
          </div>
        ) : (
          <div className="space-y-6">

            {questions.map(
              (question, index) => (

                <div
                  key={question._id}
                  className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6"
                >

                  <div className="flex items-start justify-between gap-4">

                    <h2 className="text-lg font-bold text-slate-900">
                      {index + 1}.{" "}
                      {question.questionText}
                    </h2>

                    <span className="shrink-0 bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm font-semibold">
                      {question.marks} Marks
                    </span>

                  </div>

                  {question.imageUrl && (
                    <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <p className="mb-3 text-sm font-semibold text-slate-600">
                        Question Diagram
                      </p>

                      <img
                        src={getQuestionImageSrc(
                          question.imageUrl
                        )}
                        alt={`Diagram for question ${index + 1}`}
                        draggable={false}
                        onContextMenu={(event) =>
                          event.preventDefault()
                        }
                        className="mx-auto max-h-[420px] w-auto max-w-full select-none rounded-lg border border-slate-200 bg-white object-contain"
                      />
                    </div>
                  )}

                  <div className="mt-5 space-y-3">

                    {question.options.map(
                      (option, optionIndex) => {

                        const selected =
                          answers[
                            question._id
                          ] === option;

                        return (
                          <label
                            key={optionIndex}
                            className={`flex items-center gap-3 border rounded-xl p-4 cursor-pointer transition ${
                              selected
                                ? "border-blue-500 bg-blue-50"
                                : "border-slate-200 hover:bg-slate-50"
                            }`}
                          >

                            <input
                              type="radio"
                              name={
                                question._id
                              }
                              value={option}
                              checked={
                                selected
                              }
                              onChange={() =>
                                handleAnswerChange(
                                  question._id,
                                  option
                                )
                              }
                              className="h-5 w-5"
                            />

                            <span className="text-slate-800 font-medium">
                              {option}
                            </span>

                          </label>
                        );
                      }
                    )}

                  </div>

                </div>

              )
            )}

          </div>
        )}

        {/* SUBMIT */}

        <div className="mt-8 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">

            <div>

              <p className="text-slate-600">
                Answered Questions
              </p>

              <p className="text-xl font-bold text-slate-900">
                {Object.keys(answers).length} /{" "}
                {questions.length}
              </p>

            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() =>
                submitExam(false)
              }
              className="bg-green-600 hover:bg-green-700 disabled:bg-slate-400 text-white font-bold px-8 py-3 rounded-xl transition"
            >
              {submitting
                ? "Submitting Exam..."
                : "Submit Exam"}
            </button>

          </div>

        </div>

      </section>

    </main>
  );
}