import React, { useState } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Badge,
  ProgressBar,
  Navbar,
  Nav,
  Form,
  InputGroup,
  Dropdown,
  Offcanvas,
} from "react-bootstrap";
import Dashboard from "./Dashboard";
import AdminStaff from "../admin/AdminStaff";
import ViewStaff from "./ViewStaff";
import Adminstudent from "../admin/Adminstudent";
import PaymentView from "../admin/ViewPayment";
import SuperadminStudent from "./SuperadminStudent";
// import StaffRegistration from "../StaffRegistration";
import { useAuth } from "../../context/AuthContext"; 
import SuperadminTasks from "./SuperadminTasks";
import SuperAdminProfile from "./SuperAdminProfile";
import KTUInternshipList from "../admin/KTUInternshipList";
import ThemeToggle from "../ThemeToggle";
import SuperadminEditLogs from "./SuperadminEditLogs";
import DatabaseBackup from "./DatabaseBackup";
import NotificationDropdown from "../NotificationDropdown";
import ClientList from "../admin/ClientList";
import CalendarView from "../CalendarView";
import BirthdayGreeting from "../BirthdayGreeting";
import ExpenseTracker from "../admin/ExpenseTracker";
import IncomeExpenseManager from "../admin/IncomeExpenseManager";
import CreditManager from "../admin/CreditManager";

function Superadmin() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activePage, setActivePage] = useState(() => {
    return localStorage.getItem("superadminActivePage") || "dashboard";
  });
const { auth, logout } = useAuth()
  const renderPage = () => {
    const userData = auth.user;
    switch (activePage) {
      case "dashboard":
        return <Dashboard />;
      case "staffs": return <ViewStaff/>
      case "students": return <SuperadminStudent userData={userData} />
      case "ktuinternship": return <KTUInternshipList/>
      case "finance": return <IncomeExpenseManager userData={userData} initialTab="cashflow"/>
      case "payment": return <IncomeExpenseManager userData={userData} initialTab="income"/>
      case "expenses": return <IncomeExpenseManager userData={userData} initialTab="expenses"/>
      case "credits": return <CreditManager userData={userData}/>
      case "edit-logs": return <SuperadminEditLogs/>
      case "backups": return <DatabaseBackup />
      case "clients": return <ClientList/>
      case "calendar": return <CalendarView role={userData?.role} />
        // case "settings":
      case "tasks":
        return <SuperadminTasks userData={userData}/>
      case "profile":
        return <SuperAdminProfile userData={auth.user} />;
      case "reports":
        return (
          <Container fluid>
            <Row className="mb-4">
              <Col>
                <h2 className="text-white text-capitalize">
                  {activePage} Page
                </h2>
                <p className="text-light">This page is under construction</p>
              </Col>
            </Row>
          </Container>
        );
      default:
        return <Dashboard />;
    }
  };
const handleLogout = async () => {
  // ✅ Optional: Add confirmation dialog
  if (window.confirm('Are you sure you want to logout?')) {
    try {
      console.log('🚪 Logging out...');
      await logout();
      localStorage.removeItem("superadminActivePage");
    } catch (error) {
      console.error('Logout error:', error);
    }
  }
};
  // Function to handle navigation clicks
  const handleNavigation = (pageName) => {
    const pageKey = pageName.toLowerCase();
    setActivePage(pageKey);
    localStorage.setItem("superadminActivePage", pageKey);
    // Close sidebar on mobile after selection
    if (window.innerWidth < 992) {
      setSidebarOpen(false);
    }
  };

  // Menu items configuration
  const menuItems = [
    { key: "dashboard", label: "Dashboard", icon: "speedometer2" },
    { key: "staffs", label: "Staffs", icon: "people" },
    { key: "students", label: "Students", icon: "people" },
    { key: "ktuinternship", label: " Internships", icon: "mortarboard" },
    { key: "clients", label: "Clients", icon: "building" },
    { key: "tasks", label: "Tasks", icon: "check-square" },
    { key: "finance", label: "Income & Expenses", icon: "wallet2" },
    { key: "credits", label: "Liability Ledger", icon: "cash-stack" },
    { key: "calendar", label: "Calendar", icon: "calendar3" },
    { key: "edit-logs", label: "Edit Logs", icon: "journal-text" },
    { key: "backups", label: "DB Backup", icon: "cloud-arrow-down" },
    { key: "profile", label: "Profile", icon: "person" },
    // { key: "reports", label: "Reports", icon: "graph-up" },
    // { key: "settings", label: "Settings", icon: "gear" },
  ];

 return (
  <>
    <style>{`
      /* super Admin Sidebar - Responsive */
      @media (max-width: 991.98px) {
        .offcanvas-lg {
          height: 100vh;
          max-height: 100vh;
          overflow-y: auto;
        }
      }

      @media (max-width: 575.98px) {
        .sidebar-link {
          margin-bottom: 4px;
        }

        .sidebar-link .nav-link {
          padding: 8px 12px !important;
          font-size: 14px;
        }
      }
    `}</style>

    <div className="d-flex" 
    style={{
        height: "100vh",
        maxHeight: "100vh",
        width: "100%",
        overflow: "hidden",
        fontFamily: "'Inter', sans-serif",
        background: "var(--bg-gradient)",
        color: "var(--text-primary)"
      }}
    >
      <BirthdayGreeting userData={auth?.user} />
      {/* Sidebar */}
      <Offcanvas
        show={sidebarOpen}
        onHide={() => setSidebarOpen(false)}
        responsive="lg"
        style={{
          width: "var(--sidebar-width, 230px)", minWidth: "var(--sidebar-width, 230px)", maxWidth: "var(--sidebar-width, 230px)",
          flexShrink: 0,
          background: "var(--sidebar-bg)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
          borderRight: "1px solid var(--sidebar-border)",
          zIndex: 1045,
        }}
      >
        <div className="p-3 admin-dash d-flex justify-content-between align-items-center">
          <h4 className="mb-0 fw-bolder fs-5">Super Admin</h4>
          <button
            className="buttons d-lg-none p-2 text-white"
            style={{ background: "none", border: "none" }}
            onClick={() => setSidebarOpen(false)}
          >
            <i className="bi bi-x-lg"></i>
          </button>
        </div>

        <Nav className="flex-column px-2 py-3">
          {menuItems.map((item) => (
            <div key={item.key} className="sidebar-link mb-2">
              <Nav.Link
                href="#"
                className={`text-white d-flex align-items-center gap-2 py-2 px-3 rounded ${
                  activePage === item.key ? "active-nav-link" : ""
                }`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavigation(item.key);
                }}
              >
                <i className={`bi bi-${item.icon}`}></i>
                {item.label}
              </Nav.Link>
            </div>
          ))}
          <div className="mt-4 pt-3 border-top border-secondary">
            <div className="sidebar-link">
              <Nav.Link
                href="#"
                className="text-white d-flex align-items-center gap-2 py-2 px-3 rounded"
                onClick={handleLogout}
              >
                <i className="bi bi-box-arrow-right me-2"></i>
                Logout
              </Nav.Link>
            </div>
          </div>
        </Nav>
      </Offcanvas>

      {/* Main Content */}
      <div
        className="flex-grow-1 d-flex flex-column"
        style={{ height: "100vh", minWidth: 0, overflow: "hidden" }}
      >
        {/* Navbar */}
        <Navbar
          style={{
            flexShrink: 0,
            background: "var(--nav-bg)",
            backdropFilter: "blur(20px)",
            borderBottom: "1px solid var(--nav-border)",
            position: "relative",
            zIndex: 1030,
            overflow: "visible",
          }}
        >
          <Container fluid>
            {/* Mobile Header Nav */}
            <div className="d-flex align-items-center justify-content-between w-100 d-lg-none">
              <div className="d-flex align-items-center">
                <button
                  className="buttons2 me-3"
                  style={{ background: "none", border: "none" }}
                  onClick={() => setSidebarOpen(!sidebarOpen)}
                >
                  <i className="bi bi-list" style={{ fontSize: "1.5rem", color: "var(--text-primary)" }}></i>
                </button>
                <Navbar.Brand href="#" style={{ color: "var(--text-primary)" }}>
                  <h5 className="mb-0 text-capitalize">{activePage}</h5>
                </Navbar.Brand>
              </div>
              <div className="d-flex align-items-center gap-2">
                <NotificationDropdown onNavigate={handleNavigation} />
                <ThemeToggle />
              </div>
            </div>

            {/* Desktop Navigation Items */}
            <div className="d-none d-lg-flex align-items-center ms-auto">
              <NotificationDropdown onNavigate={handleNavigation} className="me-2" />
              <ThemeToggle className="me-3" />
              <Dropdown align="end">
                <Dropdown.Toggle
                  variant="outline-light"
                  id="dropdown-user"
                  className="d-flex align-items-center ms-2"
                >
                  <span className="me-2" style={{fontWeight:'600'}}>{auth.user.name?.charAt(0).toUpperCase()}</span>
                  <span>{auth.user.name}</span>
                </Dropdown.Toggle>

                <Dropdown.Menu className="custom-dropdown">
                  <Dropdown.Item
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavigation("profile");
                    }}
                    className="text-dark"
                  >
                    <i className="bi bi-person me-2"></i>
                    Profile
                  </Dropdown.Item>
                  {/* <Dropdown.Item
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavigation("settings");
                    }}
                    className="text-dark"
                  >
                    <i className="bi bi-gear me-2"></i>
                    Settings
                  </Dropdown.Item> */}
                  <Dropdown.Divider />
                  <Dropdown.Item href="#logout" className="text-dark" onClick={handleLogout}>
                    <i className="bi bi-box-arrow-right me-2"></i>
                    Sign Out
                  </Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown>
            </div>
          </Container>
        </Navbar>

        {/* Page Content with Scroll - This area changes dynamically */}
        <div
          className="flex-grow-1 p-2 p-md-3"
          style={{
            overflowY: "auto",
            overflowX: "hidden",
            minHeight: 0,
            width: "100%"
          }}
        >
          {renderPage()}
        </div>
      </div>
    </div>
    </>
  );
}

export default Superadmin;
