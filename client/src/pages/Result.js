import { useCallback, useEffect, useMemo, useState } from "react";

import api from "../utils/api";

const initialForm = {
  studentId: "",
  studentName: "",
  rollNo: "",
  className: "",
  branch: "",
  subjectName: "",
  examName: "",
  marksObtained: "",
  totalMarks: "",
  grade: "",
  resultDate: new Date().toISOString().split("T")[0],
};

function Result() {
  const user = JSON.parse(localStorage.getItem("user") || "null");
  const [students, setStudents] = useState([]);
  const [results, setResults] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState("");
  const [error, setError] = useState("");

  const loadResults = useCallback(async () => {
    try {
      if (user?.role === "student") {
        const { data } = await api.get(`/results/student-name/${encodeURIComponent(user.name)}`);
        setResults(data || []);
      } else {
        const [studentResponse, resultResponse] = await Promise.all([api.get("/students"), api.get("/results")]);
        setStudents(studentResponse.data.students || []);
        setResults(resultResponse.data || []);
      }
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load results");
    }
  }, [user?.name, user?.role]);

  useEffect(() => {
    loadResults();
  }, [loadResults]);

  const handleStudentSelect = (studentId) => {
    const student = students.find((item) => item.studentIdNo === studentId);
    if (!student) {
      setForm((current) => ({ ...current, studentId }));
      return;
    }

    setForm((current) => ({
      ...current,
      studentId: student.studentIdNo,
      studentName: student.name,
      rollNo: student.rollNo,
      className: student.className,
      branch: student.branch,
    }));
  };

  const handleChange = ({ target }) => {
    const { name, value } = target;
    if (name === "studentId") {
      handleStudentSelect(value);
      return;
    }
    setForm((current) => ({ ...current, [name]: value }));
  };

  const resetForm = () => {
    setForm(initialForm);
    setEditingId("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const payload = {
      ...form,
      marksObtained: Number(form.marksObtained),
      totalMarks: Number(form.totalMarks),
    };

    try {
      if (editingId) {
        await api.put(`/results/${editingId}`, payload);
      } else {
        await api.post("/results", payload);
      }
      resetForm();
      loadResults();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save result");
    }
  };

  const handleEdit = (result) => {
    setEditingId(result._id);
    setForm({
      studentId: result.studentId,
      studentName: result.studentName,
      rollNo: result.rollNo,
      className: result.className,
      branch: result.branch,
      subjectName: result.subjectName,
      examName: result.examName,
      marksObtained: result.marksObtained,
      totalMarks: result.totalMarks,
      grade: result.grade,
      resultDate: result.resultDate,
    });
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/results/${id}`);
      if (editingId === id) {
        resetForm();
      }
      loadResults();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete result");
    }
  };

  const studentAverage = useMemo(() => {
    if (!results.length) {
      return 0;
    }
    return Math.round(results.reduce((sum, result) => sum + (result.marksObtained / result.totalMarks) * 100, 0) / results.length);
  }, [results]);

  if (user?.role === "student") {
    return (
      <section className="page-section">
        <div className="page-header">
          <div>
            <p className="eyebrow">Results</p>
            <h2>My academic results</h2>
          </div>
          <div className="header-summary">
            <span>{results.length} published results</span>
            <span>{studentAverage}% average</span>
          </div>
        </div>

        {error ? <div className="alert error">{error}</div> : null}

        <article className="panel">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Exam</th>
                  <th>Marks</th>
                  <th>Grade</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {results.length ? (
                  results.map((result) => (
                    <tr key={result._id}>
                      <td>{result.subjectName}</td>
                      <td>{result.examName}</td>
                      <td>{result.marksObtained}/{result.totalMarks}</td>
                      <td>{result.grade}</td>
                      <td>{result.resultDate}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="empty-state-cell">No results published yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>
      </section>
    );
  }

  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">Results</p>
          <h2>Enter student result details</h2>
        </div>
        <div className="header-summary">
          <span>{results.length} records</span>
        </div>
      </div>

      {error ? <div className="alert error">{error}</div> : null}

      <div className="panel-grid two-column">
        <form className="panel form-panel" onSubmit={handleSubmit}>
          <div className="panel-heading">
            <h3>{editingId ? "Update result" : "Fill result details"}</h3>
            <span className="pill">Publish result</span>
          </div>
          <div className="form-grid">
            <select name="studentId" value={form.studentId} onChange={handleChange} required>
              <option value="">Select student</option>
              {students.map((student) => (
                <option key={student._id} value={student.studentIdNo}>{student.name} ({student.rollNo})</option>
              ))}
            </select>
            <input name="studentName" value={form.studentName} onChange={handleChange} placeholder="Student name" required />
            <input name="rollNo" value={form.rollNo} onChange={handleChange} placeholder="Roll no" required />
            <input name="className" value={form.className} onChange={handleChange} placeholder="Class" required />
            <input name="branch" value={form.branch} onChange={handleChange} placeholder="Branch" required />
            <input name="subjectName" value={form.subjectName} onChange={handleChange} placeholder="Subject name" required />
            <input name="examName" value={form.examName} onChange={handleChange} placeholder="Exam name" required />
            <input name="marksObtained" type="number" min="0" value={form.marksObtained} onChange={handleChange} placeholder="Marks obtained" required />
            <input name="totalMarks" type="number" min="1" value={form.totalMarks} onChange={handleChange} placeholder="Total marks" required />
            <input name="grade" value={form.grade} onChange={handleChange} placeholder="Grade" required />
            <input name="resultDate" type="date" value={form.resultDate} onChange={handleChange} required />
          </div>
          <div className="action-row">
            <button type="submit">{editingId ? "Save changes" : "Publish result"}</button>
            {editingId ? <button className="secondary-button" type="button" onClick={resetForm}>Cancel</button> : null}
          </div>
        </form>

        <article className="panel accent-panel">
          <div className="panel-heading">
            <h3>Result summary</h3>
            <span className="pill warning">Academic record</span>
          </div>
          <div className="metric-list compact">
            <div className="metric-row"><span>Total results</span><strong>{results.length}</strong></div>
            <div className="metric-row"><span>Students covered</span><strong>{new Set(results.map((result) => result.studentId)).size}</strong></div>
            <div className="metric-row"><span>Subjects covered</span><strong>{new Set(results.map((result) => result.subjectName)).size}</strong></div>
            <div className="metric-row"><span>Average score</span><strong>{studentAverage}%</strong></div>
          </div>
        </article>
      </div>

      <article className="panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Roll No</th>
                <th>Subject</th>
                <th>Exam</th>
                <th>Marks</th>
                <th>Grade</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {results.length ? (
                results.map((result) => (
                  <tr key={result._id}>
                    <td>{result.studentName}</td>
                    <td>{result.rollNo}</td>
                    <td>{result.subjectName}</td>
                    <td>{result.examName}</td>
                    <td>{result.marksObtained}/{result.totalMarks}</td>
                    <td>{result.grade}</td>
                    <td className="action-row compact">
                      <button className="secondary-button" type="button" onClick={() => handleEdit(result)}>Edit</button>
                      <button className="danger-button" type="button" onClick={() => handleDelete(result._id)}>Delete</button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="empty-state-cell">No results available yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </article>
    </section>
  );
}

export default Result;
