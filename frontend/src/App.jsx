
import React, { lazy, Suspense } from "react";
import "./App.css";
import { Route, Routes } from "react-router-dom";
import Login from "./components/Login";
import { AuthProvider } from "./context/AuthContext";
import PrivateRoute from "./components/PrivateRoute";
import { KTUProvider } from "./context/KTUContext";
import { ThemeProvider } from "./context/ThemeContext";
import NotificationPermissionModal from "./components/NotificationPermissionModal";

// Lazy-loaded routes for code splitting and instant bundle loading
const Admin = lazy(() => import("./components/admin/Admin"));
const Superadmin = lazy(() => import("./components/superadmin/Superadmin"));
const Dashboard = lazy(() => import("./components/superadmin/Dashboard"));
const Settings = lazy(() => import("./components/admin/Settings"));
const Admindash = lazy(() => import("./components/admin/Admindash"));
const Staff = lazy(() => import("./components/staffs/Staff"));
const Staffdash = lazy(() => import("./components/staffs/Staffdash"));
const Adminstudent = lazy(() => import("./components/admin/Adminstudent"));
const StudentDetails = lazy(() => import("./components/admin/StudentDetails"));
const StaffRegistration = lazy(() => import("./components/StaffRegistration"));
const ViewStaff = lazy(() => import("./components/superadmin/ViewStaff"));
const TLhomePage = lazy(() => import("./components/TeamLead/TLhomePage"));
const CertificateGeneration = lazy(() => import("./components/admin/CertificateGeneration"));
const KTURegister = lazy(() => import("./pages/KTURegister"));
const KTURegistrations = lazy(() => import("./pages/admin/KTURegistrations"));
const Administrative = lazy(() => import("./components/administrative/Administrative"));
const ClientDetails = lazy(() => import("./components/admin/ClientDetails"));
const ExpenseTracker = lazy(() => import("./components/admin/ExpenseTracker"));
const VerifyCertificate = lazy(() => import("./pages/VerifyCertificate"));

// Sleek loading fallback for page transitions
const PageLoader = () => (
  <div className="d-flex justify-content-center align-items-center vh-100 bg-dark text-white">
    <div className="text-center">
      <div className="spinner-border text-primary mb-3" style={{ width: '3rem', height: '3rem' }} role="status">
        <span className="visually-hidden">Loading...</span>
      </div>
      <p className="text-muted small">Loading page content...</p>
    </div>
  </div>
);

function App() {
  // Prevent mouse wheel from inadvertently changing values of number inputs
  React.useEffect(() => {
    const handleWheel = () => {
      if (
        document.activeElement &&
        document.activeElement.tagName === "INPUT" &&
        document.activeElement.type === "number"
      ) {
        document.activeElement.blur();
      }
    };
    window.addEventListener("wheel", handleWheel, { passive: true });
    return () => window.removeEventListener("wheel", handleWheel);
  }, []);

  return (
    <ThemeProvider>
      <AuthProvider>
        <KTUProvider>
          <NotificationPermissionModal />
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path={"/"} element={<Login />} />
              <Route path={"/internship-register"} element={<KTURegister />} />
              <Route path={"/verify-certificate/:certificateId"} element={<VerifyCertificate />} />
              <Route
                path="/superadmin"
                element={
                  <PrivateRoute roles={["superAdmin"]}>
                    <Superadmin />
                  </PrivateRoute>
                }
              />
              <Route
                path="/dashboard"
                element={
                  <PrivateRoute roles={["superAdmin", "admin"]}>
                    <Dashboard />
                  </PrivateRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <PrivateRoute roles={["admin"]}>
                    <Admin />
                  </PrivateRoute>
                }
              />
              <Route
                path="/admindash"
                element={
                  <PrivateRoute roles={["admin"]}>
                    <Admindash />
                  </PrivateRoute>
                }
              />
              <Route
                path="/adminstudent"
                element={
                  <PrivateRoute roles={["admin", "superAdmin", "teamlead", "staff", "administrative"]}>
                    <Adminstudent />
                  </PrivateRoute>
                }
              />
              <Route
                path="/student-details"
                element={
                  <PrivateRoute roles={["admin", "superAdmin", "teamlead", "staff", "administrative"]}>
                    <StudentDetails />
                  </PrivateRoute>
                }
              />  
              <Route
                path="/settings"
                element={
                  <PrivateRoute roles={["admin", "superAdmin"]}>
                    <Settings />
                  </PrivateRoute>
                }
              />
              <Route path={"/staff"} element={<PrivateRoute roles={["staff"]}><Staff /></PrivateRoute>} />
              <Route
                path="/staffdash"
                element={
                  <PrivateRoute roles={["staff"]}>
                    <Staffdash />
                  </PrivateRoute>
                }
              />
              <Route path={"/superadminviewstaff"} element={
                <PrivateRoute roles={["superAdmin"]}>
                  <ViewStaff />
                </PrivateRoute>
              } />
              <Route
                path="/admin/staff/staffreg"
                element={
                  <PrivateRoute roles={["admin", "superAdmin"]}>
                    <StaffRegistration />
                  </PrivateRoute>
                }
              />
              <Route path={'/teamlead'} element={<PrivateRoute roles={["teamlead"]}><TLhomePage /></PrivateRoute>} />
              <Route path={'/administrative'} element={<PrivateRoute roles={["administrative"]}><Administrative /></PrivateRoute>} />
              <Route
                path="/certificate"
                element={
                  <PrivateRoute roles={["admin", "superAdmin"]}>
                    <CertificateGeneration />
                  </PrivateRoute>
                }
              />
              <Route path="/admin/ktu-registrations" element={<PrivateRoute roles={["admin", "superAdmin"]}><KTURegistrations /></PrivateRoute>} />
              <Route path="/client-details" element={<PrivateRoute roles={["admin", "superAdmin", "teamlead", "staff", "administrative"]}><ClientDetails /></PrivateRoute>} />
              <Route path="/expenses" element={<PrivateRoute roles={["admin", "superAdmin", "administrative"]}><ExpenseTracker /></PrivateRoute>} />
            </Routes>
          </Suspense>
        </KTUProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
