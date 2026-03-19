import { useEffect, useState } from "react";

import api from "../utils/api";

const initialForm = {
  name: "",
  email: "",
  department: "",
  subject: "",
  experience: 0,
};

function Faculty() {
  const [faculty, setFaculty] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState("");
  const [error, setError] = useState("");

  const loadFaculty = async () => {
    try {
      const { data } = await api.get("/faculty");
      setFaculty(data || []);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load faculty");
    }
  };

  useEffect(() => {
    loadFaculty();
  }, []);

  const handleChange = ({ target }) => {
    setForm((current) => ({
      ...current,
      [target.name]: target.name === "experience" ? Number(target.value) : target.value,
    }));
  };

  const resetForm = () => {
    setForm(initialForm);
    setEditingId("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      if (editingId) {
        await api.put(`/faculty/${editingId}`, form);
      } else {
        await api.post("/faculty", form);
      }
      resetForm();
      loadFaculty();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save faculty member");
    }
  };

  const handleEdit = (member) => {
    setEditingId(member._id);
    setForm({
      name: member.name,
      email: member.email,
      department: member.department,
      subject: member.subject,
      experience: member.experience,
    });
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/faculty/${id}`);
      if (editingId === id) {
        resetForm();
      }
      loadFaculty();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete faculty member");
    }
  };

  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">Faculty</p>
          <h2>Build a complete academic staffing view</h2>
        </div>
        <div className="header-summary">
          <span>{faculty.length} faculty members</span>
        </div>
      </div>

      {error ? <div className="alert error">{error}</div> : null}

      <div className="panel-grid two-column">
        <form className="panel form-panel" onSubmit={handleSubmit}>
          <div className="panel-heading">
            <h3>{editingId ? "Update faculty" : "Add faculty"}</h3>
            <span className="pill">Staffing</span>
          </div>
          <div className="form-grid">
            <input name="name" value={form.name} onChange={handleChange} placeholder="Full name" required />
            <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="Email" required />
            <input name="department" value={form.department} onChange={handleChange} placeholder="Department" required />
            <input name="subject" value={form.subject} onChange={handleChange} placeholder="Primary subject" required />
            <input name="experience" type="number" min="0" value={form.experience} onChange={handleChange} placeholder="Experience in years" />
          </div>
          <div className="action-row">
            <button type="submit">{editingId ? "Save changes" : "Create faculty"}</button>
            {editingId ? (
              <button className="secondary-button" type="button" onClick={resetForm}>
                Cancel
              </button>
            ) : null}
          </div>
        </form>

        <article className="panel accent-panel">
          <div className="panel-heading">
            <h3>Department coverage</h3>
            <span className="pill success">Live roster</span>
          </div>
          <div className="stack-list">
            {[...new Set(faculty.map((member) => member.department))].length ? (
              [...new Set(faculty.map((member) => member.department))].map((department) => (
                <div className="metric-row" key={department}>
                  <span>{department}</span>
                  <strong>{faculty.filter((member) => member.department === department).length} members</strong>
                </div>
              ))
            ) : (
              <p className="muted-text">Add faculty members to see department coverage.</p>
            )}
          </div>
        </article>
      </div>

      <article className="panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Department</th>
                <th>Subject</th>
                <th>Experience</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {faculty.length ? (
                faculty.map((member) => (
                  <tr key={member._id}>
                    <td>{member.name}</td>
                    <td>{member.email}</td>
                    <td>{member.department}</td>
                    <td>{member.subject}</td>
                    <td>{member.experience} years</td>
                    <td className="action-row compact">
                      <button className="secondary-button" type="button" onClick={() => handleEdit(member)}>Edit</button>
                      <button className="danger-button" type="button" onClick={() => handleDelete(member._id)}>Delete</button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="empty-state-cell">No faculty records yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </article>
    </section>
  );
}

export default Faculty;
