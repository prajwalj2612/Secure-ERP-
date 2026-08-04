import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../utils/api";

const passwordRule = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;

const roleOptions = [
  { value: "student", label: "Student" },
  { value: "faculty", label: "Faculty" },
  { value: "admin",   label: "Admin" },
];

const perks = [
  {
    icon: "◉",
    color: "blue",
    title: "Role-Based Access",
    desc: "Admin, Faculty, and Student portals with tailored dashboards.",
  },
  {
    icon: "✦",
    color: "purple",
    title: "AI Analytics",
    desc: "Risk detection, performance insights, and smart recommendations.",
  },
  {
    icon: "◆",
    color: "green",
    title: "Secure & Audited",
    desc: "JWT auth, bcrypt passwords, and full audit logging.",
  },
];

function PasswordStrength({ password }) {
  if (!password) return null;
  const checks = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[a-z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z\d]/.test(password),
  ];
  const score = checks.filter(Boolean).length;
  const label = score <= 2 ? "Weak" : score <= 3 ? "Fair" : score === 4 ? "Good" : "Strong";
  const colors = ["", "#ef4444", "#ef4444", "#f59e0b", "#22c55e", "#16a34a"];
  return (
    <div style={{ marginTop: "6px" }}>
      <div style={{ display: "flex", gap: "4px", marginBottom: "4px" }}>
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            style={{
              flex: 1, height: "3px", borderRadius: "2px",
              background: i <= score ? colors[score] : "var(--gray-150)",
              transition: "background 0.2s",
            }}
          />
        ))}
      </div>
      <span style={{ fontFamily: "var(--font-mono)", fontSize: "10.5px", color: colors[score] || "var(--gray-400)" }}>
        {label}
      </span>
    </div>
  );
}

function Signup() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "", 
    email: "", 
    password: "", 
    confirmPassword: "",
    role: "student", 
    department: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleChange = ({ target }) =>
    setForm((c) => ({ ...c, [target.name]: target.value }));

  const validateForm = () => {
    if (!form.name.trim()) {
      setError("Name is required");
      return false;
    }
    if (!form.email.trim()) {
      setError("Email is required");
      return false;
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email)) {
      setError("Please enter a valid email address");
      return false;
    }
    if (!passwordRule.test(form.password)) {
      setError("Password must be 8+ chars with uppercase, lowercase, number and special character.");
      return false;
    }
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match");
      return false;
    }
    if (!form.role) {
      setError("Role is required");
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess(false);

    if (!validateForm()) {
      setSubmitting(false);
      return;
    }

    try {
      const { confirmPassword, ...submitData } = form;
      await api.post("/auth/signup", submitData);
      
      setSuccess(true);
      setError("");
      
      // Redirect to login after 2 seconds
      setTimeout(() => {
        navigate("/login");
      }, 2000);
      
    } catch (err) {
      console.error("Signup error:", err);
      const errorMessage = err.response?.data?.message || "Signup failed. Please try again.";
      setError(errorMessage);
      setSuccess(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="signup-shell">
      <div className="signup-box">

        {/* ── Left panel ── */}
        <div className="signup-left">
          <div>
            <div className="signup-brand">
              <div className="signup-brandmark">S</div>
              <div>
                <div className="signup-brandname">SecureERP</div>
                <div className="signup-brandtag">Campus Intelligence</div>
              </div>
            </div>
            <h2 className="signup-headline">Everything your campus needs, in one place.</h2>
            <p className="signup-sub">
              A production-grade ERP built for engineering colleges — secure, AI-enhanced, and role-aware from day one.
            </p>
          </div>

          <div className="signup-perks">
            {perks.map((perk) => (
              <div className="signup-perk" key={perk.title}>
                <div className={`perk-icon ${perk.color}`}>{perk.icon}</div>
                <div className="perk-text">
                  <strong>{perk.title}</strong>
                  <span>{perk.desc}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Right panel ── */}
        <div className="signup-right">
          <p className="eyebrow">Get started</p>
          <h2>Create your account</h2>
          <p className="muted-text">Fill in the details below to set up your secure campus portal.</p>

          {error && <div className="alert error">{error}</div>}
          {success && <div className="alert success">Account created successfully! Redirecting to login...</div>}

          <form onSubmit={handleSubmit}>
            <div className="signup-fields">

              <div className="signup-field">
                <label className="field-label">Full name</label>
                <input
                  name="name" type="text"
                  placeholder="e.g. Priya Sharma"
                  value={form.name} onChange={handleChange} required
                />
              </div>

              <div className="signup-field">
                <label className="field-label">Email address</label>
                <input
                  name="email" type="email"
                  placeholder="you@college.edu"
                  value={form.email} onChange={handleChange} required
                />
              </div>

              <div className="signup-field">
                <label className="field-label">Password</label>
                <input
                  name="password" type="password"
                  placeholder="Min 8 characters"
                  value={form.password} onChange={handleChange} required
                />
                <PasswordStrength password={form.password} />
              </div>

              <div className="signup-field">
                <label className="field-label">Confirm Password</label>
                <input
                  name="confirmPassword" type="password"
                  placeholder="Re-enter your password"
                  value={form.confirmPassword} onChange={handleChange} required
                />
              </div>

              <div className="signup-field">
                <label className="field-label">Department</label>
                <input
                  name="department" type="text"
                  placeholder="e.g. Computer Science"
                  value={form.department} onChange={handleChange}
                />
              </div>

              <div className="signup-field full">
                <label className="field-label">Role</label>
                <select name="role" value={form.role} onChange={handleChange}>
                  {roleOptions.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>

            </div>

            <div className="password-hint">
              <span className="password-hint-icon">◈</span>
              <p>Must contain uppercase, lowercase, a number, and a special character — minimum 8 characters.</p>
            </div>

            <button
              type="submit"
              className="signup-submit"
              disabled={submitting}
            >
              {submitting ? "Creating account..." : "Create Account →"}
            </button>
          </form>

          <p className="signup-login-link">
            Already have an account?{" "}
            <Link to="/login">Sign in instead</Link>
          </p>
        </div>

      </div>
    </section>
  );
}

export default Signup;