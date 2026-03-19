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
    description: "View attendance, marks, notices, and your academic updates.",
    badge: "Academic Portal",
  },
];

function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "", role: "admin" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = ({ target }) => {
    setForm((c) => ({ ...c, [target.name]: target.value }));
  };

  const handleRoleSelect = (role) => {
    setForm((c) => ({ ...c, role }));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const { data } = await api.post("/auth/login", form);
      localStorage.setItem("user", JSON.stringify(data));
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed. Please check your credentials.");
    } finally {
      setSubmitting(false);
    }
  };

  const activeRole = roleOptions.find((o) => o.value === form.role);

  return (
    <section className="auth-shell">
      <div className="auth-layout">

        {/* Hero panel */}
        <article className="auth-hero">
          <div>
            <p className="eyebrow">Secure ERP</p>
            <h1>Campus Intelligence Suite</h1>
            <p className="muted-text" style={{ marginTop: "10px" }}>
              Manage students, faculty, attendance, results, and notices from one unified platform.
            </p>
          </div>

          <div className="hero-metrics">
            <div className="hero-metric">
              <span>Admin Access</span>
              <strong>Full Control</strong>
              <small>users, records, campus overview</small>
            </div>
            <div className="hero-metric">
              <span>Faculty Access</span>
              <strong>Academic Work</strong>
              <small>attendance, results, notices</small>
            </div>
            <div className="hero-metric">
              <span>Student Access</span>
              <strong>My Portal</strong>
              <small>attendance, results, updates</small>
            </div>
          </div>
        </article>

        {/* Login card */}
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

          <div className="section-divider" style={{ margin: "18px 0" }} />

          {error && <div className="alert error" style={{ marginBottom: "12px" }}>{error}</div>}

          <form onSubmit={handleSubmit} className="auth-form">
            <div>
              <label className="form-label">Email address</label>
              <input
                name="email"
                type="email"
                placeholder={`${form.role}@college.edu`}
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>
            <div>
              <label className="form-label">Password</label>
              <input
                name="password"
                type="password"
                placeholder="Your password"
                value={form.password}
                onChange={handleChange}
                required
              />
            </div>
            <select name="role" value={form.role} onChange={handleChange}>
              {roleOptions.map((o) => (
                <option key={o.value} value={o.value}>{o.title}</option>
              ))}
            </select>
            <button
              type="submit"
              className="btn-primary"
              disabled={submitting}
              style={{ width: "100%", padding: "11px", fontSize: "14px" }}
            >
              {submitting ? "Signing in..." : `Login as ${activeRole?.title.replace(" Login", "")}`}
            </button>
          </form>

          <p className="text-muted text-center" style={{ fontSize: "13px", marginTop: "16px" }}>
            Need an account?{" "}
            <Link to="/signup" style={{ color: "var(--blue-600)", fontWeight: 500 }}>
              Create one
            </Link>
          </p>
        </div>

      </div>
    </section>
  );
}

export default Login;