import { useEffect, useMemo, useState } from "react";

import api from "../utils/api";

function FacultyDashboard() {
  const [students, setStudents] = useState([]);

  useEffect(() => {
    const loadStudents = async () => {
      const { data } = await api.get("/students");
      setStudents(data.students || []);
    };

    loadStudents().catch(() => setStudents([]));
  }, []);

  const averages = useMemo(() => {
    if (!students.length) {
      return { attendance: 0, marks: 0 };
    }

    return {
      attendance: Math.round(students.reduce((sum, student) => sum + Number(student.attendanceRate || 0), 0) / students.length),
      marks: Math.round(students.reduce((sum, student) => sum + Number(student.averageMarks || 0), 0) / students.length),
    };
  }, [students]);

  const topDepartments = useMemo(() => {
    return Object.entries(
      students.reduce((acc, student) => {
        const key = student.department || student.branch || "General";
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      }, {})
    ).slice(0, 5);
  }, [students]);

  const interventionList = useMemo(() => {
    return [...students]
      .filter((student) => student.riskLevel !== "Low")
      .sort((a, b) => (b.riskScore || 0) - (a.riskScore || 0))
      .slice(0, 4);
  }, [students]);

  const mentorPriorityScore = useMemo(() => {
    if (!students.length) {
      return 0;
    }

    const total = students.reduce((sum, student) => {
      const riskWeight = student.riskLevel === "High" ? 3 : student.riskLevel === "Medium" ? 2 : 1;
      return sum + riskWeight;
    }, 0);

    return Math.round((total / (students.length * 3)) * 100);
  }, [students]);

  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">Faculty Dashboard</p>
          <h2>Class health overview</h2>
          <p className="muted-text">Monitor class performance, identify weak learners, and take action quickly.</p>
        </div>
        <div className="header-summary">
          <span>{mentorPriorityScore}% mentor priority</span>
          <span>{interventionList.length} action cases</span>
        </div>
      </div>

      <div className="card-grid student-cards">
        <article className="stat-card"><span>Total Students</span><strong>{students.length}</strong></article>
        <article className="stat-card"><span>Avg Attendance</span><strong>{averages.attendance}%</strong></article>
        <article className="stat-card"><span>Avg Marks</span><strong>{averages.marks}%</strong></article>
        <article className="stat-card"><span>High Risk</span><strong>{students.filter((student) => student.riskLevel === "High").length}</strong></article>
      </div>

      <div className="panel-grid two-column">
        <article className="panel">
          <div className="panel-heading">
            <h3>Department distribution</h3>
            <span className="pill">Live graph</span>
          </div>
          <div className="bar-chart">
            {topDepartments.length ? (
              topDepartments.map(([department, count]) => (
                <div className="bar-row" key={department}>
                  <span>{department}</span>
                  <div className="bar-track">
                    <div className="bar-fill cool" style={{ width: `${Math.max(15, (count / students.length) * 100)}%` }} />
                  </div>
                  <strong>{count}</strong>
                </div>
              ))
            ) : (
              <p className="muted-text">No student data available.</p>
            )}
          </div>
        </article>

        <article className="panel accent-panel">
          <div className="panel-heading">
            <h3>Teaching action</h3>
            <span className="pill warning">Faculty focus</span>
          </div>
          <div className="stack-list">
            <div className="algorithm-card">
              <strong>Cause detection</strong>
              <p>Low attendance and weak marks are automatically surfaced as primary intervention causes.</p>
            </div>
            <div className="algorithm-card">
              <strong>Recovery planning</strong>
              <p>Each weak performer includes a best-action recommendation to improve results faster.</p>
            </div>
            <div className="algorithm-card">
              <strong>Mentor focus score</strong>
              <p>{mentorPriorityScore}% of faculty effort should currently focus on at-risk students.</p>
            </div>
          </div>
        </article>
      </div>

        <article className="panel">
          <div className="panel-heading">
            <h3>Priority student list</h3>
            <span className="pill success">Action queue</span>
          </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>Risk</th>
                <th>Attendance</th>
                <th>Marks</th>
                <th>Main cause</th>
                <th>Best action</th>
              </tr>
            </thead>
            <tbody>
              {interventionList.length ? (
                interventionList.map((student) => (
                  <tr key={student._id}>
                    <td>{student.name}</td>
                    <td>{student.riskScore} ({student.riskLevel})</td>
                    <td>{student.attendanceRate}%</td>
                    <td>{student.averageMarks}%</td>
                    <td>{student.lowMarkAnalysis?.primaryCause || "stable"}</td>
                    <td>{student.improvementRecommendation?.focus || "Monitor progress"}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="empty-state-cell">No intervention cases are active right now.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </article>
    </section>
  );
}

export default FacultyDashboard;
