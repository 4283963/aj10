import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { useAuthStore } from "@/store/useAuthStore";
import Login from "@/pages/Login";
import StudentLobby from "@/pages/StudentLobby";
import ChemistryLab from "@/pages/ChemistryLab";
import PhysicsLab from "@/pages/PhysicsLab";
import TeacherDashboard from "@/pages/TeacherDashboard";

function ProtectedRoute({
  children,
  requiredRole,
}: {
  children: React.ReactNode;
  requiredRole?: "teacher" | "student";
}) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && user?.role !== requiredRole) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={<Navigate to="/login" replace />}
        />
        <Route
          path="/student/lobby"
          element={
            <ProtectedRoute requiredRole="student">
              <StudentLobby />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/lab/chemistry"
          element={
            <ProtectedRoute requiredRole="student">
              <ChemistryLab />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/lab/physics"
          element={
            <ProtectedRoute requiredRole="student">
              <PhysicsLab />
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/dashboard"
          element={
            <ProtectedRoute requiredRole="teacher">
              <TeacherDashboard />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}
