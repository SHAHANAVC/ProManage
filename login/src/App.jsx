
import { useState } from "react";
import "./App.css";
import Login from "./components/Login";
import Admin from "./components/admin/Admin";
import { Route, Routes } from "react-router-dom";
import Superadmin from "./components/superadmin/Superadmin";
import Dashboard from "./components/superadmin/Dashboard";
import Settings from "./components/admin/Settings";
import Admindash from "./components/admin/Admindash";
import Staff from "./components/staffs/Staff";
import Staffdash from "./components/staffs/Staffdash";
import Adminstudent from "./components/admin/Adminstudent";
import StudentDetails from "./components/admin/StudentDetails";
import StaffRegistration from "./components/StaffRegistration";
import ViewStaff from "./components/superadmin/ViewStaff";
import { AuthProvider } from "./context/AuthContext";
import PrivateRoute from "./components/PrivateRoute";
import TLhomePage from "./components/TeamLead/TLhomePage";
import CertificateGeneration from "./components/admin/CertificateGeneration";
import { KTUProvider } from "./context/KTUContext";
import KTURegister from "./pages/KTURegister";
import KTURegistrations from "./pages/admin/KTURegistrations";
import { ThemeProvider } from "./context/ThemeContext";
import Administrative from "./components/administrative/Administrative";
import ClientDetails from "./components/admin/ClientDetails";

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <KTUProvider>
          <Routes>
            <Route path={"/"} element={<Login />}></Route>
            <Route path={"/internship-register"} element={<KTURegister />}></Route>
            <Route
              path="/superadmin"
              element={
                <PrivateRoute roles={["superAdmin"]}>
                  <Superadmin />
                </PrivateRoute>
              }
            />
            {/* <Route path={"/superadmin"} element={<Superadmin />}></Route> */}
            <Route path={"/dashboard"} element={<Dashboard />}></Route>
            <Route
              path="/admin"
              element={
                <PrivateRoute roles={["admin"]}>
                  <Admin />
                </PrivateRoute>
              }
            />
           
            {/* <Route path={"/admin"} element={<Admin />}></Route> */}
            <Route
              path="/admindash"
              element={
                <PrivateRoute roles={["admin"]}>
                  <Admindash />
                </PrivateRoute>
              }
            />
            {/* <Route path={"/admindash"} element={<Admindash/>}></Route> */}
            <Route path={"/adminstudent"} element={<Adminstudent/>}></Route>
            <Route path="/student-details" element={<StudentDetails />} />  
            <Route path={"/settings"} element={<Settings />}></Route>
            <Route path={"/staff"} element={  <PrivateRoute roles={["staff"]}><Staff /></PrivateRoute>}></Route>
             <Route
              path="/staffdash"
              element={
                <PrivateRoute roles={["staff"]}>
                  <Staffdash />
                </PrivateRoute>
              }
            />
            {/* <Route path={"/staffdash"} element={<Staffdash/>}></Route> */}
            <Route path={"/superadminviewstaff"} element={
                <PrivateRoute roles={["superAdmin"]}>
              <ViewStaff/></PrivateRoute>}></Route>
            <Route path={"/admin/staff/staffreg"} element={<StaffRegistration/>}></Route>

              <Route path={'/teamlead'} element={<PrivateRoute roles={["teamlead"]}><TLhomePage/></PrivateRoute>}></Route>
              <Route path={'/administrative'} element={<PrivateRoute roles={["administrative"]}><Administrative/></PrivateRoute>}></Route>
              <Route path="/certificate" element={<CertificateGeneration/>}/>
              <Route path="/admin/ktu-registrations" element={<PrivateRoute roles={["admin", "superAdmin"]}><KTURegistrations/></PrivateRoute>}/>
              <Route path="/client-details" element={<PrivateRoute roles={["admin", "superAdmin"]}><ClientDetails/></PrivateRoute>}/>
          </Routes>
        </KTUProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
