import { useEffect, useMemo, useState } from "react";
import api from "../utils/api";

const initialForm = {
  studentIdNo: "",
  name: "",
  rollNo: "",
  className: "",
  division: "",
  branch: "",
  yearOfStudy: 1,
};

const getApiErrorMessage = (err, fallback) => {
  return err.response?.data?.error || err.response?.data?.message || fallback;
};

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

function StudentModal({ open, onClose, editingId, form, onChange, onSubmit, error }) {
  if (!open) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <p className="eyebrow">{editingId ? "Edit record" : "New student"}</p>
            <h3>{editingId ? "Update student details" : "Add a student"}</h3>
          </div>
          <button className="modal-close" type="button" onClick={onClose} aria-label="Close">✕</button>
        </div>

        {error && <div className="alert error" style={{ margin: "0 24px 16px" }}>{error}</div>}

        <form className="modal-body" onSubmit={onSubmit}>
          <div className="modal-form-grid">
            <div className="form-field">
              <label>Student ID No</label>
              <input name="studentIdNo" value={form.studentIdNo} onChange={onChange} placeholder="e.g. STU001" required />
            </div>
            <div className="form-field">
              <label>Full Name</label>
              <input name="name" value={form.name} onChange={onChange} placeholder="e.g. Priya Sharma" required />
            </div>
            <div className="form-field">
              <label>Roll No</label>
              <input name="rollNo" value={form.rollNo} onChange={onChange} placeholder="e.g. R1001" required />
            </div>
            <div className="form-field">
              <label>Class</label>
              <input name="className" value={form.className} onChange={onChange} placeholder="e.g. BE Year 2" required />
            </div>
            <div className="form-field">
              <label>Division</label>
              <input name="division" value={form.division} onChange={onChange} placeholder="e.g. A" required />
            </div>
            <div className="form-field">
              <label>Branch</label>
              <input name="branch" value={form.branch} onChange={onChange} placeholder="e.g. Computer Engineering" required />
            </div>
            <div className="form-field full-width">
              <label>Year of Study</label>
              <input name="yearOfStudy" type="number" min="1" max="6" value={form.yearOfStudy} onChange={onChange} required />
            </div>
          </div>

          <div className="modal-footer">
            <button className="secondary-button" type="button" onClick={onClose}>Cancel</button>
            <button type="submit">{editingId ? "Save changes" : "Create student"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Pagination({ page, total, pageSize, onPage, onPageSize }) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  const getPages = () => {
    const delta = 2;
    const pages = [];
    for (let i = Math.max(1, page - delta); i <= Math.min(totalPages, page + delta); i++) {
      pages.push(i);
    }
    return pages;
  };

  const pages = getPages();

  return (
    <div className="pagination-bar">
      <div className="pagination-info">
        Showing <strong>{total ? start : 0}–{end}</strong> of <strong>{total}</strong> students
      </div>
      <div className="pagination-controls">
        <div className="page-size-selector">
          <span>Rows per page</span>
          <select value={pageSize} onChange={(e) => { onPageSize(Number(e.target.value)); onPage(1); }}>
            {PAGE_SIZE_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="page-buttons">
          <button className="page-btn" onClick={() => onPage(1)} disabled={page === 1}>«</button>
          <button className="page-btn" onClick={() => onPage(page - 1)} disabled={page === 1}>‹</button>
          {pages[0] > 1 && <span className="page-ellipsis">…</span>}
          {pages.map((p) => (
            <button key={p} className={`page-btn${p === page ? " active" : ""}`} onClick={() => onPage(p)}>{p}</button>
          ))}
          {pages[pages.length - 1] < totalPages && <span className="page-ellipsis">…</span>}
          <button className="page-btn" onClick={() => onPage(page + 1)} disabled={page === totalPages}>›</button>
          <button className="page-btn" onClick={() => onPage(totalPages)} disabled={page === totalPages}>»</button>
        </div>
      </div>
    </div>
  );
}

function Students() {
  const [students, setStudents] = useState([]);
  const [summary, setSummary] = useState({ highRiskCount: 0 });
  const [form, setForm] = useState(initialForm);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const loadStudents = async () => {
    try {
      const { data } = await api.get("/students");
      setStudents(data.students || []);
      setSummary(data.summary || {});
      setError("");
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load students"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadStudents(); }, []);

  const filteredStudents = useMemo(() => {
    return students.filter((s) =>
      [s.studentIdNo, s.name, s.rollNo, s.className, s.division, s.branch, s.yearOfStudy ?? ""]
        .join(" ").toLowerCase().includes(search.toLowerCase())
    );
  }, [students, search]);

  const paginatedStudents = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredStudents.slice(start, start + pageSize);
  }, [filteredStudents, page, pageSize]);

  const handleChange = ({ target }) => {
    setForm((c) => ({ ...c, [target.name]: target.value }));
  };

  const resetForm = () => { setForm(initialForm); setEditingId(""); setError(""); };

  const openAdd = () => { resetForm(); setModalOpen(true); };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    const payload = Object.fromEntries(
      Object.entries(form).map(([k, v]) => [k, k === "yearOfStudy" ? Number(v) : String(v).trim()])
    );
    try {
      if (editingId) {
        await api.put(`/students/${editingId}`, payload);
      } else {
        await api.post("/students", payload);
      }
      setModalOpen(false);
      resetForm();
      loadStudents();
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to save student"));
    }
  };

  const handleEdit = (student) => {
    setEditingId(student._id);
    setError("");
    setForm({
      studentIdNo: student.studentIdNo,
      name: student.name,
      rollNo: student.rollNo,
      className: student.className,
      division: student.division,
      branch: student.branch,
      yearOfStudy: student.yearOfStudy || 1,
    });
    setModalOpen(true);
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/students/${id}`);
      if (editingId === id) resetForm();
      loadStudents();
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to delete student"));
    }
  };

  const handleSearch = (e) => { setSearch(e.target.value); setPage(1); };

  return (
    <section className="page-section">
      <StudentModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); resetForm(); }}
        editingId={editingId}
        form={form}
        onChange={handleChange}
        onSubmit={handleSubmit}
        error={error}
      />

      <div className="page-header">
        <div>
          <p className="eyebrow">Students</p>
          <h2>Manage student master records</h2>
        </div>
        <div className="header-summary">
          <span>{students.length} enrolled</span>
          <span>{summary.highRiskCount || 0} high risk</span>
          <button type="button" onClick={openAdd}>+ Add student</button>
        </div>
      </div>

      {error && !modalOpen ? <div className="alert error">{error}</div> : null}

      <div className="mini-grid" style={{ marginBottom: "20px" }}>
        <article className="stat-card"><span>Total students</span><strong>{students.length}</strong></article>
        <article className="stat-card"><span>Branches</span><strong>{new Set(students.map((s) => s.branch)).size}</strong></article>
        <article className="stat-card"><span>Classes</span><strong>{new Set(students.map((s) => s.className)).size}</strong></article>
        <article className="stat-card"><span>High risk</span><strong>{summary.highRiskCount || 0}</strong></article>
      </div>

      <article className="panel">
        <div className="toolbar">
          <input
            value={search}
            onChange={handleSearch}
            placeholder="Search by ID, name, roll no, class, year, div, or branch"
          />
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID No</th>
                <th>Name</th>
                <th>Roll No</th>
                <th>Class</th>
                <th>Year</th>
                <th>Div</th>
                <th>Branch</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {!loading && paginatedStudents.length ? (
                paginatedStudents.map((student) => (
                  <tr key={student._id}>
                    <td>{student.studentIdNo}</td>
                    <td>{student.name}</td>
                    <td>{student.rollNo}</td>
                    <td>{student.className}</td>
                    <td>{student.yearOfStudy || 1}</td>
                    <td>{student.division}</td>
                    <td>{student.branch}</td>
                    <td className="action-row compact">
                      <button className="secondary-button" type="button" onClick={() => handleEdit(student)}>Edit</button>
                      <button className="danger-button" type="button" onClick={() => handleDelete(student._id)}>Delete</button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="empty-state-cell">
                    {loading ? "Loading students..." : "No students match this view yet."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={page}
          total={filteredStudents.length}
          pageSize={pageSize}
          onPage={setPage}
          onPageSize={(s) => { setPageSize(s); setPage(1); }}
        />
      </article>
    </section>
  );
}

export default Students;