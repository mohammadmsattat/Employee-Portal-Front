import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import { Provider } from "react-redux";
import { useState, useEffect } from "react";

import Home from "./pages/Home/Home";
import Attendance from "./pages/Attendance/Attendance";
import Profile from "./pages/Profile/Profile";
import NotFound from "./pages/NotFound";
import Login from "./pages/Auth/Login";
import { store } from "./rtk/store";
import { ForgotPassword } from "./pages/Auth/ForgotPassword";
import { VerifyCode } from "./pages/Auth/VerifyCode";
import { NewPassword } from "./pages/Auth/NewPassword";
import ManagerLeaveRequests from "./pages/Leaves/ManagerLeaveRequests";
import PrivateRoute from "./providers/PrivateRoute";
import LeavesPage from "./pages/Leaves/LeavesPage";
import TasksPage from "./pages/Tasks/TasksPage";
import OvertimePage from "./pages/Overtime/OvertimePage";
import AdvancePage from "./pages/Advance/AdvancePage";
import NotificationsPage from "./pages/Notifications/NotificationsPage";
import WorkspaceDashboard from "./components/Tasks/WorkspaceDashboard";
import GlobalDashboard from "./components/Tasks/GlobalDashboard";
import { SessionExpiredModal } from "./components/SessionExpiredModal";
import Projects from "./components/CRM/Projects";
import ProjectDetails from "./components/CRM/ProjectDetails";
import Layout from "./components/layout/Layout";

const queryClient = new QueryClient();

// GlobalDashboard used to sit outside the portal layout.
// Keep it inside the same layout as TasksPage so headers stay consistent.
const TasksDashboardPage = () => (
  <Layout>
    <GlobalDashboard />
  </Layout>
);

const AUTH_PATHS = [
  "/login",
  "/forgot-password",
  "/verify-code",
  "/new-password",
];

const AppRoutes = () => {
  const [isSessionExpired, setIsSessionExpired] = useState(false);
  const location = useLocation();

  useEffect(() => {
    if (AUTH_PATHS.includes(location.pathname)) {
      setIsSessionExpired(false);
      return;
    }

    const token =
      localStorage.getItem("staffToken") || localStorage.getItem("token");

    if (!token) return;

    let timer: ReturnType<typeof setTimeout> | undefined;

    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      const expiryTime = payload.exp * 1000;
      const timeLeft = expiryTime - Date.now();

      if (timeLeft <= 0) {
        setIsSessionExpired(true);
        queryClient.clear();
      } else {
        timer = setTimeout(() => {
          setIsSessionExpired(true);
          queryClient.clear();
        }, timeLeft);
      }
    } catch {
      setIsSessionExpired(true);
      queryClient.clear();
    }

    const handleSessionExpired = () => setIsSessionExpired(true);
    window.addEventListener("session-expired", handleSessionExpired);

    return () => {
      window.removeEventListener("session-expired", handleSessionExpired);
      if (timer) clearTimeout(timer);
    };
  }, [location.pathname]);

  return (
    <>
      {!AUTH_PATHS.includes(location.pathname) && (
        <SessionExpiredModal isOpen={isSessionExpired} />
      )}

      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/verify-code" element={<VerifyCode />} />
        <Route path="/new-password" element={<NewPassword />} />

        <Route element={<PrivateRoute />}>
          <Route path="/" element={<Home />} />
          <Route path="/leaves/Leaves" element={<LeavesPage />} />
          <Route
            path="/leaves/manager-leave-requests"
            element={<ManagerLeaveRequests />}
          />
          <Route
            path="/overtime/my-overtime-requests"
            element={<OvertimePage />}
          />
          <Route
            path="/advance/my-advance-requests"
            element={<AdvancePage />}
          />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/attendance" element={<Attendance />} />
          <Route path="/profile" element={<Profile />} />

          {/* Task management and its own dashboard */}
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="/tasks/dashboard" element={<TasksDashboardPage />} />
          <Route
            path="/dashboard"
            element={<Navigate to="/tasks/dashboard" replace />}
          />
          <Route
            path="/workspace/:workspaceId/dashboard"
            element={<WorkspaceDashboard />}
          />

          <Route path="/projects" element={<Projects />} />
          <Route path="/projects/:projectId" element={<ProjectDetails />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
};

const App = () => (
  <Provider store={store}>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </Provider>
);

export default App;
