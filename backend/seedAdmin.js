require("dotenv").config();

const mongoose = require("mongoose");
const User = require("./models/User");

const createAdmin = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB connected!");

        // Delete existing admin
        await User.deleteMany({
            role: "admin"
        });

        console.log("Old admin deleted!");

        // Create fresh admin
        const admin = new User({
            name: "System Admin",
            email: "admin@ems.com",
            password: "Admin@12345",
            role: "admin"
        });

        await admin.save();

        console.log("New admin created successfully!");
        console.log("Email: admin@ems.com");
        console.log("Password: Admin@12345");

        await mongoose.disconnect();
        process.exit(0);

    } catch (error) {
        console.log("Error creating admin:");
        console.log(error.message);
        process.exit(1);
    }
};

createAdmin();