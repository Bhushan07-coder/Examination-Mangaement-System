const mongoose = require("mongoose");

const violationSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    exam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Exam",
      required: true,
    },

    type: {
      type: String,
      enum: [
        "SCREENSHOT_ATTEMPT",
        "TAB_SWITCH",
        "FULLSCREEN_EXIT",
        "COPY_ATTEMPT",
        "PASTE_ATTEMPT",
        "RIGHT_CLICK",
      ],
      required: true,
    },

    message: {
      type: String,
      default: "",
    },

    occurredAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Violation", violationSchema);