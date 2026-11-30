const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const multer = require("multer");

require("dotenv").config();

const User = require("./models/User");
const Exam = require("./models/Exam");
const Question = require("./models/Question");
const Result = require("./models/Result");
const Violation = require("./models/Violation");

const authMiddleware = require("./middleware/authMiddleware");
const roleMiddleware = require("./middleware/roleMiddleware");

const app = express();

// ======================================================
// DEPARTMENT NORMALIZATION
// CSE-AI, CSE AI, CSE_AI, CSEAI = SAME
// ======================================================

const normalizeDepartment = (value) => {
  return String(value || "")
    .trim()
    .toUpperCase()
    .replace(/[\s_-]+/g, "");
};

// ======================================================
// Middleware
// ======================================================

app.use(
  cors({
    origin: "http://localhost:3000",
  })
);

app.use(express.json());

// ======================================================
// Question Image / Diagram Upload Setup
// ======================================================

const questionUploadDir = path.join(
  __dirname,
  "uploads",
  "questions"
);

fs.mkdirSync(questionUploadDir, {
  recursive: true,
});

const questionImageStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, questionUploadDir);
  },

  filename: (req, file, cb) => {
    const extension = path
      .extname(file.originalname)
      .toLowerCase();

    const baseName =
      path
        .basename(file.originalname, extension)
        .replace(/[^a-zA-Z0-9_-]/g, "-")
        .slice(0, 50) || "question-image";

    cb(
      null,
      `${Date.now()}-${Math.round(
        Math.random() * 1e9
      )}-${baseName}${extension}`
    );
  },
});

const questionImageUpload = multer({
  storage: questionImageStorage,

  limits: {
    fileSize: 5 * 1024 * 1024,
  },

  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      return cb(
        new Error(
          "Only JPG, JPEG, PNG and WEBP images are allowed"
        )
      );
    }

    cb(null, true);
  },
});

const questionImageUploadMiddleware = (
  req,
  res,
  next
) => {
  questionImageUpload.single("image")(
    req,
    res,
    (error) => {
      if (!error) {
        return next();
      }

      if (error instanceof multer.MulterError) {
        return res.status(400).json({
          message:
            error.code === "LIMIT_FILE_SIZE"
              ? "Question image must be 5 MB or smaller"
              : error.message,
        });
      }

      return res.status(400).json({
        message:
          error.message ||
          "Invalid question image upload",
      });
    }
  );
};

// ======================================================
// Uploaded Images Access
// ======================================================

app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"))
);

// ======================================================
// Request Logger
// ======================================================

app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

const PORT = process.env.PORT || 3000;

// ======================================================
// MongoDB Connection
// ======================================================

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB Connected Successfully!");
  })
  .catch((error) => {
    console.log("MongoDB Connection Failed!");
    console.log(error.message);
  });

// ======================================================
// Home Route
// ======================================================

app.get("/", (req, res) => {
  res.send(
    "Examination Management System is Running!"
  );
});

// ======================================================
// Login Route
// ======================================================

app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message:
          "Email and password are required",
      });
    }

    const user = await User.findOne({
      email,
    });

    if (!user) {
      return res.status(401).json({
        message:
          "Invalid email or password",
      });
    }

    const isPasswordValid =
      await bcrypt.compare(
        password,
        user.password
      );

    if (!isPasswordValid) {
      return res.status(401).json({
        message:
          "Invalid email or password",
      });
    }

    const token = jwt.sign(
      {
        id: user._id.toString(),
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1d",
      }
    );

    res.status(200).json({
      message: "Login successful!",
      token: token,

      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.log("Login Error:");
    console.log(error.message);

    res.status(500).json({
      message: "Server error",
    });
  }
});

// ======================================================
// Protected Profile Route
// ======================================================

app.get(
  "/api/profile",
  authMiddleware,
  async (req, res) => {
    try {
      const user =
        await User.findById(
          req.user.id
        ).select("-password");

      if (!user) {
        return res.status(404).json({
          message: "User not found",
        });
      }

      res.status(200).json({
        message:
          "Protected route accessed successfully!",
        user: user,
      });
    } catch (error) {
      console.log("Profile Error:");
      console.log(error.message);

      res.status(500).json({
        message: "Server error",
      });
    }
  }
);

// ======================================================
// Admin Dashboard
// ======================================================

app.get(
  "/api/admin/dashboard",
  authMiddleware,
  roleMiddleware("admin"),
  (req, res) => {
    res.status(200).json({
      message:
        "Welcome to Admin Dashboard!",
      user: req.user,
    });
  }
);

// ======================================================
// Admin - Get All Students and Teachers
// ======================================================

app.get(
  "/api/admin/users",
  authMiddleware,
  roleMiddleware("admin"),
  async (req, res) => {
    try {
      const users = await User.find({
        role: {
          $in: ["student", "teacher"],
        },
      })
        .select("-password")
        .sort({
          createdAt: -1,
        });

      res.status(200).json({
        message:
          "Users fetched successfully!",
        users: users,
      });
    } catch (error) {
      console.log(
        "Get Users Error:"
      );

      console.log(error.message);

      res.status(500).json({
        message:
          "Server error while fetching users",
      });
    }
  }
);

// ======================================================
// Admin Create User
// ======================================================

app.post(
  "/api/admin/users",
  authMiddleware,
  roleMiddleware("admin"),
  async (req, res) => {
    try {
      const {
        name,
        email,
        password,
        role,
        department,
        registrationNumber,
        section,
      } = req.body;

      if (!name || !email || !password || !role) {
        return res.status(400).json({
          message: "Name, email, password and role are required",
        });
      }

      if (!["teacher", "student"].includes(role)) {
        return res.status(400).json({
          message: "Role must be teacher or student",
        });
      }

      // New fields are optional, but must be text when provided.
      if (
        (registrationNumber !== undefined &&
          typeof registrationNumber !== "string") ||
        (section !== undefined && typeof section !== "string")
      ) {
        return res.status(400).json({
          message: "Registration number and section must be text",
        });
      }

      const existingUser = await User.findOne({ email });

      if (existingUser) {
        return res.status(409).json({
          message: "User with this email already exists",
        });
      }

      const newUser = new User({
        name,
        email,
        password,
        role,

        department:
          typeof department === "string" ? department.trim() : "",

        registrationNumber:
          typeof registrationNumber === "string"
            ? registrationNumber.trim()
            : "",

        section:
          typeof section === "string" ? section.trim() : "",
      });

      await newUser.save();

      res.status(201).json({
        message: "User created successfully!",

        user: {
          id: newUser._id,
          name: newUser.name,
          email: newUser.email,
          role: newUser.role,
          department: newUser.department || "",
          registrationNumber: newUser.registrationNumber || "",
          section: newUser.section || "",
        },
      });
    } catch (error) {
      console.log("Create User Error:");
      console.log(error.message);

      res.status(500).json({
        message: "Server error",
      });
    }
  }
);

// ======================================================
// Admin Update User
// ======================================================

app.patch(
  "/api/admin/users/:userId",
  authMiddleware,
  roleMiddleware("admin"),
  async (req, res) => {
    try {
      const { userId } = req.params;

      const {
        name,
        email,
        role,
        password,
        department,
        registrationNumber,
        section,
      } = req.body;

      const user = await User.findById(userId);

      if (!user) {
        return res.status(404).json({
          message: "User not found",
        });
      }

      if (!["student", "teacher"].includes(user.role)) {
        return res.status(403).json({
          message: "Only Student or Teacher accounts can be edited",
        });
      }

      if (role && !["student", "teacher"].includes(role)) {
        return res.status(400).json({
          message: "Role must be student or teacher",
        });
      }

      if (
        (registrationNumber !== undefined &&
          typeof registrationNumber !== "string") ||
        (section !== undefined && typeof section !== "string")
      ) {
        return res.status(400).json({
          message: "Registration number and section must be text",
        });
      }

      if (email && email !== user.email) {
        const existingUser = await User.findOne({
          email,
          _id: { $ne: userId },
        });

        if (existingUser) {
          return res.status(409).json({
            message: "Another user already uses this email",
          });
        }
      }

      if (name) {
        user.name = name;
      }

      if (email) {
        user.email = email;
      }

      if (role) {
        user.role = role;
      }

      if (typeof department === "string") {
        user.department = department.trim();
      }

      // An empty string clears the field.
      // An omitted field keeps the existing value.
      if (typeof registrationNumber === "string") {
        user.registrationNumber = registrationNumber.trim();
      }

      if (typeof section === "string") {
        user.section = section.trim();
      }

      if (password && password.trim() !== "") {
        user.password = password;
      }

      await user.save();

      res.status(200).json({
        message: "User updated successfully!",

        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          department: user.department || "",
          registrationNumber: user.registrationNumber || "",
          section: user.section || "",
        },
      });
    } catch (error) {
      console.log("Update User Error:");
      console.log(error.message);

      res.status(500).json({
        message: "Server error while updating user",
      });
    }
  }
);

// ======================================================
// Admin Delete User
// ======================================================

app.delete(
  "/api/admin/users/:userId",
  authMiddleware,
  roleMiddleware("admin"),
  async (req, res) => {
    try {
      const { userId } = req.params;

      const user =
        await User.findOne({
          _id: userId,

          role: {
            $in: [
              "student",
              "teacher",
            ],
          },
        });

      if (!user) {
        return res.status(404).json({
          message:
            "Student or Teacher user not found",
        });
      }

      await User.findByIdAndDelete(
        userId
      );

      res.status(200).json({
        message:
          "User deleted successfully!",
      });
    } catch (error) {
      console.log(
        "Delete User Error:"
      );

      console.log(error.message);

      res.status(500).json({
        message:
          "Server error while deleting user",
      });
    }
  }
);

// ======================================================
// Create Exam
// ======================================================

app.post(
  "/api/exams",
  authMiddleware,
  roleMiddleware(
    "admin",
    "teacher"
  ),
  async (req, res) => {
    try {
      const {
        title,
        subject,
        department,
        description,
        duration,
        totalMarks,
        startTime,
        endTime,
      } = req.body;

      if (
        !title ||
        !subject ||
        !department ||
        !duration ||
        !totalMarks ||
        !startTime ||
        !endTime
      ) {
        return res.status(400).json({
          message:
            "Title, subject, department, duration, total marks, start time and end time are required",
        });
      }

      const start =
        new Date(startTime);

      const end =
        new Date(endTime);

      if (
        isNaN(start.getTime()) ||
        isNaN(end.getTime())
      ) {
        return res.status(400).json({
          message:
            "Invalid start time or end time",
        });
      }

      if (end <= start) {
        return res.status(400).json({
          message:
            "End time must be after start time",
        });
      }

      const exam = new Exam({
        title: title.trim(),

        subject: subject.trim(),

        department:
          department
            .trim()
            .toUpperCase(),

        description:
          description?.trim() || "",

        duration,

        totalMarks,

        startTime: start,

        endTime: end,

        createdBy:
          req.user.id,

        status: "draft",
      });

      await exam.save();

      res.status(201).json({
        message:
          "Exam created successfully!",

        exam: exam,
      });
    } catch (error) {
      console.log(
        "Create Exam Error:"
      );

      console.log(error.message);

      res.status(500).json({
        message: "Server error",
      });
    }
  }
);

// ======================================================
// Get Questions of an Exam for Teacher/Admin
// ======================================================

app.get(
  "/api/exams/:examId/questions",
  authMiddleware,
  roleMiddleware(
    "admin",
    "teacher"
  ),
  async (req, res) => {
    try {
      const { examId } =
        req.params;

      const exam =
        await Exam.findById(
          examId
        );

      if (!exam) {
        return res.status(404).json({
          message: "Exam not found",
        });
      }

      const questions =
        await Question.find({
          exam: examId,
        }).sort({
          _id: 1,
        });

      res.status(200).json({
        message:
          "Questions fetched successfully!",

        questions: questions,
      });
    } catch (error) {
      console.log(
        "Get Exam Questions Error:"
      );

      console.log(error.message);

      res.status(500).json({
        message:
          "Server error while fetching questions",
      });
    }
  }
);

// ======================================================
// Add Question to Exam
// Supports normal questions and optional image/diagram
// ======================================================

app.post(
  "/api/exams/:examId/questions",
  authMiddleware,
  roleMiddleware(
    "admin",
    "teacher"
  ),
  questionImageUploadMiddleware,
  async (req, res) => {
    try {
      const { examId } =
        req.params;

      const questionText =
        typeof req.body.questionText ===
        "string"
          ? req.body.questionText.trim()
          : "";

      const correctAnswer =
        typeof req.body.correctAnswer ===
        "string"
          ? req.body.correctAnswer.trim()
          : "";

      let options =
        req.body.options;

      if (
        typeof options === "string"
      ) {
        try {
          options =
            JSON.parse(options);
        } catch (error) {
          options = options
            .split(",")
            .map((option) =>
              option.trim()
            )
            .filter(Boolean);
        }
      }

      if (
        Array.isArray(options)
      ) {
        options =
          options.map((option) =>
            String(
              option
            ).trim()
          );
      }

      const parsedMarks =
        req.body.marks !==
          undefined &&
        req.body.marks !== ""
          ? Number(
              req.body.marks
            )
          : 1;

      if (
        !questionText ||
        !Array.isArray(
          options
        ) ||
        !correctAnswer
      ) {
        return res.status(400).json({
          message:
            "Question, options and correct answer are required",
        });
      }

      if (
        options.length < 2 ||
        options.some(
          (option) => !option
        )
      ) {
        return res.status(400).json({
          message:
            "At least 2 non-empty options are required",
        });
      }

      if (
        !options.includes(
          correctAnswer
        )
      ) {
        return res.status(400).json({
          message:
            "Correct answer must match one of the options",
        });
      }

      if (
        !Number.isFinite(
          parsedMarks
        ) ||
        parsedMarks <= 0
      ) {
        return res.status(400).json({
          message:
            "Marks must be greater than 0",
        });
      }

      const exam =
        await Exam.findById(
          examId
        );

      if (!exam) {
        return res.status(404).json({
          message: "Exam not found",
        });
      }

      const imageUrl =
        req.file
          ? `/uploads/questions/${req.file.filename}`
          : "";

      const question =
        new Question({
          exam: examId,
          questionText,
          options,
          correctAnswer,
          marks:
            parsedMarks,
          imageUrl,
        });

      await question.save();

      res.status(201).json({
        message:
          imageUrl
            ? "Question with image added successfully!"
            : "Question added successfully!",

        question:
          question,
      });
    } catch (error) {
      console.log(
        "Add Question Error:"
      );

      console.log(error.message);

      res.status(500).json({
        message: "Server error",
      });
    }
  }
);

// ======================================================
// Edit Question
// Supports replacing/removing optional image/diagram
// ======================================================

app.patch(
  "/api/exams/:examId/questions/:questionId",
  authMiddleware,
  roleMiddleware(
    "admin",
    "teacher"
  ),
  questionImageUploadMiddleware,
  async (req, res) => {
    try {
      const {
        examId,
        questionId,
      } = req.params;

      const exam =
        await Exam.findById(
          examId
        );

      if (!exam) {
        return res.status(404).json({
          message: "Exam not found",
        });
      }

      const question =
        await Question.findOne({
          _id: questionId,
          exam: examId,
        });

      if (!question) {
        return res.status(404).json({
          message:
            "Question not found in this exam",
        });
      }

      const updatedQuestionText =
        typeof req.body
          .questionText === "string"
          ? req.body.questionText.trim()
          : question.questionText;

      let updatedOptions =
        req.body.options;

      if (
        typeof updatedOptions ===
        "string"
      ) {
        try {
          updatedOptions =
            JSON.parse(
              updatedOptions
            );
        } catch (error) {
          updatedOptions =
            updatedOptions
              .split(",")
              .map((option) =>
                option.trim()
              )
              .filter(Boolean);
        }
      }

      updatedOptions =
        Array.isArray(
          updatedOptions
        )
          ? updatedOptions.map(
              (option) =>
                String(
                  option
                ).trim()
            )
          : question.options;

      const updatedCorrectAnswer =
        typeof req.body
          .correctAnswer ===
        "string"
          ? req.body.correctAnswer.trim()
          : question.correctAnswer;

      const updatedMarks =
        req.body.marks !==
          undefined &&
        req.body.marks !== ""
          ? Number(
              req.body.marks
            )
          : question.marks;

      if (
        !updatedQuestionText
      ) {
        return res.status(400).json({
          message:
            "Question text is required",
        });
      }

      if (
        !Array.isArray(
          updatedOptions
        ) ||
        updatedOptions.length <
          2 ||
        updatedOptions.some(
          (option) => !option
        )
      ) {
        return res.status(400).json({
          message:
            "At least 2 non-empty options are required",
        });
      }

      if (
        !updatedCorrectAnswer ||
        !updatedOptions.includes(
          updatedCorrectAnswer
        )
      ) {
        return res.status(400).json({
          message:
            "Correct answer must match one of the options",
        });
      }

      if (
        !Number.isFinite(
          updatedMarks
        ) ||
        updatedMarks <= 0
      ) {
        return res.status(400).json({
          message:
            "Marks must be greater than 0",
        });
      }

      question.questionText =
        updatedQuestionText;

      question.options =
        updatedOptions;

      question.correctAnswer =
        updatedCorrectAnswer;

      question.marks =
        updatedMarks;

      if (req.file) {
        question.imageUrl =
          `/uploads/questions/${req.file.filename}`;
      }

      if (
        req.body.removeImage ===
          "true" ||
        req.body.removeImage ===
          true
      ) {
        question.imageUrl = "";
      }

      await question.save();

      res.status(200).json({
        message:
          "Question updated successfully!",

        question:
          question,
      });
    } catch (error) {
      console.log(
        "Edit Question Error:"
      );

      console.log(error.message);

      res.status(500).json({
        message:
          "Server error while updating question",
      });
    }
  }
);

// ======================================================
// Get Exams for Teacher
// ======================================================

app.get(
  "/api/teacher/exams",
  authMiddleware,
  roleMiddleware("teacher"),
  async (req, res) => {
    try {
      const exams =
        await Exam.find(
          {}
        ).sort({
          createdAt: -1,
        });

      res
        .status(200)
        .json(exams);
    } catch (error) {
      console.log(
        "Get Teacher Exams Error:"
      );

      console.log(error.message);

      res.status(500).json({
        message:
          "Failed to fetch teacher exams",
      });
    }
  }
);

// ======================================================
// Archive Exam
// ======================================================

app.delete(
  "/api/exams/:examId",
  authMiddleware,
  roleMiddleware(
    "admin",
    "teacher"
  ),
  async (req, res) => {
    try {
      const { examId } =
        req.params;

      const exam =
        await Exam.findById(
          examId
        );

      if (!exam) {
        return res.status(404).json({
          message: "Exam not found",
        });
      }

      exam.status =
        "archived";

      await exam.save();

      res.status(200).json({
        message:
          "Exam archived successfully!",

        exam: exam,
      });
    } catch (error) {
      console.log(
        "Archive Exam Error:"
      );

      console.log(error.message);

      res.status(500).json({
        message: "Server error",
      });
    }
  }
);

// ======================================================
// Delete Exam Permanently
// ======================================================

app.delete(
  "/api/exams/:examId/permanent",
  authMiddleware,
  roleMiddleware(
    "admin",
    "teacher"
  ),
  async (req, res) => {
    try {
      const { examId } =
        req.params;

      const exam =
        await Exam.findById(
          examId
        );

      if (!exam) {
        return res.status(404).json({
          message: "Exam not found",
        });
      }

      await Question.deleteMany({
        exam: examId,
      });

      await Result.deleteMany({
        exam: examId,
      });

      await Exam.findByIdAndDelete(
        examId
      );

      res.status(200).json({
        message:
          "Exam, questions and results permanently deleted successfully!",
      });
    } catch (error) {
      console.log(
        "Permanent Delete Exam Error:"
      );

      console.log(error.message);

      res.status(500).json({
        message:
          "Server error while permanently deleting exam",
      });
    }
  }
);

// ======================================================
// Publish Exam
// ======================================================

app.patch(
  "/api/exams/:examId/publish",
  authMiddleware,
  roleMiddleware(
    "admin",
    "teacher"
  ),
  async (req, res) => {
    try {
      const { examId } =
        req.params;

      const exam =
        await Exam.findById(
          examId
        );

      if (!exam) {
        return res.status(404).json({
          message: "Exam not found",
        });
      }

      if (
        !exam.startTime ||
        !exam.endTime
      ) {
        return res.status(400).json({
          message:
            "Exam start time and end time are required before publishing",
        });
      }

      if (
        exam.endTime <=
        exam.startTime
      ) {
        return res.status(400).json({
          message:
            "End time must be after start time",
        });
      }

      exam.status =
        "published";

      await exam.save();

      res.status(200).json({
        message:
          "Exam published successfully!",

        exam: exam,
      });
    } catch (error) {
      console.log(
        "Publish Exam Error:"
      );

      console.log(error.message);

      res.status(500).json({
        message: "Server error",
      });
    }
  }
);

// ======================================================
// Get Published Exams for Student
// ONE ATTEMPT SYSTEM
// ======================================================

app.get(
  "/api/student/exams",
  authMiddleware,
  roleMiddleware("student"),
  async (req, res) => {
    try {
      const now =
        new Date();

      const studentId =
        req.user.id ||
        req.user.userId ||
        req.user._id;

      const student =
        await User.findById(
          studentId
        ).select("department");

      if (!student) {
        return res.status(404).json({
          message:
            "Student not found",
        });
      }

      const exams =
        await Exam.find({
          status:
            "published",

          startTime: {
            $lte: now,
          },

          endTime: {
            $gte: now,
          },
        })
          .select(
            "title subject description duration totalMarks startTime endTime createdBy department"
          )
          .sort({
            createdAt: -1,
          });

      const examIds =
        exams.map(
          (exam) => exam._id
        );

      const attemptedResults =
        await Result.find({
          student:
            studentId,

          exam: {
            $in: examIds,
          },
        }).select("_id exam");

      const attemptedResultMap =
        new Map();

      attemptedResults.forEach(
        (result) => {
          attemptedResultMap.set(
            result.exam.toString(),
            result._id.toString()
          );
        }
      );

      const examsWithAccess =
        exams.map((exam) => {
          // ==========================================
          // FIXED DEPARTMENT COMPARISON
          // ==========================================

          const studentDepartment =
            normalizeDepartment(
              student.department
            );

          const examDepartment =
            normalizeDepartment(
              exam.department
            );

          const departmentAllowed =
            !!studentDepartment &&
            !!examDepartment &&
            studentDepartment ===
              examDepartment;

          const resultId =
            attemptedResultMap.get(
              exam._id.toString()
            ) || null;

          const alreadyAttempted =
            !!resultId;

          const canAttempt =
            departmentAllowed &&
            !alreadyAttempted;

          let accessMessage = "";

          if (
            alreadyAttempted
          ) {
            accessMessage =
              "You have already attempted this exam. Multiple attempts are not allowed.";
          } else if (
            !departmentAllowed
          ) {
            accessMessage =
              `This examination is only for ${exam.department} students.`;
          } else {
            accessMessage =
              "You can attempt this exam.";
          }

          return {
            ...exam.toObject(),

            canAttempt,

            alreadyAttempted,

            resultId,

            accessMessage,
          };
        });

      res.status(200).json({
        message:
          "Published exams fetched successfully!",

        studentDepartment:
          student.department,

        exams:
          examsWithAccess,
      });
    } catch (error) {
      console.log(
        "Get Published Exams Error:"
      );

      console.log(error.message);

      res.status(500).json({
        message: "Server error",
      });
    }
  }
);

// ======================================================
// Get Exam Questions for Student
// ONE ATTEMPT SECURITY
// ======================================================

app.get(
  "/api/student/exams/:examId/questions",
  authMiddleware,
  roleMiddleware("student"),
  async (req, res) => {
    try {
      const { examId } =
        req.params;

      const now =
        new Date();

      const studentId =
        req.user.id ||
        req.user.userId ||
        req.user._id;

      const student =
        await User.findById(
          studentId
        ).select("department");

      if (!student) {
        return res.status(404).json({
          message:
            "Student not found",
        });
      }

      const exam =
        await Exam.findOne({
          _id: examId,

          status:
            "published",
        }).select(
          "title subject description duration totalMarks startTime endTime department"
        );

      if (!exam) {
        return res.status(404).json({
          message:
            "Published exam not found",
        });
      }

      // ============================================
      // CHECK IF EXAM ALREADY ATTEMPTED
      // ============================================

      const existingResult =
        await Result.findOne({
          student:
            studentId,

          exam:
            examId,
        }).select("_id");

      if (existingResult) {
        return res.status(409).json({
          message:
            "You have already attempted this exam. Multiple attempts are not allowed.",

          code:
            "EXAM_ALREADY_ATTEMPTED",

          alreadyAttempted:
            true,

          resultId:
            existingResult._id,
        });
      }

      // ============================================
      // FIXED DEPARTMENT CHECK
      // ============================================

      const studentDepartment =
        normalizeDepartment(
          student.department
        );

      const examDepartment =
        normalizeDepartment(
          exam.department
        );

      if (
        !studentDepartment ||
        !examDepartment ||
        studentDepartment !==
          examDepartment
      ) {
        return res.status(403).json({
          message:
            `🔒 This examination is only for ${exam.department} students.`,
        });
      }

      // ============================================
      // EXAM TIME CHECK
      // ============================================

      if (
        now < exam.startTime
      ) {
        return res.status(403).json({
          message:
            "Exam has not started yet",
        });
      }

      if (
        now > exam.endTime
      ) {
        return res.status(403).json({
          message:
            "Exam has ended",
        });
      }

      // ============================================
      // GET QUESTIONS
      // ============================================

      const questions =
        await Question.find({
          exam: examId,
        }).select(
          "questionText options marks imageUrl"
        );

      res.status(200).json({
        message:
          "Exam questions fetched successfully!",

        exam:
          exam,

        questions:
          questions,

        alreadyAttempted:
          false,
      });
    } catch (error) {
      console.log(
        "Get Exam Questions Error:"
      );

      console.log(error.message);

      res.status(500).json({
        message:
          "Server error",
      });
    }
  }
);

// ======================================================
// Save Student Anti-Cheating Violation
// ======================================================

app.post(
  "/api/student/exams/:examId/violation",
  authMiddleware,
  roleMiddleware("student"),
  async (req, res) => {
    try {
      const { examId } =
        req.params;

      const {
        type,
        message,
      } = req.body;

      const allowedTypes = [
        "SCREENSHOT_ATTEMPT",
        "TAB_SWITCH",
        "FULLSCREEN_EXIT",
        "COPY_ATTEMPT",
        "PASTE_ATTEMPT",
        "RIGHT_CLICK",
      ];

      if (
        !type ||
        !allowedTypes.includes(
          type
        )
      ) {
        return res.status(400).json({
          message:
            "Invalid violation type",
        });
      }

      const exam =
        await Exam.findById(
          examId
        );

      if (!exam) {
        return res.status(404).json({
          message:
            "Exam not found",
        });
      }

      const violation =
        new Violation({
          student:
            req.user.id,

          exam:
            examId,

          type:
            type,

          message:
            message || "",
        });

      await violation.save();

      const seriousViolationCount =
        await Violation.countDocuments({
          student:
            req.user.id,

          exam:
            examId,

          type: {
            $in: [
              "SCREENSHOT_ATTEMPT",
              "TAB_SWITCH",
              "FULLSCREEN_EXIT",
            ],
          },
        });

      res.status(201).json({
        message:
          "Violation recorded successfully!",

        violation:
          violation,

        seriousViolationCount:
          seriousViolationCount,

        shouldAutoSubmit:
          seriousViolationCount >=
          2,
      });
    } catch (error) {
      console.log(
        "Violation Save Error:"
      );

      console.log(error.message);

      res.status(500).json({
        message:
          "Server error while saving violation",
      });
    }
  }
);

// ======================================================
// Submit Exam Answers
// ONLY ONE ATTEMPT ALLOWED
// ======================================================

app.post(
  "/api/student/exams/:examId/submit",
  authMiddleware,
  roleMiddleware("student"),
  async (req, res) => {
    try {
      const { examId } =
        req.params;

      const { answers } =
        req.body;

      const studentId =
        req.user.id ||
        req.user.userId ||
        req.user._id;

      // ============================================
      // PREVENT MULTIPLE ATTEMPTS
      // ============================================

      const existingResult =
        await Result.findOne({
          student:
            studentId,

          exam:
            examId,
        }).select("_id");

      if (existingResult) {
        return res.status(409).json({
          message:
            "You have already attempted this exam. Multiple attempts are not allowed.",

          code:
            "EXAM_ALREADY_ATTEMPTED",

          alreadyAttempted:
            true,

          resultId:
            existingResult._id,
        });
      }

      // ============================================
      // CHECK ANSWERS
      // ============================================

      if (
        !Array.isArray(
          answers
        ) ||
        answers.length === 0
      ) {
        return res.status(400).json({
          message:
            "Answers are required",
        });
      }

      // ============================================
      // GET STUDENT
      // ============================================

      const student =
        await User.findById(
          studentId
        ).select("department");

      if (!student) {
        return res.status(404).json({
          message:
            "Student not found",
        });
      }

      // ============================================
      // GET EXAM
      // ============================================

      const exam =
        await Exam.findOne({
          _id: examId,

          status:
            "published",
        });

      if (!exam) {
        return res.status(404).json({
          message:
            "Published exam not found",
        });
      }

      // ============================================
      // FIXED DEPARTMENT CHECK
      // ============================================

      const studentDepartment =
        normalizeDepartment(
          student.department
        );

      const examDepartment =
        normalizeDepartment(
          exam.department
        );

      if (
        !studentDepartment ||
        !examDepartment ||
        studentDepartment !==
          examDepartment
      ) {
        return res.status(403).json({
          message:
            `This examination is only for ${exam.department} students.`,
        });
      }

      // ============================================
      // EXAM TIME CHECK
      // ============================================

      const now =
        new Date();

      if (
        now < exam.startTime
      ) {
        return res.status(403).json({
          message:
            "Exam has not started yet",
        });
      }

      if (
        now > exam.endTime
      ) {
        return res.status(403).json({
          message:
            "Exam submission time has ended",
        });
      }

      // ============================================
      // SECOND SAFETY CHECK
      // ============================================

      const doubleCheckResult =
        await Result.findOne({
          student:
            studentId,

          exam:
            examId,
        }).select("_id");

      if (
        doubleCheckResult
      ) {
        return res.status(409).json({
          message:
            "You have already attempted this exam. Multiple attempts are not allowed.",

          code:
            "EXAM_ALREADY_ATTEMPTED",

          alreadyAttempted:
            true,

          resultId:
            doubleCheckResult._id,
        });
      }

      // ============================================
      // GET QUESTIONS
      // ============================================

      const questions =
        await Question.find({
          exam: examId,
        });

      if (
        questions.length === 0
      ) {
        return res.status(400).json({
          message:
            "No questions found for this exam",
        });
      }

      let score = 0;

      // ============================================
      // CHECK STUDENT ANSWERS
      // ============================================

      const result =
        questions.map(
          (question) => {
            const studentAnswer =
              answers.find(
                (answer) =>
                  answer.questionId &&
                  answer.questionId.toString() ===
                    question._id.toString()
              );

            const selectedAnswer =
              studentAnswer
                ? studentAnswer.selectedAnswer
                : null;

            const isCorrect =
              selectedAnswer ===
              question.correctAnswer;

            const marksObtained =
              isCorrect
                ? question.marks
                : 0;

            if (
              isCorrect
            ) {
              score +=
                question.marks;
            }

            return {
              questionId:
                question._id,

              selectedAnswer:
                selectedAnswer,

              isCorrect:
                isCorrect,

              marks:
                marksObtained,
            };
          }
        );

      // ============================================
      // SAVE RESULT
      // ============================================

      const newResult =
        new Result({
          student:
            studentId,

          exam:
            exam._id,

          totalMarks:
            exam.totalMarks,

          obtainedMarks:
            score,

          answers:
            result,
        });

      await newResult.save();

      // ============================================
      // SUCCESS RESPONSE
      // ============================================

      res.status(200).json({
        message:
          "Exam submitted successfully!",

        alreadyAttempted:
          true,

        resultId:
          newResult._id,

        examId:
          exam._id,

        totalMarks:
          exam.totalMarks,

        obtainedMarks:
          score,

        result:
          result,
      });
    } catch (error) {
      console.log(
        "Submit Exam Error:"
      );

      console.log(error.message);

      res.status(500).json({
        message:
          "Server error",
      });
    }
  }
);

// ======================================================
// Get Student Result
// ======================================================

app.get(
  "/api/student/results/:examId",
  authMiddleware,
  roleMiddleware("student"),
  async (req, res) => {
    try {
      const { examId } =
        req.params;

      const result =
        await Result.findOne({
          student:
            req.user.id,

          exam:
            examId,
        })
          .populate(
            "exam",
            "title subject totalMarks duration"
          )
          .populate(
            "student",
            "name email"
          );

      if (!result) {
        return res.status(404).json({
          message:
            "Result not found",
        });
      }

      res.status(200).json({
        message:
          "Result fetched successfully!",

        result:
          result,
      });
    } catch (error) {
      console.log(
        "Get Student Result Error:"
      );

      console.log(error.message);

      res.status(500).json({
        message:
          "Server error",
      });
    }
  }
);

// ======================================================
// Get All Results of Logged-in Student
// ======================================================

app.get(
  "/api/student/results",
  authMiddleware,
  roleMiddleware("student"),
  async (req, res) => {
    try {
      const savedResults =
        await Result.find({
          student:
            req.user.id,
        })
          .populate(
            "exam",
            "title subject department totalMarks duration"
          )
          .sort({
            createdAt: -1,
          });

      const results =
        savedResults.map(
          (result) => {
            const answers =
              result.answers || [];

            const attemptedQuestions =
              answers.filter(
                (answer) =>
                  answer.selectedAnswer !==
                    null &&
                  answer.selectedAnswer !==
                    undefined &&
                  answer.selectedAnswer !==
                    ""
              ).length;

            const correctAnswers =
              answers.filter(
                (answer) =>
                  answer.isCorrect ===
                  true
              ).length;

            const wrongAnswers =
              answers.filter(
                (answer) =>
                  answer.selectedAnswer !==
                    null &&
                  answer.selectedAnswer !==
                    undefined &&
                  answer.selectedAnswer !==
                    "" &&
                  answer.isCorrect ===
                    false
              ).length;

            const totalMarks =
              result.totalMarks ||
              0;

            const obtainedMarks =
              result.obtainedMarks ||
              0;

            const percentage =
              totalMarks > 0
                ? Number(
                    (
                      (obtainedMarks /
                        totalMarks) *
                      100
                    ).toFixed(
                      2
                    )
                  )
                : 0;

            return {
              _id:
                result._id,

              exam:
                result.exam,

              totalMarks,

              obtainedMarks,

              attemptedQuestions,

              correctAnswers,

              wrongAnswers,

              totalQuestions:
                answers.length,

              percentage,

              status:
                percentage >=
                40
                  ? "PASS"
                  : "FAIL",

              submittedAt:
                result.createdAt,
            };
          }
        );

      res.status(200).json({
        message:
          "Student result history fetched successfully!",

        results,
      });
    } catch (error) {
      console.log(
        "Student Result History Error:"
      );

      console.log(error.message);

      res.status(500).json({
        message:
          "Server error while fetching result history",
      });
    }
  }
);

// ======================================================
// Teacher/Admin - Get Results of an Exam
// ======================================================

app.get(
  "/api/exams/:examId/results",
  authMiddleware,
  roleMiddleware(
    "admin",
    "teacher"
  ),
  async (req, res) => {
    try {
      const { examId } =
        req.params;

      const exam =
        await Exam.findById(
          examId
        );

      if (!exam) {
        return res.status(404).json({
          message:
            "Exam not found",
        });
      }

      const savedResults =
        await Result.find({
          exam:
            examId,
        })
          .populate(
            "student",
            "name email"
          )
          .populate(
            "exam",
            "title subject totalMarks duration"
          )
          .sort({
            createdAt: -1,
          });

      const violations =
        await Violation.find({
          exam:
            examId,
        }).sort({
          occurredAt: 1,
        });

      const violationSummaryByStudent =
        {};

      violations.forEach(
        (violation) => {
          const studentId =
            violation.student.toString();

          if (
            !violationSummaryByStudent[
              studentId
            ]
          ) {
            violationSummaryByStudent[
              studentId
            ] = {
              screenshotAttempts:
                0,

              tabSwitches:
                0,

              fullscreenExits:
                0,

              copyAttempts:
                0,

              pasteAttempts:
                0,

              rightClickAttempts:
                0,

              totalSeriousViolations:
                0,

              totalLoggedEvents:
                0,
            };
          }

          const summary =
            violationSummaryByStudent[
              studentId
            ];

          summary.totalLoggedEvents +=
            1;

          if (
            violation.type ===
            "SCREENSHOT_ATTEMPT"
          ) {
            summary.screenshotAttempts +=
              1;

            summary.totalSeriousViolations +=
              1;
          }

          if (
            violation.type ===
            "TAB_SWITCH"
          ) {
            summary.tabSwitches +=
              1;

            summary.totalSeriousViolations +=
              1;
          }

          if (
            violation.type ===
            "FULLSCREEN_EXIT"
          ) {
            summary.fullscreenExits +=
              1;

            summary.totalSeriousViolations +=
              1;
          }

          if (
            violation.type ===
            "COPY_ATTEMPT"
          ) {
            summary.copyAttempts +=
              1;
          }

          if (
            violation.type ===
            "PASTE_ATTEMPT"
          ) {
            summary.pasteAttempts +=
              1;
          }

          if (
            violation.type ===
            "RIGHT_CLICK"
          ) {
            summary.rightClickAttempts +=
              1;
          }
        }
      );

      const results =
        savedResults.map(
          (result) => {
            const answers =
              result.answers ||
              [];

            const attemptedQuestions =
              answers.filter(
                (answer) =>
                  answer.selectedAnswer !==
                    null &&
                  answer.selectedAnswer !==
                    undefined &&
                  answer.selectedAnswer !==
                    ""
              ).length;

            const correctAnswers =
              answers.filter(
                (answer) =>
                  answer.isCorrect ===
                  true
              ).length;

            const wrongAnswers =
              answers.filter(
                (answer) =>
                  answer.selectedAnswer !==
                    null &&
                  answer.selectedAnswer !==
                    undefined &&
                  answer.selectedAnswer !==
                    "" &&
                  answer.isCorrect ===
                    false
              ).length;

            const studentId =
              result.student?._id?.toString();

            const antiCheating =
              studentId &&
              violationSummaryByStudent[
                studentId
              ]
                ? violationSummaryByStudent[
                    studentId
                  ]
                : {
                    screenshotAttempts:
                      0,

                    tabSwitches:
                      0,

                    fullscreenExits:
                      0,

                    copyAttempts:
                      0,

                    pasteAttempts:
                      0,

                    rightClickAttempts:
                      0,

                    totalSeriousViolations:
                      0,

                    totalLoggedEvents:
                      0,
                  };

            return {
              _id:
                result._id,

              student:
                result.student,

              exam:
                result.exam,

              totalMarks:
                result.totalMarks,

              obtainedMarks:
                result.obtainedMarks,

              attemptedQuestions:
                attemptedQuestions,

              correctAnswers:
                correctAnswers,

              wrongAnswers:
                wrongAnswers,

              totalQuestions:
                answers.length,

              submittedAt:
                result.createdAt,

              antiCheating:
                antiCheating,
            };
          }
        );

      res.status(200).json({
        message:
          "Exam results fetched successfully!",

        exam: {
          _id:
            exam._id,

          title:
            exam.title,

          subject:
            exam.subject,

          totalMarks:
            exam.totalMarks,
        },

        results:
          results,
      });
    } catch (error) {
      console.log(
        "Get Exam Results Error:"
      );

      console.log(error.message);

      res.status(500).json({
        message:
          "Server error while fetching exam results",
      });
    }
  }
);

// ======================================================
// Admin - Get All Results
// ======================================================

app.get(
  "/api/admin/results",
  authMiddleware,
  roleMiddleware("admin"),
  async (req, res) => {
    try {
      const savedResults =
        await Result.find({})
          .populate(
            "student",
            "name email department"
          )
          .populate(
            "exam",
            "title subject totalMarks duration"
          )
          .sort({
            createdAt: -1,
          });

      const results =
        savedResults.map(
          (result) => {
            const answers =
              result.answers ||
              [];

            const attemptedQuestions =
              answers.filter(
                (answer) =>
                  answer.selectedAnswer !==
                    null &&
                  answer.selectedAnswer !==
                    undefined &&
                  answer.selectedAnswer !==
                    ""
              ).length;

            const correctAnswers =
              answers.filter(
                (answer) =>
                  answer.isCorrect ===
                  true
              ).length;

            const wrongAnswers =
              answers.filter(
                (answer) =>
                  answer.selectedAnswer !==
                    null &&
                  answer.selectedAnswer !==
                    undefined &&
                  answer.selectedAnswer !==
                    "" &&
                  answer.isCorrect ===
                    false
              ).length;

            const totalMarks =
              result.totalMarks ||
              0;

            const obtainedMarks =
              result.obtainedMarks ||
              0;

            const percentage =
              totalMarks > 0
                ? Number(
                    (
                      (obtainedMarks /
                        totalMarks) *
                      100
                    ).toFixed(
                      2
                    )
                  )
                : 0;

            return {
              _id:
                result._id,

              student:
                result.student,

              exam:
                result.exam,

              totalMarks:
                totalMarks,

              obtainedMarks:
                obtainedMarks,

              percentage:
                percentage,

              status:
                percentage >=
                40
                  ? "PASS"
                  : "FAIL",

              attemptedQuestions:
                attemptedQuestions,

              correctAnswers:
                correctAnswers,

              wrongAnswers:
                wrongAnswers,

              totalQuestions:
                answers.length,

              submittedAt:
                result.createdAt,
            };
          }
        );

      res.status(200).json({
        message:
          "All results fetched successfully!",

        totalResults:
          results.length,

        results:
          results,
      });
    } catch (error) {
      console.log(
        "Admin Get All Results Error:"
      );

      console.log(error.message);

      res.status(500).json({
        message:
          "Server error while fetching results",
      });
    }
  }
);

// ======================================================
// Start Server
// ======================================================

app.listen(PORT, () => {
  console.log(
    `Server is running on http://localhost:${PORT}`
  );
});