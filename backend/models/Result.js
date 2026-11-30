const mongoose = require("mongoose");

const resultSchema = new mongoose.Schema(
    {
        student: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        exam: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Exam",
            required: true
        },

        totalMarks: {
            type: Number,
            required: true
        },

        obtainedMarks: {
            type: Number,
            required: true
        },

        answers: [
            {
                questionId: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "Question",
                    required: true
                },

                selectedAnswer: {
                    type: String,
                    default: null
                },

                isCorrect: {
                    type: Boolean,
                    required: true
                },

                marks: {
                    type: Number,
                    required: true
                }
            }
        ]
    },
    {
        timestamps: true
    }
);

const Result = mongoose.model("Result", resultSchema);

module.exports = Result;