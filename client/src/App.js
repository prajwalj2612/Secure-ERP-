import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import Students from "./pages/Students";
import Faculty from "./pages/Faculty";
import Attendance from "./pages/Attendance";
import Result from "./pages/Result";
import Fees from "./pages/Fees";
import Notice from "./pages/Notice";
import Admin from "./pages/Admin";
import FacultyDashboard from "./pages/FacultyDashboard";
import StudentDashboard from "./pages/StudentDashboard";
import StudentPerformance from "./pages/StudentPerformance";
import AIAnalytics from "./pages/AIAnalytics";
import StudentSectionDashboard from "./components/StudentSectionDashboard";
import AccountsDashboard from "./components/AccountsDashboard";
import Layout from "./components/Layout";
import "./App.css";

function PrivateRoute({ children, allowedRoles }) {
  const user = JSON.parse(localStorage.getItem("user") || "null");
  if (!user) return <Navigate to="/login" />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/dashboard" />;
  return children;
}

function App() {
  const user = JSON.parse(localStorage.getItem("user") || "null");

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/" element={<Navigate to={user ? "/dashboard" : "/login"} />} />
        <Route
          path="/*"
          element={
            <PrivateRoute>
              <Layout>
                <Routes>
                  <Route path="/dashboard" element={
                    user?.role === "student" ? <StudentDashboard /> :
                    user?.role === "faculty" ? <FacultyDashboard /> :
                    user?.role === "student_section" ? <StudentSectionDashboard user={user} /> :
                    user?.role === "accounts" ? <AccountsDashboard /> :
                    <Dashboard />
                  } />
                  <Route path="/students" element={<PrivateRoute allowedRoles={["admin", "faculty"]}><Students /></PrivateRoute>} />
                  <Route path="/faculty" element={<PrivateRoute allowedRoles={["admin"]}><Faculty /></PrivateRoute>} />
                  <Route path="/attendance" element={<Attendance />} />
                  <Route path="/results" element={<Result />} />
                  <Route path="/fees" element={<PrivateRoute allowedRoles={["admin"]}><Fees /></PrivateRoute>} />
                  <Route path="/notices" element={<Notice />} />
                  <Route path="/admin" element={<PrivateRoute allowedRoles={["admin"]}><Admin /></PrivateRoute>} />
                  <Route path="/performance" element={<PrivateRoute allowedRoles={["admin", "faculty"]}><StudentPerformance /></PrivateRoute>} />
                  <Route path="/ai-analytics" element={<PrivateRoute allowedRoles={["admin", "faculty"]}><AIAnalytics /></PrivateRoute>} />
                </Routes>
              </Layout>
            </PrivateRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;