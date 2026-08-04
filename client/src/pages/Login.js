import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import api from "../utils/api";

const roleOptions = [
  {
    value: "admin",
    title: "Admin Login",
    description: "Control users, monitor campus KPIs, and drive institutional decisions.",
    badge: "Command Center",
  },
  {
    value: "faculty",
    title: "Faculty Login",
    description: "Track attendance, publish results, and focus on students who need support.",
    badge: "Mentor Console",
  },
  {
    value: "student",
    title: "Student Login",
    description: "See attendance, marks, notices, and your academic updates.",
    badge: "Academic Portal",
  },
  {
    value: "student_section",
    title: "Student Section Login",
    description: "Verify documents, manage admissions, and oversee student records.",
    badge: "Admissions Office",
  },
  {
    value: "accounts",
    title: "Accounts Login",
    description: "Assign fees, process payments, and manage financial transactions.",
    badge: "Finance Office",
  },
];

function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "", role: "admin" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = ({ target }) => {
    setForm((current) => ({ ...current, [target.name]: target.value }));
  };

  const handleRoleSelect = (role) => {
    setForm((current) => ({ ...current, role }));
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const { data } = await api.post("/auth/login", form);
      localStorage.setItem("user", JSON.stringify(data));
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    } finally {
      setSubmitting(false);
    }
  };

  const activeRole = roleOptions.find((option) => option.value === form.role);

  return (
    <section className="auth-shell">
      <div className="auth-layout">
        <article className="auth-hero">
          <div className="auth-hero-copy">
            <p className="eyebrow">Secure ERP</p>
            <h1>Welcome to Secure ERP</h1>
            <p className="muted-text">Manage students, faculty, attendance, results, and notices from one place.</p>
          </div>

          <div className="hero-metrics">
            <div className="hero-metric">
              <span>Admin Access</span>
              <strong>Full Control</strong>
              <small className="tiny-label">users, records, and campus overview</small>
            </div>
            <div className="hero-metric">
              <span>Faculty Access</span>
              <strong>Academic Work</strong>
              <small className="tiny-label">attendance, results, and notices</small>
            </div>
            <div className="hero-metric">
              <span>Student Access</span>
              <strong>Personal Portal</strong>
              <small className="tiny-label">attendance, results, and updates</small>
            </div>
            <div className="hero-metric">
              <span>Student Section</span>
              <strong>Admissions Hub</strong>
              <small className="tiny-label">document verification and student records</small>
            </div>
          </div>
        </article>

        <div className="auth-card">
          <p className="eyebrow">Choose your portal</p>
          <h1>{activeRole?.title}</h1>
          <p className="muted-text">{activeRole?.description}</p>

          <div className="role-grid">
            {roleOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`role-option${form.role === option.value ? " active" : ""}`}
                onClick={() => handleRoleSelect(option.value)}
              >
                <small>{option.badge}</small>
                <strong>{option.title}</strong>
                <p>{option.description}</p>
              </button>
            ))}
          </div>

          <div className="section-divider" />

          {error ? <div className="alert error">{error}</div> : null}

          <form onSubmit={handleSubmit} className="auth-form">
            <input name="email" type="email" placeholder={`${form.role}@college.edu`} value={form.email} onChange={handleChange} required />
            <input name="password" type="password" placeholder="Password" value={form.password} onChange={handleChange} required />
            <select name="role" value={form.role} onChange={handleChange}>
              {roleOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.title}
                </option>
              ))}
            </select>
            <button type="submit">{submitting ? "Signing in..." : `Login as ${activeRole?.title.replace(" Login", "")}`}</button>
          </form>

          <p className="muted-text centered">
            Need an account? <Link to="/signup">Create one</Link>
          </p>
        </div>
      </div>
    </section>
  );
}

export default Login;
