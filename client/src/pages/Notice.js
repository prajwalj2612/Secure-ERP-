import { useEffect, useState } from "react";

import api from "../utils/api";

function Notice() {
  const user = JSON.parse(localStorage.getItem("user") || "null");
  const [notices, setNotices] = useState([]);
  const [form, setForm] = useState({ title: "", message: "", date: "" });
  const [error, setError] = useState("");

  const loadNotices = async () => {
    try {
      const { data } = await api.get("/notices");
      setNotices(data || []);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load notices");
    }
  };

  useEffect(() => {
    loadNotices();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      await api.post("/notices", {
        ...form,
        date: form.date || new Date().toLocaleDateString(),
      });
      setForm({ title: "", message: "", date: "" });
      loadNotices();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save notice");
    }
  };

  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">Notice</p>
          <h2>Campus announcements</h2>
        </div>
      </div>

      {error ? <div className="alert error">{error}</div> : null}

      {user?.role === "admin" ? (
        <form className="panel form-panel" onSubmit={handleSubmit}>
          <div className="panel-heading">
            <h3>Create notice</h3>
            <span className="pill">Admin only</span>
          </div>
          <div className="form-grid">
            <input name="title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Title" required />
            <input name="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} placeholder="Display date" />
          </div>
          <textarea className="notice-textarea" value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} placeholder="Notice details" required />
          <div className="action-row">
            <button type="submit">Publish notice</button>
          </div>
        </form>
      ) : null}

      <div className="panel-grid two-column">
        {notices.length ? (
          notices.map((notice) => (
            <article className="panel" key={notice._id}>
              <div className="panel-heading">
                <h3>{notice.title}</h3>
                <span className="pill success">{notice.date || new Date(notice.createdAt).toLocaleDateString()}</span>
              </div>
              <p>{notice.message}</p>
            </article>
          ))
        ) : (
          <article className="panel">
            <p className="muted-text">No notices published yet.</p>
          </article>
        )}
      </div>
    </section>
  );
}

export default Notice;
