const mongoose = require("mongoose");

const examSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    subject: {
      type: String,
      required: true,
      trim: true,
    },

    // Department for which this exam is created
    department: {
      type: String,
      required: true,
      trim: true,
      default: "General",
    },

    description: {
      type: String,
      trim: true,
    },

    duration: {
      type: Number,
      required: true,
    },

    totalMarks: {
      type: Number,
      required: true,
    },

    // Exam availability start time
    startTime: {
      type: Date,
      required: true,
    },

    // Exam availability end time
    endTime: {
      type: Date,
      required: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    status: {
      type: String,
      enum: [
        "draft",
        "published",
        "completed",
        "archived",
      ],
      default: "draft",
    },
  },
  {
    timestamps: true,
  }
);

const Exam = mongoose.model(
  "Exam",
  examSchema
);

module.exports = Exam;