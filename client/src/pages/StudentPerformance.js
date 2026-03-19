import { useEffect, useMemo, useState } from "react";
import api from "../utils/api";

const PAGE_SIZE_OPTIONS = [10, 25, 50];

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

function RankBadge({ rank }) {
  if (rank === 1) return <span className="rank-badge gold">🥇 1</span>;
  if (rank === 2) return <span className="rank-badge silver">🥈 2</span>;
  if (rank === 3) return <span className="rank-badge bronze">🥉 3</span>;
  return <span className="rank-badge plain">{rank}</span>;
}

function StudentPerformance() {
  const [students, setStudents] = useState([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    const loadStudents = async () => {
      const { data } = await api.get("/students");
      setStudents(data.students || []);
    };
    loadStudents().catch(() => setStudents([]));
  }, []);

  const rankedStudents = useMemo(() => {
    return [...students].sort((a, b) => {
      const scoreA = (a.averageMarks || 0) * 0.7 + (a.attendanceRate || 0) * 0.3;
      const scoreB = (b.averageMarks || 0) * 0.7 + (b.attendanceRate || 0) * 0.3;
      return scoreB - scoreA;
    });
  }, [students]);

  const paginatedStudents = useMemo(() => {
    const start = (page - 1) * pageSize;
    return rankedStudents.slice(start, start + pageSize).map((s, i) => ({
      ...s,
      rank: start + i + 1,
      score: Math.round((s.averageMarks || 0) * 0.7 + (s.attendanceRate || 0) * 0.3),
    }));
  }, [rankedStudents, page, pageSize]);

  const studentsNeedingAttention = rankedStudents
    .filter((s) => s.averageMarks < 60 || s.attendanceRate < 75)
    .slice(0, 6);

  const cohortClusters = useMemo(() => ({
    excellence: students.filter((s) => s.averageMarks >= 75 && s.attendanceRate >= 85).length,
    stable: students.filter((s) => s.averageMarks >= 60 && s.averageMarks < 75).length,
    recovery: students.filter((s) => s.averageMarks < 60 || s.attendanceRate < 75).length,
  }), [students]);

  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">Student Performance</p>
          <h2>Academic ranking and smart analysis</h2>
          <p className="muted-text">View ranking, student performance trends, and support areas.</p>
        </div>
      </div>

      <div className="mini-grid">
        <article className="stat-card"><span>Excellence Cluster</span><strong>{cohortClusters.excellence}</strong></article>
        <article className="stat-card"><span>Stable Cluster</span><strong>{cohortClusters.stable}</strong></article>
        <article className="stat-card"><span>Recovery Cluster</span><strong>{cohortClusters.recovery}</strong></article>
        <article className="stat-card"><span>Ranked Students</span><strong>{rankedStudents.length}</strong></article>
      </div>

      {/* Merit Leaderboard — now a clean table instead of bar chart */}
      <article className="panel">
        <div className="panel-heading">
          <h3>Merit leaderboard</h3>
          <span className="pill">Weighted ranking</span>
        </div>

        <div className="table-wrap">
          <table className="leaderboard-table">
            <thead>
              <tr>
                <th style={{ width: "60px" }}>Rank</th>
                <th>Name</th>
                <th>Branch</th>
                <th>Class</th>
                <th>Marks</th>
                <th>Attendance</th>
                <th>Score</th>
                <th>Performance</th>
              </tr>
            </thead>
            <tbody>
              {paginatedStudents.length ? (
                paginatedStudents.map((student) => (
                  <tr key={student._id}>
                    <td><RankBadge rank={student.rank} /></td>
                    <td><strong>{student.name}</strong></td>
                    <td>{student.branch || "—"}</td>
                    <td>{student.className || "—"}</td>
                    <td>{student.averageMarks || 0}%</td>
                    <td>{student.attendanceRate || 0}%</td>
                    <td><strong>{student.score}%</strong></td>
                    <td>
                      <div className="inline-bar-track">
                        <div
                          className={`inline-bar-fill${student.score >= 75 ? " warm" : student.score >= 55 ? "" : " danger"}`}
                          style={{ width: `${Math.max(6, student.score)}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="empty-state-cell">No student performance data available.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={page}
          total={rankedStudents.length}
          pageSize={pageSize}
          onPage={setPage}
          onPageSize={(s) => { setPageSize(s); setPage(1); }}
        />
      </article>

      <div className="panel-grid two-column performance-analysis-grid">
        <article className="panel accent-panel">
          <div className="panel-heading">
            <h3>Low-mark reasons</h3>
            <span className="pill warning">Cause analysis</span>
          </div>
          {studentsNeedingAttention.length ? (
            <div className="stack-list">
              {studentsNeedingAttention.map((student) => (
                <div className="insight-card" key={`${student._id}-reason`}>
                  <div className="insight-header">
                    <strong>{student.name}</strong>
                    <span className={`risk-badge ${student.riskLevel?.toLowerCase()}`}>{student.lowMarkAnalysis?.impactScore || 0} impact</span>
                  </div>
                  <p>{student.lowMarkAnalysis?.summary || "No major cause detected."}</p>
                  <div className="insight-meta">
                    <span>Attendance: {student.attendanceRate}%</span>
                    <span>Marks: {student.averageMarks}%</span>
                  </div>
                  <div className="metric-list compact factor-list">
                    {(student.lowMarkAnalysis?.factors || []).slice(0, 2).map((factor) => (
                      <div className="metric-row" key={`${student._id}-${factor.key}`}>
                        <span>{factor.label}</span>
                        <strong>{factor.impact}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted-text">No students currently match the low-mark attention rules.</p>
          )}
        </article>

        <article className="panel">
          <div className="panel-heading">
            <h3>Best improvement action</h3>
            <span className="pill success">Recovery focus</span>
          </div>
          {studentsNeedingAttention.length ? (
            <div className="stack-list">
              {studentsNeedingAttention.map((student) => (
                <div className="insight-card" key={`${student._id}-action`}>
                  <div className="insight-header">
                    <strong>{student.name}</strong>
                    <span className="pill">+{student.improvementRecommendation?.estimatedMarksGain || 0}% possible</span>
                  </div>
                  <p><strong>{student.improvementRecommendation?.focus || "Maintain current progress"}</strong></p>
                  <p>{student.improvementRecommendation?.reason || "No immediate action required."}</p>
                  <div className="insight-meta">
                    <span>Priority: {student.improvementRecommendation?.priorityScore || 0}</span>
                    <span>Top cause: {student.lowMarkAnalysis?.primaryCause || "stable"}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted-text">No improvement recommendations needed right now.</p>
          )}
        </article>
      </div>

      <article className="panel">
        <div className="panel-heading">
          <h3>Cohort clustering</h3>
          <span className="pill">Batch segmentation</span>
        </div>
        <div className="stack-list">
          <div className="algorithm-card">
            <strong>Excellence cluster</strong>
            <p>{cohortClusters.excellence} students have strong marks and strong attendance.</p>
          </div>
          <div className="algorithm-card">
            <strong>Stable cluster</strong>
            <p>{cohortClusters.stable} students are performing acceptably but still need routine mentoring.</p>
          </div>
          <div className="algorithm-card">
            <strong>Recovery cluster</strong>
            <p>{cohortClusters.recovery} students need immediate follow-up, counseling, or academic recovery sessions.</p>
          </div>
        </div>
      </article>
    </section>
  );
}

export default StudentPerformance;