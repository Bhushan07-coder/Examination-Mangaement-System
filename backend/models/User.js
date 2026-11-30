const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        password: {
            type: String,
            required: true
        },

        role: {
            type: String,
            enum: ["admin", "teacher", "student"],
            default: "student"
        },

        // Department of Teacher / Student
        department: {
            type: String,
            trim: true,
            default: ""
        },

        // Student Roll Number
        registrationNumber: {
    type: String,
    trim: true,
    default: ""
},
        // Student Section
        section: {
            type: String,
            trim: true,
            uppercase: true,
            default: ""
        }
    },
    {
        timestamps: true
    }
);

// Hash password before saving
userSchema.pre("save", async function () {
    if (!this.isModified("password")) {
        return;
    }

    this.password = await bcrypt.hash(
        this.password,
        10
    );
});

const User = mongoose.model(
    "User",
    userSchema
);

module.exports = User;