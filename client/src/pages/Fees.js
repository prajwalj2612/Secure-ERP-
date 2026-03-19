import { useEffect, useMemo, useState, useCallback } from "react";
import api from "../utils/api";

// ─── Razorpay loader (Admin only) ─────────────────────────────────────────────
function loadRazorpay() {
  return new Promise((resolve) => {
    if (window.Razorpay) { resolve(true); return; }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

// ─── Status badge ─────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const map = {
    pending:   { label: "Pending",   cls: "badge-warning" },
    cleared:   { label: "Cleared",   cls: "badge-success" },
    remaining: { label: "Remaining", cls: "badge-danger"  },
    accepted:  { label: "Accepted",  cls: "badge-info"    },
    rejected:  { label: "Rejected",  cls: "badge-danger"  },
  };
  const { label, cls } = map[status] || { label: status, cls: "badge-default" };
  return <span className={`fee-badge ${cls}`}>{label}</span>;
}

// ─── Admin: assign / create fee record ────────────────────────────────────────
function AdminFeeForm({ students, onCreated }) {
  const [form, setForm] = useState({
    studentId: "", studentName: "", className: "",
    branch: "", yearOfStudy: "", amount: "",
    description: "", dueDate: "",
  });
  const [saving, setSaving]   = useState(false);
  const [error, setError]     = useState("");
  const [success, setSuccess] = useState("");

  const handleStudentChange = (studentIdNo) => {
    const s = students.find((x) => x.studentIdNo === studentIdNo);
    if (s) {
      setForm((f) => ({
        ...f,
        studentId: s.studentIdNo,
        studentName: s.name,
        className: s.className,
        branch: s.branch,
        yearOfStudy: s.yearOfStudy,
      }));
    } else {
      setForm((f) => ({
        ...f, studentId: studentIdNo,
        studentName: "", className: "", branch: "", yearOfStudy: "",
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.studentId || !form.amount) {
      setError("Student and amount are required.");
      return;
    }
    setSaving(true); setError(""); setSuccess("");
    try {
      await api.post("/fees", {
        ...form,
        amount: Number(form.amount),
        status: "pending",
      });
      setSuccess(`Fee of ₹${Number(form.amount).toLocaleString("en-IN")} assigned to ${form.studentName}.`);
      setForm({
        studentId: "", studentName: "", className: "",
        branch: "", yearOfStudy: "", amount: "",
        description: "", dueDate: "",
      });
      onCreated();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create fee record");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="panel form-panel" onSubmit={handleSubmit}>
      <div className="panel-heading">
        <h3>Assign fee to student</h3>
        <span className="pill">Admin only</span>
      </div>

      {error   ? <div className="alert error">{error}</div>     : null}
      {success ? <div className="alert success">{success}</div> : null}

      <div className="form-grid">
        <select
          value={form.studentId}
          onChange={(e) => handleStudentChange(e.target.value)}
          required
        >
          <option value="">Select student</option>
          {students.map((s) => (
            <option key={s._id} value={s.studentIdNo}>
              {s.name} ({s.studentIdNo})
            </option>
          ))}
        </select>

        <input value={form.studentName} readOnly placeholder="Student name (auto-filled)" />
        <input value={form.className}   readOnly placeholder="Class (auto-filled)" />
        <input value={form.branch}      readOnly placeholder="Branch (auto-filled)" />

        <input
          type="number" min="1"
          value={form.amount}
          onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
          placeholder="Amount (₹)"
          required
        />
        <input
          type="date"
          value={form.dueDate}
          onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
        />
        <input
          value={form.description}
          onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          placeholder="Description (e.g. Semester 1 tuition)"
          style={{ gridColumn: "1 / -1" }}
        />
      </div>

      <div className="action-row">
        <button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Assign fee"}
        </button>
      </div>
    </form>
  );
}

// ─── Admin: approve / reject row actions ──────────────────────────────────────
function AdminActions({ fee, onRefresh }) {
  const [loading, setLoading] = useState(false);

  const act = async (status) => {
    setLoading(true);
    try {
      await api.patch(`/fees/${fee._id}/status`, { status });
      onRefresh();
    } catch { /* silent */ }
    finally { setLoading(false); }
  };

  if (fee.status === "cleared") {
    return <span className="muted-text tiny-label">Cleared</span>;
  }

  return (
    <span className="action-row compact">
      {(fee.status === "pending" || fee.status === "accepted" || fee.status === "remaining") && (
        <button className="secondary-button" disabled={loading} onClick={() => act("cleared")}>
          Approve
        </button>
      )}
      {fee.status !== "rejected" && (
        <button className="danger-button" disabled={loading} onClick={() => act("rejected")}>
          Reject
        </button>
      )}
      {fee.status === "rejected" && (
        <button className="secondary-button" disabled={loading} onClick={() => act("pending")}>
          Re-open
        </button>
      )}
    </span>
  );
}

// ─── Admin: Razorpay gateway trigger ──────────────────────────────────────────
function AdminPayButton({ fee, onRefresh }) {
  const [loading, setLoading] = useState(false);

  const handleMockPay = async () => {
    setLoading(true);
    try {
      await api.patch(`/fees/${fee._id}/status`, { status: "cleared" });
      onRefresh();
    } catch { /* silent */ }
    finally { setLoading(false); }
  };

  if (fee.status === "cleared") return null;

  return (
    <button
      className="secondary-button"
      disabled={loading}
      onClick={handleMockPay}
      style={{ fontSize: "12px" }}
    >
      {loading ? "Processing..." : "Mark as Paid"}
    </button>
  );
}

// ─── Faculty: accept only (no reject) ────────────────────────────────────────
function FacultyAcceptButton({ fee, onRefresh }) {
  const [loading, setLoading] = useState(false);

  const accept = async () => {
    setLoading(true);
    try {
      await api.patch(`/fees/${fee._id}/status`, { status: "accepted" });
      onRefresh();
    } catch { /* silent */ }
    finally { setLoading(false); }
  };

  if (fee.status === "cleared") {
    return <span className="muted-text tiny-label">Cleared</span>;
  }
  if (fee.status === "accepted") {
    return <span className="muted-text tiny-label">Accepted</span>;
  }
  if (!fee.receiptUrl) {
    return <span className="muted-text tiny-label">Awaiting receipt</span>;
  }

  return (
    <button className="secondary-button" disabled={loading} onClick={accept}>
      {loading ? "..." : "Accept"}
    </button>
  );
}

// ─── Student: receipt upload only (no payment gateway) ───────────────────────
function StudentReceiptUpload({ fee, onRefresh }) {
  const [file, setFile]               = useState(null);
  const [uploading, setUploading]     = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadDone, setUploadDone]   = useState("");

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true); setUploadError(""); setUploadDone("");
    const formData = new FormData();
    formData.append("receipt", file);
    formData.append("feeId", fee._id);
    try {
      await api.post("/fees/upload-receipt", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setFile(null);
      setUploadDone("Receipt submitted. Awaiting faculty review.");
      onRefresh();
    } catch (err) {
      setUploadError(err.response?.data?.message || "Upload failed. Try again.");
    } finally {
      setUploading(false);
    }
  };

  // Nothing to do once cleared or accepted
  if (fee.status === "cleared" || fee.status === "accepted") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
        <StatusBadge status={fee.status} />
        {fee.receiptUrl && (
          <a href={fee.receiptUrl} target="_blank" rel="noopener noreferrer"
            style={{ fontSize: "12px", color: "var(--color-info)" }}>
            View receipt ↗
          </a>
        )}
      </div>
    );
  }

  // Receipt already uploaded, waiting for faculty
  if (fee.receiptUrl) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
        <span className="tiny-label" style={{ color: "var(--color-success)" }}>
          Receipt uploaded — awaiting faculty review
        </span>
        <a href={fee.receiptUrl} target="_blank" rel="noopener noreferrer"
          style={{ fontSize: "12px", color: "var(--color-info)" }}>
          View receipt ↗
        </a>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
      <label className="tiny-label">Upload payment proof</label>
      <input
        type="file"
        accept="image/*,application/pdf"
        style={{ fontSize: "12px" }}
        onChange={(e) => {
          setFile(e.target.files[0]);
          setUploadError(""); setUploadDone("");
        }}
      />
      {file && (
        <button
          className="secondary-button"
          onClick={handleUpload}
          disabled={uploading}
          style={{ fontSize: "12px", alignSelf: "flex-start" }}
        >
          {uploading ? "Uploading..." : "Submit receipt"}
        </button>
      )}
      {uploadError ? (
        <p style={{ fontSize: "12px", color: "var(--color-danger)", margin: 0 }}>{uploadError}</p>
      ) : null}
      {uploadDone ? (
        <p style={{ fontSize: "12px", color: "var(--color-success)", margin: 0 }}>{uploadDone}</p>
      ) : null}
    </div>
  );
}

// ─── Main Fees component ───────────────────────────────────────────────────────
function Fees() {
  const user = JSON.parse(localStorage.getItem("user") || "null");
  const role = user?.role;

  const [fees, setFees]         = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState("");

  // Shared filters
  const [statusFilter, setStatusFilter] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [search, setSearch]             = useState("");

  // ── Data loading, scoped by role ──────────────────────────────────────────
  const loadFees = useCallback(async () => {
    setLoading(true);
    try {
      if (role === "student") {
        // Student: own fees only, matched by name
        const { data } = await api.get(
          `/fees/student/${encodeURIComponent(user.name)}`
        );
        setFees(data || []);

      } else if (role === "faculty") {
        // Faculty: only students in their department
        const { data } = await api.get(
          `/fees/department/${encodeURIComponent(user.department)}`
        );
        setFees(data || []);

      } else {
        // Admin: everything
        const [feesRes, studentsRes] = await Promise.all([
          api.get("/fees"),
          api.get("/students"),
        ]);
        setFees(feesRes.data || []);
        setStudents(studentsRes.data.students || []);
      }
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load fees");
    } finally {
      setLoading(false);
    }
  }, [role, user?.name, user?.department]);

  useEffect(() => { loadFees(); }, [loadFees]);

  // ── Computed summary ──────────────────────────────────────────────────────
  const summary = useMemo(() => {
    const pending    = fees.filter((f) => f.status === "pending").length;
    const cleared    = fees.filter((f) => f.status === "cleared").length;
    const accepted   = fees.filter((f) => f.status === "accepted").length;
    const rejected   = fees.filter((f) => f.status === "rejected").length;
    const totalAmt   = fees.reduce((s, f) => s + Number(f.amount || 0), 0);
    const pendingAmt = fees
      .filter((f) => f.status === "pending" || f.status === "remaining")
      .reduce((s, f) => s + Number(f.amount || 0), 0);
    return { pending, cleared, accepted, rejected, totalAmt, pendingAmt };
  }, [fees]);

  const branchOptions = useMemo(
    () => [...new Set(fees.map((f) => f.branch).filter(Boolean))],
    [fees]
  );

  const visibleFees = useMemo(() => {
    return fees.filter((f) => {
      const matchStatus = statusFilter ? f.status === statusFilter : true;
      const matchBranch = branchFilter ? f.branch === branchFilter : true;
      const q = search.toLowerCase();
      const matchSearch = q
        ? [f.studentName, f.studentId, f.className, f.branch, f.description]
            .join(" ").toLowerCase().includes(q)
        : true;
      return matchStatus && matchBranch && matchSearch;
    });
  }, [fees, statusFilter, branchFilter, search]);

  // ══════════════════════════════════════════════════════════════════════════
  // STUDENT VIEW
  // ══════════════════════════════════════════════════════════════════════════
  if (role === "student") {
    const amountDue = fees
      .filter((f) => f.status === "pending" || f.status === "remaining")
      .reduce((s, f) => s + Number(f.amount || 0), 0);

    return (
      <section className="page-section">
        <div className="page-header">
          <div>
            <p className="eyebrow">Fees</p>
            <h2>My fee details</h2>
            <p className="muted-text">
              Check your fee status. Upload a payment receipt so your faculty can mark it as accepted.
            </p>
          </div>
          <div className="header-summary">
            <span>{summary.pending} pending</span>
            <span>₹{amountDue.toLocaleString("en-IN")} due</span>
          </div>
        </div>

        {error ? <div className="alert error">{error}</div> : null}

        <div className="mini-grid">
          <article className="stat-card"><span>Total fees</span><strong>{fees.length}</strong></article>
          <article className="stat-card"><span>Pending</span><strong>{summary.pending}</strong></article>
          <article className="stat-card"><span>Accepted by faculty</span><strong>{summary.accepted}</strong></article>
          <article className="stat-card"><span>Amount due</span><strong>₹{amountDue.toLocaleString("en-IN")}</strong></article>
        </div>

        <article className="panel">
          <div className="panel-heading">
            <h3>My fee records</h3>
            <span className="pill">Upload receipt to clear dues</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Description</th>
                  <th>Class</th>
                  <th>Branch</th>
                  <th>Amount</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th>Receipt / Action</th>
                </tr>
              </thead>
              <tbody>
                {!loading && visibleFees.length ? (
                  visibleFees.map((fee) => (
                    <tr key={fee._id}>
                      <td>{fee.description || "—"}</td>
                      <td>{fee.className   || "—"}</td>
                      <td>{fee.branch      || "—"}</td>
                      <td>₹{Number(fee.amount || 0).toLocaleString("en-IN")}</td>
                      <td>{fee.dueDate     || "—"}</td>
                      <td><StatusBadge status={fee.status} /></td>
                      <td><StudentReceiptUpload fee={fee} onRefresh={loadFees} /></td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" className="empty-state-cell">
                      {loading ? "Loading your fees..." : "No fee records found."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>
      </section>
    );
  }

  // ══════════════════════════════════════════════════════════════════════════
  // FACULTY VIEW — department-scoped, accept only
  // ══════════════════════════════════════════════════════════════════════════
  if (role === "faculty") {
    const receiptPending = fees.filter(
      (f) => f.receiptUrl && f.status === "pending"
    ).length;

    return (
      <section className="page-section">
        <div className="page-header">
          <div>
            <p className="eyebrow">Fees</p>
            <h2>Fee acceptance — {user?.department || "your department"}</h2>
            <p className="muted-text">
              Review receipt uploads from students in your department and accept valid payments.
              Final approval is done by admin.
            </p>
          </div>
          <div className="header-summary">
            <span>{receiptPending} receipts to review</span>
            <span>{fees.length} total records</span>
          </div>
        </div>

        {error ? <div className="alert error">{error}</div> : null}

        <div className="mini-grid">
          <article className="stat-card"><span>Awaiting review</span><strong>{receiptPending}</strong></article>
          <article className="stat-card"><span>Accepted by you</span><strong>{summary.accepted}</strong></article>
          <article className="stat-card"><span>Still pending</span><strong>{summary.pending}</strong></article>
          <article className="stat-card"><span>Cleared by admin</span><strong>{summary.cleared}</strong></article>
        </div>

        <article className="panel">
          <div className="toolbar">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by student name, ID, class..."
            />
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="accepted">Accepted</option>
              <option value="cleared">Cleared (by admin)</option>
            </select>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>ID</th>
                  <th>Class</th>
                  <th>Amount</th>
                  <th>Due Date</th>
                  <th>Receipt</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {!loading && visibleFees.length ? (
                  visibleFees.map((fee) => (
                    <tr key={fee._id}>
                      <td>{fee.studentName}</td>
                      <td>{fee.studentId}</td>
                      <td>{fee.className || "—"}</td>
                      <td>₹{Number(fee.amount || 0).toLocaleString("en-IN")}</td>
                      <td>{fee.dueDate || "—"}</td>
                      <td>
                        {fee.receiptUrl ? (
                          <a
                            href={fee.receiptUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: "var(--color-info)", fontSize: "13px" }}
                          >
                            View receipt ↗
                          </a>
                        ) : (
                          <span className="muted-text tiny-label">None uploaded</span>
                        )}
                      </td>
                      <td><StatusBadge status={fee.status} /></td>
                      <td><FacultyAcceptButton fee={fee} onRefresh={loadFees} /></td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="8" className="empty-state-cell">
                      {loading ? "Loading..." : "No fee records in your department."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>
      </section>
    );
  }

  // ══════════════════════════════════════════════════════════════════════════
  // ADMIN VIEW — full control + Razorpay gateway
  // ══════════════════════════════════════════════════════════════════════════
  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">Fees</p>
          <h2>Fees management</h2>
          <p className="muted-text">
            Assign fees, approve or reject payments, collect directly via gateway, and monitor the full financial picture.
          </p>
        </div>
        <div className="header-summary">
          <span>{summary.pending} pending</span>
          <span>₹{summary.pendingAmt.toLocaleString("en-IN")} outstanding</span>
        </div>
      </div>

      {error ? <div className="alert error">{error}</div> : null}

      <div className="mini-grid">
        <article className="stat-card"><span>Total fees</span><strong>{fees.length}</strong></article>
        <article className="stat-card"><span>Pending</span><strong>{summary.pending}</strong></article>
        <article className="stat-card"><span>Faculty accepted</span><strong>{summary.accepted}</strong></article>
        <article className="stat-card"><span>Fully cleared</span><strong>{summary.cleared}</strong></article>
      </div>

      <div className="panel-grid two-column">
        <AdminFeeForm students={students} onCreated={loadFees} />

        <article className="panel accent-panel">
          <div className="panel-heading">
            <h3>Financial overview</h3>
            <span className="pill warning">Admin summary</span>
          </div>
          <div className="metric-list">
            <div className="metric-row"><span>Pending payments</span><strong>{summary.pending}</strong></div>
            <div className="metric-row"><span>Faculty-accepted</span><strong>{summary.accepted}</strong></div>
            <div className="metric-row"><span>Fully cleared</span><strong>{summary.cleared}</strong></div>
            <div className="metric-row"><span>Rejected</span><strong>{summary.rejected}</strong></div>
            <div className="metric-row">
              <span>Outstanding amount</span>
              <strong>₹{summary.pendingAmt.toLocaleString("en-IN")}</strong>
            </div>
            <div className="metric-row">
              <span>Total fee value</span>
              <strong>₹{summary.totalAmt.toLocaleString("en-IN")}</strong>
            </div>
          </div>
        </article>
      </div>

      <article className="panel">
        <div className="toolbar">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, ID, class, branch..."
          />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="accepted">Accepted</option>
            <option value="cleared">Cleared</option>
            <option value="remaining">Remaining</option>
            <option value="rejected">Rejected</option>
          </select>
          <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)}>
            <option value="">All branches</option>
            {branchOptions.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>ID</th>
                <th>Class</th>
                <th>Branch</th>
                <th>Year</th>
                <th>Amount</th>
                <th>Due Date</th>
                <th>Receipt</th>
                <th>Status</th>
                <th>Approve / Reject</th>
                <th>Gateway</th>
              </tr>
            </thead>
            <tbody>
              {!loading && visibleFees.length ? (
                visibleFees.map((fee) => (
                  <tr key={fee._id}>
                    <td>{fee.studentName}</td>
                    <td>{fee.studentId}</td>
                    <td>{fee.className   || "—"}</td>
                    <td>{fee.branch      || "—"}</td>
                    <td>{fee.yearOfStudy || "—"}</td>
                    <td>₹{Number(fee.amount || 0).toLocaleString("en-IN")}</td>
                    <td>{fee.dueDate     || "—"}</td>
                    <td>
                      {fee.receiptUrl ? (
                        <a
                          href={fee.receiptUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: "var(--color-info)", fontSize: "13px" }}
                        >
                          View ↗
                        </a>
                      ) : (
                        <span className="muted-text">None</span>
                      )}
                    </td>
                    <td><StatusBadge status={fee.status} /></td>
                    <td><AdminActions fee={fee} onRefresh={loadFees} /></td>
                    <td><AdminPayButton fee={fee} onRefresh={loadFees} /></td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="11" className="empty-state-cell">
                    {loading ? "Loading fees..." : "No records match this view."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </article>
    </section>
  );
}

export default Fees;