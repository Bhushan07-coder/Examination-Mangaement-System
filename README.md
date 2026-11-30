# 🎓 Examination Management System (EMS)

## 📌 Project Overview

The **Examination Management System (EMS)** is a web-based application designed to simplify and manage the examination process in educational institutions.

The system provides separate dashboards for **Admin, Teachers, and Students**, allowing each user to perform their tasks efficiently.

It helps manage users, examinations, questions, results, and student examination activities through a centralized platform.

## 🎯 Objectives

- To automate the examination management process.
- To provide separate portals for Admin, Teachers, and Students.
- To simplify exam creation and management.
- To conduct online examinations.
- To automatically evaluate student responses.
- To generate and manage examination results.
- To monitor student examination activities and record violations.

## 🚀 Key Features

### 👨‍💼 Admin Module
- Secure Admin Login.
- Manage student and teacher accounts.
- View and manage registered users.
- Manage examination activities.
- Monitor examination results.

### 👨‍🏫 Teacher Module
- Secure Teacher Login.
- Create and manage examinations.
- Add, edit, and delete questions.
- Upload question images and diagrams.
- Set exam duration and total marks.
- Publish examinations.
- View student results.
- Monitor examination violations.

### 👨‍🎓 Student Module
- Secure Student Login.
- View available examinations.
- Attempt published examinations.
- Answer multiple-choice questions.
- Submit examinations.
- View examination results.
- Check previous examination results.

### 🛡️ Examination Monitoring
- Record examination violations.
- Track suspicious student activities.
- Display violation warnings and details.
- Maintain examination monitoring records.

## 🛠️ Technologies Used

### Frontend
- Next.js
- React.js
- TypeScript
- Tailwind CSS

### Backend
- Node.js
- Express.js

### Database
- MongoDB Atlas
- Mongoose

### Authentication & Security
- JSON Web Token (JWT)
- bcryptjs
- Role-Based Access Control

### Development Tools
- Visual Studio Code
- Postman
- Git & GitHub

## 🏗️ Project Architecture

The project follows a frontend-backend architecture.

- **Frontend:** Provides the user interface and dashboards.
- **Backend:** Handles APIs, authentication, exam operations, and business logic.
- **Database:** Stores user details, exams, questions, and results.

## 📂 Project Structure

```text
examination-management-system/
│
├── backend/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── tests/
│   ├── .env
│   ├── app.js
│   └── seedAdmin.js
│
└── frontend/
    ├── app/
    ├── components/
    ├── public/
    ├── package.json
    └── ...
```

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### 2. Navigate to the Project

```bash
cd examination-management-system
```

### 3. Setup Backend

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder and configure:

```env
PORT=5001
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

Start the backend server:

```bash
node app.js
```

Backend runs at:

`http://localhost:5001`

### 4. Setup Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at:

`http://localhost:3000`

## 🔐 Security Features

- JWT-based authentication.
- Password hashing using bcryptjs.
- Role-based access control.
- Protected API routes.
- Secure handling of examination data.

## 🔮 Future Enhancements

- Advanced online examination monitoring.
- Screenshot capture and desktop-level exam monitoring.
- AI-based suspicious activity detection.
- Detailed analytics and performance reports.
- Department-wise result analysis.
- Cloud deployment and scalability improvements.

## 🎓 Project Information

**Project Name:** Examination Management System (EMS)

**Project Type:** Major Project

**Degree:** B.Tech – Computer Science & Artificial Intelligence

**Developed By:** Bhushan Kumar

**University:** DAV University

## 📌 Conclusion

The Examination Management System provides a centralized and efficient solution for managing online examinations. It reduces manual work, improves examination management, and makes the examination process more organized for administrators, teachers, and students.

---

⭐ If you find this project useful, feel free to explore the repository!
