require("dotenv").config();

const mongoose = require("mongoose");
const User = require("./models/User");

const createStudent = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB connected!");

        // Remove existing student with this email
        await User.deleteOne({
            email: "student@ems.com"
        });

        // Create fresh student
        const student = new User({
            name: "Test Student",
            email: "student@ems.com",
            password: "Student@12345",
            role: "student"
        });

        await student.save();

        console.log("Student created successfully!");
        console.log("Email: student@ems.com");
        console.log("Password: Student@12345");
        console.log("Role: student");

        await mongoose.disconnect();
        process.exit(0);

    } catch (error) {
        console.log("Error creating student:");
        console.log(error.message);
        process.exit(1);
    }
};

createStudent();