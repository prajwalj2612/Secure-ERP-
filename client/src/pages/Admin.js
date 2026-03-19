import { useEffect, useMemo, useState } from "react";

import api from "../utils/api";

function Admin() {
  const [stats, setStats] = useState(null);
  const [students, setStudents] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadStats = async () => {
      try {
        const [statsResponse, studentsResponse] = await Promise.all([
          api.get("/stats/dashboard-summary"),
          api.get("/students"),
        ]);
        setStats(statsResponse.data);
        setStudents(studentsResponse.data.students || []);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load admin overview");
      }
    };

    loadStats();
  }, []);

  const governanceSignals = useMemo(() => {
    const highRisk = students.filter((student) => student.riskLevel === "High").length;
    const pending = students.filter((student) => student.feeStatus === "pending").length;
    const ready = students.filter((student) => (student.averageMarks || 0) >= 70 && (student.attendanceRate || 0) >= 80).length;

    return { highRisk, pending, ready };
  }, [students]);

  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">Admin</p>
          <h2>Executive intelligence panel</h2>
          <p className="muted-text">A management view of campus records, risk, and academic progress.</p>
        </div>
      </div>

      {error ? <div className="alert error">{error}</div> : null}

      <div className="mini-grid">
        <article className="stat-card"><span>Students</span><strong>{stats?.students || 0}</strong></article>
        <article className="stat-card"><span>Faculty</span><strong>{stats?.faculty || 0}</strong></article>
        <article className="stat-card"><span>Departments</span><strong>{stats?.departments || 0}</strong></article>
        <article className="stat-card"><span>Ready Cohort</span><strong>{governanceSignals.ready}</strong></article>
      </div>

      <div className="panel-grid two-column">
        <article className="panel">
          <div className="panel-heading">
            <h3>Key metrics</h3>
            <span className="pill">Snapshot</span>
          </div>
          <div className="metric-list">
            <div className="metric-row"><span>Courses</span><strong>{stats?.courses || 0}</strong></div>
            <div className="metric-row"><span>Average attendance</span><strong>{stats?.averageAttendance || 0}%</strong></div>
            <div className="metric-row"><span>Average marks</span><strong>{stats?.averageMarks || 0}%</strong></div>
            <div className="metric-row"><span>High-risk students</span><strong>{governanceSignals.highRisk}</strong></div>
          </div>
        </article>

        <article className="panel accent-panel">
          <div className="panel-heading">
            <h3>Action points</h3>
            <span className="pill warning">Admin focus</span>
          </div>
          <div className="stack-list">
            <div className="algorithm-card">
              <strong>Risk governance</strong>
              <p>{governanceSignals.highRisk} students currently fall into the high-risk band and should be reviewed in performance tracking.</p>
            </div>
            <div className="algorithm-card">
              <strong>Financial continuity</strong>
              <p>{governanceSignals.pending || stats?.pendingFeesCount || 0} students still have fee backlog and may require support.</p>
            </div>
            <div className="algorithm-card">
              <strong>Academic readiness</strong>
              <p>{governanceSignals.ready} students already match strong attendance and marks benchmarks.</p>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}

export default Admin;
