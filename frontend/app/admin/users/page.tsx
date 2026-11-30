"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { DEPARTMENTS } from "../../lib/departments";

type UserItem = {
  _id: string;
  name: string;
  email: string;
  role: "student" | "teacher";
  department?: string;
  registrationNumber?: string;
  section?: string;
};

const inputClass =
  "w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 text-white placeholder-slate-400 outline-none focus:border-blue-500";

const labelClass = "block text-slate-200 mb-2";

export default function AdminUsersPage() {
  const router = useRouter();

  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Create user fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"student" | "teacher">("student");
  const [department, setDepartment] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [section, setSection] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Edit user fields
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editRole, setEditRole] = useState<"student" | "teacher">("student");
  const [editDepartment, setEditDepartment] = useState("");
  const [editRegistrationNumber, setEditRegistrationNumber] = useState("");
  const [editSection, setEditSection] = useState("");
  const [editPassword, setEditPassword] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // FETCH USERS
  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(
        "http://localhost:5001/api/admin/users",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Failed to load users.");
        return;
      }

      setUsers(data.users || []);
    } catch (error) {
      console.error(error);
      setError("Unable to connect to backend.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  // CREATE USER
  const handleCreateUser = async (event: FormEvent) => {
    event.preventDefault();

    setMessage("");
    setError("");

    if (!name.trim() || !email.trim() || !password.trim()) {
      setError("Name, Email and Password are required.");
      return;
    }

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(
        "http://localhost:5001/api/admin/users",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            password,
            role,
            department,
            registrationNumber: registrationNumber.trim(),
            section: section.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Failed to create user.");
        return;
      }

      setMessage("User created successfully!");

      setName("");
      setEmail("");
      setPassword("");
      setRole("student");
      setDepartment("");
      setRegistrationNumber("");
      setSection("");
      setShowPassword(false);

      await fetchUsers();
    } catch (error) {
      console.error(error);
      setError("Something went wrong while creating user.");
    }
  };

  // START EDIT
  const startEditing = (user: UserItem) => {
    setEditingUser(user);
    setEditName(user.name);
    setEditEmail(user.email);
    setEditRole(user.role);
    setEditDepartment(user.department || "");
    setEditRegistrationNumber(user.registrationNumber || "");
    setEditSection(user.section || "");
    setEditPassword("");
    setMessage("");
    setError("");
  };

  // CANCEL EDIT
  const cancelEditing = () => {
    setEditingUser(null);
    setEditName("");
    setEditEmail("");
    setEditRole("student");
    setEditDepartment("");
    setEditRegistrationNumber("");
    setEditSection("");
    setEditPassword("");
  };

  // UPDATE USER
  const handleUpdateUser = async (event: FormEvent) => {
    event.preventDefault();

    if (!editingUser) return;

    setMessage("");
    setError("");

    if (!editName.trim() || !editEmail.trim()) {
      setError("Name and Email are required.");
      return;
    }

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(
        `http://localhost:5001/api/admin/users/${editingUser._id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: editName.trim(),
            email: editEmail.trim(),
            role: editRole,
            department: editDepartment,
            registrationNumber: editRegistrationNumber.trim(),
            section: editSection.trim(),
            password: editPassword,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Failed to update user.");
        return;
      }

      setMessage("User updated successfully!");
      cancelEditing();
      await fetchUsers();
    } catch (error) {
      console.error(error);
      setError("Something went wrong while updating user.");
    }
  };

  // DELETE USER
  const handleDeleteUser = async (user: UserItem) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${user.name}?`
    );

    if (!confirmed) return;

    try {
      setMessage("");
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(
        `http://localhost:5001/api/admin/users/${user._id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Failed to delete user.");
        return;
      }

      setMessage("User deleted successfully!");
      await fetchUsers();
    } catch (error) {
      console.error(error);
      setError("Something went wrong while deleting user.");
    }
  };

  const studentCount = users.filter(
    (user) => user.role === "student"
  ).length;

  const teacherCount = users.filter(
    (user) => user.role === "teacher"
  ).length;

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6 md:p-8">
      <div className="max-w-5xl mx-auto">
        <button
          type="button"
          onClick={() => router.push("/admin")}
          className="text-blue-400 hover:underline mb-5"
        >
          ← Back to Admin Dashboard
        </button>

        <h1 className="text-3xl font-bold">Manage Users</h1>

        <p className="text-slate-300 mt-2">
          Create, view, edit and delete Student and Teacher accounts.
        </p>

        {message && (
          <div
            role="status"
            className="bg-green-900 border border-green-700 text-green-200 p-4 rounded-xl mt-6"
          >
            {message}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="bg-red-900 border border-red-700 text-red-200 p-4 rounded-xl mt-6"
          >
            {error}
          </div>
        )}

        {/* CREATE USER */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mt-8">
          <h2 className="text-2xl font-bold mb-6">Create New User</h2>

          <form onSubmit={handleCreateUser} className="space-y-5">
            <div>
              <label htmlFor="name" className={labelClass}>
                Name
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter full name"
                required
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="email" className={labelClass}>
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter email"
                required
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="registrationNumber" className={labelClass}>
                Registration Number
              </label>
              <input
                id="registrationNumber"
                type="text"
                value={registrationNumber}
                onChange={(e) => setRegistrationNumber(e.target.value)}
                placeholder="Enter registration number"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="section" className={labelClass}>
                Section
              </label>
              <input
                id="section"
                type="text"
                value={section}
                onChange={(e) => setSection(e.target.value)}
                placeholder="Enter section, e.g. A, B or C-55-B"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="password" className={labelClass}>
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  autoComplete="new-password"
                  required
                  className={`${inputClass} pr-14`}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-xl"
                >
                  {showPassword ? "🙈" : "👁️"}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="role" className={labelClass}>
                Role
              </label>
              <select
                id="role"
                value={role}
                onChange={(e) =>
                  setRole(e.target.value as "student" | "teacher")
                }
                className={inputClass}
              >
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
              </select>
            </div>

            <div>
              <label htmlFor="department" className={labelClass}>
                Department
              </label>
              <select
                id="department"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className={inputClass}
              >
                <option value="">Select Department</option>
                {DEPARTMENTS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-7 py-3 rounded-lg"
            >
              Create User
            </button>
          </form>
        </div>

        {/* USER RECORDS */}
        <div className="mt-10">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold">User Records</h2>
              <p className="text-slate-300 mt-1">
                All generated Student and Teacher accounts.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <div className="bg-blue-950 border border-blue-800 text-blue-300 px-4 py-2 rounded-lg">
                Students: {studentCount}
              </div>
              <div className="bg-green-950 border border-green-800 text-green-300 px-4 py-2 rounded-lg">
                Teachers: {teacherCount}
              </div>
            </div>
          </div>

          {loading ? (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-300">
              Loading Users...
            </div>
          ) : users.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-300">
              No users found.
            </div>
          ) : (
            <div className="space-y-4">
              {users.map((user) => (
                <div
                  key={user._id}
                  className="bg-slate-900 border border-slate-800 rounded-xl p-6"
                >
                  {editingUser?._id === user._id ? (
                    <form onSubmit={handleUpdateUser} className="space-y-4">
                      <h3 className="text-xl font-bold">Edit User</h3>

                      <div>
                        <label htmlFor="editName" className={labelClass}>
                          Name
                        </label>
                        <input
                          id="editName"
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          required
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label htmlFor="editEmail" className={labelClass}>
                          Email
                        </label>
                        <input
                          id="editEmail"
                          type="email"
                          value={editEmail}
                          onChange={(e) => setEditEmail(e.target.value)}
                          required
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="editRegistrationNumber"
                          className={labelClass}
                        >
                          Registration Number
                        </label>
                        <input
                          id="editRegistrationNumber"
                          type="text"
                          value={editRegistrationNumber}
                          onChange={(e) =>
                            setEditRegistrationNumber(e.target.value)
                          }
                          placeholder="Enter registration number"
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label htmlFor="editSection" className={labelClass}>
                          Section
                        </label>
                        <input
                          id="editSection"
                          type="text"
                          value={editSection}
                          onChange={(e) => setEditSection(e.target.value)}
                          placeholder="Enter section, e.g. A, B or C-55-B"
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label htmlFor="editRole" className={labelClass}>
                          Role
                        </label>
                        <select
                          id="editRole"
                          value={editRole}
                          onChange={(e) =>
                            setEditRole(
                              e.target.value as "student" | "teacher"
                            )
                          }
                          className={inputClass}
                        >
                          <option value="student">Student</option>
                          <option value="teacher">Teacher</option>
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="editDepartment"
                          className={labelClass}
                        >
                          Department
                        </label>
                        <select
                          id="editDepartment"
                          value={editDepartment}
                          onChange={(e) => setEditDepartment(e.target.value)}
                          className={inputClass}
                        >
                          <option value="">Select Department</option>
                          {DEPARTMENTS.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label htmlFor="editPassword" className={labelClass}>
                          New Password
                        </label>
                        <input
                          id="editPassword"
                          type="password"
                          value={editPassword}
                          onChange={(e) => setEditPassword(e.target.value)}
                          autoComplete="new-password"
                          placeholder="Leave blank to keep old password"
                          className={inputClass}
                        />
                      </div>

                      <div className="flex flex-wrap gap-3">
                        <button
                          type="submit"
                          className="bg-green-600 hover:bg-green-700 px-5 py-2 rounded-lg font-semibold"
                        >
                          Save Changes
                        </button>
                        <button
                          type="button"
                          onClick={cancelEditing}
                          className="bg-slate-700 hover:bg-slate-600 px-5 py-2 rounded-lg"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
                      <div className="min-w-0">
                        <h3 className="text-xl font-bold break-words">
                          {user.name}
                        </h3>

                        <p className="text-slate-300 mt-1 break-all">
                          {user.email}
                        </p>

                        <p className="text-slate-200 mt-3 break-words">
                          <span className="font-semibold">
                            Registration Number:
                          </span>{" "}
                          {user.registrationNumber || "Not Assigned"}
                        </p>

                        <p className="text-slate-200 mt-1 break-words">
                          <span className="font-semibold">Section:</span>{" "}
                          {user.section || "Not Assigned"}
                        </p>

                        <div className="flex flex-wrap gap-2 mt-3">
                          <span className="bg-blue-950 border border-blue-800 text-blue-300 px-3 py-1 rounded-full text-sm capitalize">
                            {user.role}
                          </span>

                          <span className="bg-purple-950 border border-purple-800 text-purple-300 px-3 py-1 rounded-full text-sm">
                            Department: {user.department || "Not Assigned"}
                          </span>
                        </div>
                      </div>

                      <div className="flex gap-3 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditing(user)}
                          className="bg-yellow-600 hover:bg-yellow-700 px-5 py-2 rounded-lg font-semibold"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(user)}
                          className="bg-red-600 hover:bg-red-700 px-5 py-2 rounded-lg font-semibold"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}