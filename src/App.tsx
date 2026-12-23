import CompletionTimeDialog from "@/components/Tasks/CompletionTimeDialog";
import { Toaster } from "@/components/ui/toaster";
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
import PrivateRoute from "./providers/PrivateRoute";
import TasksPage from "./pages/Tasks/TasksPage";
import NotificationsPage from "./pages/Notifications/NotificationsPage";
import { SessionExpiredModal } from "./components/SessionExpiredModal";
import Projects from "./pages/Projects/Projects";
import ProjectDetails from "./components/CRM/ProjectDetails";
import Layout from "./components/layout/Layout";
import Requests from "./pages/Requests/Requests";
import { getSessionExpiry } from "@/rtk/session";

const queryClient = new QueryClient();

const AUTH_PATHS = [
  "/login",
  "/forgot-password",
  "/verify-code",
  "/new-password",
];

const OldRequests = ({ kind, tab }: { kind: string; tab?: string }) => {
  const params = new URLSearchParams(useLocation().search);
  if (tab) params.set("tab", tab);
  params.set("kind", kind);

  return <Navigate to={`/requests?${params}`} replace />;
};

const AppRoutes = () => {
  const [isSessionExpired, setIsSessionExpired] = useState(false);
  const location = useLocation();

  useEffect(() => {
    if (AUTH_PATHS.includes(location.pathname)) {
      setIsSessionExpired(false);
      return;
    }

    const expiresAt = getSessionExpiry();

    if (!expiresAt) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeLeft = expiresAt - Date.now();

    if (timeLeft <= 0) {
      setIsSessionExpired(true);
      queryClient.clear();
    } else {
      timer = setTimeout(() => {
        setIsSessionExpired(true);
        queryClient.clear();
      }, timeLeft);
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
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/requests" element={<Requests />} />
            {/* the old addresses still work */}
            <Route path="/leaves/Leaves" element={<OldRequests kind="leave" />} />
            <Route path="/leaves/manager-leave-requests" element={<OldRequests kind="leave" tab="approvals" />} />
            <Route path="/overtime/my-overtime-requests" element={<OldRequests kind="overtime" />} />
            <Route path="/advance/my-advance-requests" element={<OldRequests kind="advance" />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/attendance" element={<Attendance />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/pay" element={<Navigate to="/profile?tab=pay" replace />} />
            <Route path="/files" element={<Navigate to="/profile?tab=files" replace />} />
            <Route path="/attendance-record" element={<Navigate to="/profile?tab=record" replace />} />

            {/* Task management; statistics open inside it */}
            <Route path="/tasks" element={<TasksPage />} />
            <Route path="/tasks/dashboard" element={<Navigate to="/tasks" replace />} />
            <Route
              path="/dashboard"
              element={<Navigate to="/tasks" replace />}
            />

            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:projectId" element={<ProjectDetails />} />
          </Route>

          {/* Full screen, without the portal layout */}
            <Route path="/workspace/:workspaceId/dashboard" element={<Navigate to="/tasks" replace />} />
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
        <CompletionTimeDialog />
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </Provider>
);

export default App;
