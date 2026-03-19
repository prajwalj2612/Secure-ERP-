import { useCallback, useEffect, useMemo, useState } from "react";

import api from "../utils/api";

function normalizeYear(student) {
  if (student.yearOfStudy) {
    return Number(student.yearOfStudy);
  }

  const className = String(student.className || "");
  const match = className.match(/\b([1-6])(?:st|nd|rd|th)?\b/i);
  return match ? Number(match[1]) : 1;
}

function Attendance() {
  const user = JSON.parse(localStorage.getItem("user") || "null");
  const [students, setStudents] = useState([]);
  const [records, setRecords] = useState([]);
  const [lectureName, setLectureName] = useState("");
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split("T")[0]);
  const [branchFilter, setBranchFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    try {
      if (user?.role === "student") {
        const { data } = await api.get(`/attendance/student-name/${encodeURIComponent(user.name)}`);
        setRecords(data || []);
        setError("");
        return;
      }

      const [studentResponse, attendanceResponse] = await Promise.all([api.get("/students"), api.get("/attendance")]);
      const normalizedStudents = (studentResponse.data.students || []).map((student) => ({
        ...student,
        yearOfStudy: normalizeYear(student),
      }));

      setStudents(normalizedStudents);
      setRecords(attendanceResponse.data || []);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load attendance");
    }
  }, [user?.name, user?.role]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const branchOptions = useMemo(() => [...new Set(students.map((student) => student.branch).filter(Boolean))], [students]);
  const yearOptions = useMemo(() => [...new Set(students.map((student) => student.yearOfStudy).filter(Boolean))].sort((a, b) => a - b), [students]);

  const filteredStudents = useMemo(() => {
    return students.filter((student) => {
      const branchMatches = branchFilter ? student.branch === branchFilter : true;
      const yearMatches = yearFilter ? Number(student.yearOfStudy) === Number(yearFilter) : true;
      return branchMatches && yearMatches;
    });
  }, [branchFilter, students, yearFilter]);

  const filteredRecords = useMemo(() => {
    if (user?.role === "student") {
      return records;
    }

    return records.filter((record) => {
      const branchMatches = branchFilter ? record.branch === branchFilter : true;
      const yearMatches = yearFilter ? Number(record.yearOfStudy) === Number(yearFilter) : true;
      return branchMatches && yearMatches;
    });
  }, [branchFilter, records, user?.role, yearFilter]);

  const attendanceSummary = useMemo(() => {
    const total = records.length;
    const present = records.filter((record) => record.status === "Present").length;
    return total ? Math.round((present / total) * 100) : 0;
  }, [records]);

  const classWiseSummary = useMemo(() => {
    const grouped = filteredRecords.reduce((acc, record) => {
      const key = record.className || "Unassigned";
      if (!acc[key]) {
        acc[key] = { total: 0, present: 0 };
      }

      acc[key].total += 1;
      if (record.status === "Present") {
        acc[key].present += 1;
      }

      return acc;
    }, {});

    return Object.entries(grouped).map(([label, value]) => ({
      label,
      percentage: value.total ? Math.round((value.present / value.total) * 100) : 0,
    }));
  }, [filteredRecords]);

  const departmentWiseSummary = useMemo(() => {
    const grouped = filteredRecords.reduce((acc, record) => {
      const key = record.department || record.branch || "General";
      if (!acc[key]) {
        acc[key] = { total: 0, present: 0 };
      }

      acc[key].total += 1;
      if (record.status === "Present") {
        acc[key].present += 1;
      }

      return acc;
    }, {});

    return Object.entries(grouped).map(([label, value]) => ({
      label,
      percentage: value.total ? Math.round((value.present / value.total) * 100) : 0,
    }));
  }, [filteredRecords]);

  const handleMark = async (student, status) => {
    if (!lectureName.trim()) {
      setError("Please enter lecture name");
      return;
    }

    if (!attendanceDate) {
      setError("Please enter date");
      return;
    }

    try {
      await api.post("/attendance", {
        studentId: student.studentIdNo,
        studentName: student.name,
        attendanceDate,
        lectureName: lectureName.trim(),
        className: student.className,
        branch: student.branch,
        department: student.branch,
        yearOfStudy: student.yearOfStudy,
        status,
        markedBy: user.id,
        markedByName: user.name,
      });
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to mark attendance");
    }
  };

  if (user?.role === "student") {
    return (
      <section className="page-section">
        <div className="page-header">
          <div>
            <p className="eyebrow">Attendance</p>
            <h2>My attendance record</h2>
          </div>
          <div className="header-summary">
            <span>{attendanceSummary}% present</span>
            <span>{records.length} lectures</span>
          </div>
        </div>

        {error ? <div className="alert error">{error}</div> : null}

        <article className="panel">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Lecture Name</th>
                  <th>Class</th>
                  <th>Department</th>
                  <th>Status</th>
                  <th>Faculty</th>
                </tr>
              </thead>
              <tbody>
                {records.length ? (
                  records.map((record) => (
                    <tr key={record._id}>
                      <td>{record.attendanceDate}</td>
                      <td>{record.lectureName}</td>
                      <td>{record.className || "-"}</td>
                      <td>{record.department || record.branch || "-"}</td>
                      <td>{record.status}</td>
                      <td>{record.markedByName || "Faculty"}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="empty-state-cell">No attendance records yet.</td>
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
          <p className="eyebrow">Attendance</p>
          <h2>{user?.role === "faculty" ? "Take attendance by branch and year" : "Attendance overview"}</h2>
        </div>
        <div className="header-summary">
          <span>{filteredStudents.length} students selected</span>
          <span>{filteredRecords.length} records</span>
        </div>
      </div>

      {error ? <div className="alert error">{error}</div> : null}

      <div className="panel-grid two-column">
        <article className="panel">
          <div className="toolbar">
            <input value={lectureName} onChange={(event) => setLectureName(event.target.value)} placeholder="Lecture name" />
            <input type="date" value={attendanceDate} onChange={(event) => setAttendanceDate(event.target.value)} />
            <select value={branchFilter} onChange={(event) => setBranchFilter(event.target.value)}>
              <option value="">All branches</option>
              {branchOptions.map((branch) => (
                <option key={branch} value={branch}>{branch}</option>
              ))}
            </select>
            <select value={yearFilter} onChange={(event) => setYearFilter(event.target.value)}>
              <option value="">All years</option>
              {yearOptions.map((year) => (
                <option key={year} value={year}>Year {year}</option>
              ))}
            </select>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Class</th>
                  <th>Branch</th>
                  <th>Year</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.length ? (
                  filteredStudents.map((student) => (
                    <tr key={student._id}>
                      <td>{student.name}</td>
                      <td>{student.className}</td>
                      <td>{student.branch}</td>
                      <td>{student.yearOfStudy}</td>
                      <td>{attendanceDate}</td>
                      <td className="action-row compact">
                        <button type="button" onClick={() => handleMark(student, "Present")}>Present</button>
                        <button className="danger-button" type="button" onClick={() => handleMark(student, "Absent")}>Absent</button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="empty-state-cell">No students found for the selected branch and year.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>

        <article className="panel accent-panel">
          <div className="panel-heading">
            <h3>Attendance insights</h3>
            <span className="pill">Class wise and department wise</span>
          </div>
          <div className="stack-list">
            {classWiseSummary.length ? (
              classWiseSummary.map((item) => (
                <div key={`class-${item.label}`} className="metric-row">
                  <span>Class {item.label}</span>
                  <strong>{item.percentage}%</strong>
                </div>
              ))
            ) : (
              <p className="muted-text">Class-wise attendance will appear after records are marked.</p>
            )}
          </div>
          <div className="section-divider" />
          <div className="stack-list">
            {departmentWiseSummary.length ? (
              departmentWiseSummary.map((item) => (
                <div key={`department-${item.label}`} className="metric-row">
                  <span>{item.label}</span>
                  <strong>{item.percentage}%</strong>
                </div>
              ))
            ) : (
              <p className="muted-text">Department-wise attendance will appear after records are marked.</p>
            )}
          </div>
        </article>
      </div>
    </section>
  );
}

export default Attendance;
