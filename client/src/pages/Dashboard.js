import { useEffect, useMemo, useState } from "react";

import api from "../utils/api";

const emptyStats = {
  students: 0,
  faculty: 0,
  courses: 0,
  departments: 0,
  averageAttendance: 0,
  averageMarks: 0,
  pendingFeesCount: 0,
  highRiskCount: 0,
  topPerformer: null,
  topAtRisk: [],
};

function formatNumber(value) {
  return Number.isFinite(Number(value)) ? Number(value).toLocaleString("en-IN") : "0";
}

function formatPercent(value) {
  return `${formatNumber(value)}%`;
}

function Dashboard() {
  const [stats, setStats] = useState(emptyStats);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsResponse, studentsResponse] = await Promise.all([
          api.get("/stats/dashboard-summary"),
          api.get("/students"),
        ]);

        setStats({ ...emptyStats, ...statsResponse.data });
        setStudents(studentsResponse.data.students || []);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const riskDistribution = useMemo(() => {
    return students.reduce(
      (acc, student) => {
        const key = (student.riskLevel || "Low").toLowerCase();
        acc[key] += 1;
        return acc;
      },
      { low: 0, medium: 0, high: 0 }
    );
  }, [students]);

  const departmentHealth = useMemo(() => {
    const grouped = students.reduce((acc, student) => {
      const key = student.department || student.branch || "General";
      if (!acc[key]) {
        acc[key] = { department: key, count: 0, attendance: 0, marks: 0, risk: 0 };
      }

      acc[key].count += 1;
      acc[key].attendance += Number(student.attendanceRate || 0);
      acc[key].marks += Number(student.averageMarks || 0);
      acc[key].risk += Number(student.riskScore || 0);
      return acc;
    }, {});

    return Object.values(grouped)
      .map((item) => ({
        ...item,
        attendance: Math.round(item.attendance / item.count),
        marks: Math.round(item.marks / item.count),
        risk: Math.round(item.risk / item.count),
      }))
      .sort((a, b) => b.risk - a.risk)
      .slice(0, 5);
  }, [students]);

  const interventionQueue = useMemo(() => {
    return [...students]
      .sort((a, b) => (b.riskScore || 0) - (a.riskScore || 0))
      .slice(0, 4);
  }, [students]);

  const readinessScore = useMemo(() => {
    if (!students.length) {
      return 0;
    }

    const total = students.reduce((sum, student) => {
      const attendance = Number(student.attendanceRate || 0);
      const marks = Number(student.averageMarks || 0);
      const penalty = student.feeStatus === "pending" ? 8 : 0;
      return sum + Math.max(0, Math.round(attendance * 0.4 + marks * 0.6 - penalty));
    }, 0);

    return Math.round(total / students.length);
  }, [students]);

  const overviewCards = [
    { label: "Students", value: formatNumber(stats.students) },
    { label: "Faculty", value: formatNumber(stats.faculty) },
    { label: "Courses", value: formatNumber(stats.courses) },
    { label: "Institution Readiness", value: formatPercent(readinessScore) },
  ];

  const performanceCards = [
    { label: "Avg Attendance", value: formatPercent(stats.averageAttendance) },
    { label: "Avg Marks", value: formatPercent(stats.averageMarks) },
    { label: "Pending Fees", value: formatNumber(stats.pendingFeesCount) },
    { label: "High Risk", value: formatNumber(stats.highRiskCount) },
  ];

  const highlights = [
    {
      title: "Risk overview",
      detail: `${formatNumber(riskDistribution.high)} high-risk students identified for immediate action.`,
    },
    {
      title: "Department health",
      detail: departmentHealth[0]
        ? `${departmentHealth[0].department} currently shows the highest average risk index.`
        : "Department risk ranking will appear once student data is available.",
    },
    {
      title: "Student attention queue",
      detail: interventionQueue[0]
        ? `${interventionQueue[0].name} is the top recommendation for counseling or academic recovery.`
        : "Intervention queue activates after students are added.",
    },
    {
      title: "Readiness projection",
      detail: `Campus readiness is projected at ${formatPercent(readinessScore)} based on performance and engagement.`,
    },
  ];

  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">Overview</p>
          <h2>Institution command center</h2>
          <p className="muted-text">Track campus performance, student progress, and important records in one place.</p>
        </div>
        <div className="header-summary">
          <span>{formatNumber(stats.departments)} departments</span>
          <span>{formatPercent(readinessScore)} readiness score</span>
        </div>
      </div>

      {error ? <div className="alert error">{error}</div> : null}

      <div className="card-grid">
        {overviewCards.map((card) => (
          <article className="stat-card" key={card.label}>
            <span>{card.label}</span>
            <strong>{loading ? "..." : card.value}</strong>
          </article>
        ))}
      </div>

      <div className="panel-grid two-column">
        <article className="panel">
          <div className="panel-heading">
            <h3>Operational health</h3>
            <span className="pill">Live summary</span>
          </div>
          <div className="metric-list">
            {performanceCards.map((card) => (
              <div className="metric-row" key={card.label}>
                <span>{card.label}</span>
                <strong className="numeric-value">{loading ? "..." : card.value}</strong>
              </div>
            ))}
          </div>
          <div className="section-divider" />
          <div className="kpi-cluster">
            <span className="pill">Low Risk: {formatNumber(riskDistribution.low)}</span>
            <span className="pill">Medium Risk: {formatNumber(riskDistribution.medium)}</span>
            <span className="pill warning">High Risk: {formatNumber(riskDistribution.high)}</span>
          </div>
        </article>

        <article className="panel accent-panel">
          <div className="panel-heading">
            <h3>Top performer</h3>
            <span className="pill success">Merit Index</span>
          </div>
          {stats.topPerformer ? (
            <div className="profile-block">
              <strong>{stats.topPerformer.name}</strong>
              <span>{stats.topPerformer.department}</span>
              <p className="profile-summary">
                <span>Year {formatNumber(stats.topPerformer.year)}</span>
                <span>{formatPercent(stats.topPerformer.averageMarks)} average</span>
                <span>{formatPercent(stats.topPerformer.attendanceRate)} attendance</span>
              </p>
              <div className="progress-shell">
                <span className="tiny-label">Performance strength</span>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${Math.max(12, stats.topPerformer.averageMarks || 0)}%` }} />
                </div>
              </div>
            </div>
          ) : (
            <p className="muted-text">Add students to start ranking academic performance.</p>
          )}
        </article>
      </div>

      <div className="panel-grid two-column">
        <article className="panel">
          <div className="panel-heading">
            <h3>Department health matrix</h3>
            <span className="pill">Cohort analytics</span>
          </div>
          <div className="bar-chart">
            {departmentHealth.length ? (
              departmentHealth.map((item) => (
                <div className="bar-row" key={item.department}>
                  <span>{item.department}</span>
                  <div className="bar-track">
                    <div className="bar-fill danger" style={{ width: `${Math.max(10, item.risk)}%` }} />
                  </div>
                  <strong>{item.risk}</strong>
                </div>
              ))
            ) : (
              <p className="muted-text">Department analytics will appear once student data exists.</p>
            )}
          </div>
        </article>

        <article className="panel">
          <div className="panel-heading">
            <h3>Key highlights</h3>
            <span className="pill success">Overview</span>
          </div>
          <div className="stack-list">
            {highlights.map((item) => (
              <div className="algorithm-card" key={item.title}>
                <strong>{item.title}</strong>
                <p>{item.detail}</p>
              </div>
            ))}
          </div>
        </article>
      </div>

      <article className="panel">
        <div className="panel-heading">
          <h3>Students needing attention</h3>
          <span className="pill warning">Priority queue</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Department</th>
                <th>Risk</th>
                <th>Attendance</th>
                <th>Marks</th>
                <th>Recommended action</th>
              </tr>
            </thead>
            <tbody>
              {interventionQueue.length ? (
                interventionQueue.map((student) => (
                  <tr key={student._id}>
                    <td>{student.name}</td>
                    <td>{student.department}</td>
                    <td>{formatNumber(student.riskScore)} ({student.riskLevel})</td>
                    <td>{formatPercent(student.attendanceRate)}</td>
                    <td>{formatPercent(student.averageMarks)}</td>
                    <td>{student.improvementRecommendation?.focus || "Monitor"}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="empty-state-cell">No student insights yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </article>
    </section>
  );
}

export default Dashboard;
