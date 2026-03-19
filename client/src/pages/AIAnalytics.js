import { useCallback, useEffect, useState, useMemo } from "react";
import api from "../utils/api";

async function askGemini(prompt) {
  try {
    const response = await api.post("/ai/chat", { prompt });
    return response.data.text || "";
  } catch (error) {
    const msg = error.response?.data?.details || "AI is currently unavailable.";
    throw new Error(msg);
  }
}

function RiskBadge({ level }) {
  const colors = { High: "risk-high", Medium: "risk-medium", Low: "risk-low" };
  return <span className={`risk-badge-pill ${colors[level] || "risk-low"}`}>{level}</span>;
}

function AnalyticsCard({ title, icon, children, loading, badge, error }) {
  return (
    <article className="ai-analytics-card">
      <div className="ai-card-header">
        <span className="ai-card-icon">{icon}</span>
        <h3>{title}</h3>
        {badge && <span className="ai-powered-badge">✦ AI</span>}
      </div>
      <div className="ai-card-body">
        {loading ? <div className="ai-loading">Analyzing...</div> : 
         error ? <div className="ai-error" style={{color: 'red'}}>{error}</div> : children}
      </div>
    </article>
  );
}

export default function AIAnalytics() {
  const [students, setStudents] = useState([]);
  const [stats, setStats] = useState(null);
  const [loadingData, setLoadingData] = useState(true);

  // States for different insights
  const [riskInsight, setRiskInsight] = useState("");
  const [loadingRisk, setLoadingRisk] = useState(false);
  const [errorRisk, setErrorRisk] = useState("");

  const [performanceSummary, setPerformanceSummary] = useState("");
  const [loadingPerf, setLoadingPerf] = useState(false);
  const [errorPerf, setErrorPerf] = useState("");

  const [feeInsight, setFeeInsight] = useState("");
  const [loadingFee, setLoadingFee] = useState(false);
  const [errorFee, setErrorFee] = useState("");

  const [actionPlan, setActionPlan] = useState("");
  const [loadingAction, setLoadingAction] = useState(false);
  const [errorAction, setErrorAction] = useState("");

  // Chatbot State
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState([]);
  const [loadingChat, setLoadingChat] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [statsRes, studentsRes] = await Promise.all([
          api.get("/stats/dashboard-summary"),
          api.get("/students"),
        ]);
        setStats(statsRes.data);
        setStudents(studentsRes.data.students || []);
      } catch (err) { console.error(err); }
      finally { setLoadingData(false); }
    };
    loadData();
  }, []);

  // useMemo prevents unnecessary re-renders and fixes ESLint warnings
  const riskDistribution = useMemo(() => ({
    high: students.filter(s => s.riskLevel === "High").length,
    medium: students.filter(s => s.riskLevel === "Medium").length,
    low: students.filter(s => s.riskLevel === "Low").length,
  }), [students]);

  const topRisk = useMemo(() => [...students].sort((a,b) => (b.riskScore||0)-(a.riskScore||0)).slice(0,5), [students]);
  const topPerformers = useMemo(() => [...students].sort((a,b) => (b.averageMarks||0)-(a.averageMarks||0)).slice(0,5), [students]);

  const buildStudentContext = useCallback(() => {
    return `Total students: ${students.length}. High risk: ${riskDistribution.high}. Avg Marks: ${stats?.averageMarks || 0}%`;
  }, [students.length, riskDistribution, stats]);

  const generateInsight = async (setter, loader, errorSetter, task) => {
    loader(true); errorSetter("");
    try {
      const result = await askGemini(`${task}. Context: ${buildStudentContext()}`);
      setter(result);
    } catch (err) { errorSetter(err.message); }
    finally { loader(false); }
  };

  const handleChat = async () => {
    if (!chatInput.trim()) return;
    const msg = chatInput; setChatInput("");
    setChatMessages(prev => [...prev, { role: "user", text: msg }]);
    setLoadingChat(true);
    try {
      const res = await askGemini(`User: ${msg}. Context: ${buildStudentContext()}`);
      setChatMessages(prev => [...prev, { role: "ai", text: res }]);
    } catch (err) { setChatMessages(prev => [...prev, { role: "ai", text: "Error: " + err.message }]); }
    finally { setLoadingChat(false); }
  };

  return (
    <section className="page-section ai-analytics-page">
      <h2>Campus AI Intelligence</h2>
      
      <div className="ai-stats-strip">
        <div className="ai-stat-item">Total: <strong>{students.length}</strong></div>
        <div className="ai-stat-item">High Risk: <strong>{riskDistribution.high}</strong></div>
      </div>

      <div className="panel-grid two-column">
        <AnalyticsCard title="Risk Analysis" icon="◈" badge loading={loadingRisk} error={errorRisk}>
          {riskInsight || <button onClick={() => generateInsight(setRiskInsight, setLoadingRisk, setErrorRisk, "Analyze student risk")}>Generate</button>}
        </AnalyticsCard>
        <AnalyticsCard title="Performance" icon="◇" badge loading={loadingPerf} error={errorPerf}>
          {performanceSummary || <button onClick={() => generateInsight(setPerformanceSummary, setLoadingPerf, setErrorPerf, "Summarize performance")}>Generate</button>}
        </AnalyticsCard>
        <AnalyticsCard title="Fee Analysis" icon="◊" badge loading={loadingFee} error={errorFee}>
          {feeInsight || <button onClick={() => generateInsight(setFeeInsight, setLoadingFee, setErrorFee, "Analyze fee issues")}>Generate</button>}
        </AnalyticsCard>
        <AnalyticsCard title="30-Day Plan" icon="▲" badge loading={loadingAction} error={errorAction}>
          {actionPlan || <button onClick={() => generateInsight(setActionPlan, setLoadingAction, setErrorAction, "Create action plan")}>Generate</button>}
        </AnalyticsCard>
      </div>

      {/* Tables Section */}
      <div className="panel-grid two-column">
        <article className="panel">
          <h3>High Risk Students</h3>
          <table>
            <tbody>{topRisk.map(s => <tr key={s._id}><td>{s.name}</td><td><RiskBadge level={s.riskLevel} /></td></tr>)}</tbody>
          </table>
        </article>
        <article className="panel">
          <h3>Top Performers</h3>
          <table>
            <tbody>{topPerformers.map(s => <tr key={s._id}><td>{s.name}</td><td>{s.averageMarks}%</td></tr>)}</tbody>
          </table>
        </article>
      </div>

      {/* Chatbot Section */}
      <article className="panel ai-chat-panel">
        <h3>AI Campus Assistant</h3>
        <div className="chat-messages" style={{height: '250px', overflowY: 'auto'}}>
          {chatMessages.map((m, i) => <div key={i} className={`chat-bubble ${m.role}`}>{m.text}</div>)}
          {loadingChat && <div>AI is thinking...</div>}
        </div>
        <div className="chat-input-row">
          <input value={chatInput} onChange={e => setChatInput(e.target.value)} placeholder="Ask anything..." onKeyDown={e => e.key === 'Enter' && handleChat()}/>
          <button onClick={handleChat}>Send</button>
        </div>
      </article>
    </section>
  );
}