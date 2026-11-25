
import React, { useState, useEffect } from "react";
import {
  Container,
  Row,
  Col,
  Button,
  Navbar,
  Nav,
  Form,
  InputGroup,
  Dropdown,
  Offcanvas,
} from "react-bootstrap";
import Admindash from "./Admindash";
import Adminstudent from "./Adminstudent";
import AdminStaff from "./AdminStaff";
import PaymentView from "./ViewPayment";
import Profile from "./Profile";
import { useAuth } from "../../context/AuthContext";
import AdminTasks from "./AdminTasks";
import ViewTasks from "./ViewTasks";
import CertificateGeneration from './CertificateGeneration'
import KTUInternshipList from './KTUInternshipList';
import ThemeToggle from '../ThemeToggle';
import ClientList from './ClientList';
import CalendarView from '../CalendarView';
import NotificationDropdown from "../NotificationDropdown";
import BirthdayGreeting from '../BirthdayGreeting';
import ExpenseTracker from './ExpenseTracker';
import IncomeExpenseManager from './IncomeExpenseManager';
import CreditManager from './CreditManager';

function Admin() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activePage, setActivePage] = useState(() => {
    return localStorage.getItem("adminActivePage") || "dashboard";
  });
  const { auth, logout } = useAuth();

  // Safe data handling
  const userData = auth.user;
  const userName = userData?.name || 'Admin';
  const userInitial = userName.charAt(0).toUpperCase();

  // Show loading while auth is checking
  if (auth.loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ 
        height: '100vh', 
        background: "linear-gradient(135deg, #0c0c0c 0%, #1a1a1a 50%, #2d2d2d 100%)" 
      }}>
        <div className="text-white text-center">
          <div className="spinner-border text-primary mb-3"></div>
          <p>Loading Admin Panel...</p>
        </div>
      </div>
    );
  }

  // If no user, show message
  if (!auth.user) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ 
        height: '100vh', 
        background: "linear-gradient(135deg, #0c0c0c 0%, #1a1a1a 50%, #2d2d2d 100%)" 
      }}>
        <div className="text-white text-center">
          <h3>Please login to access Admin Panel</h3>
          <Button 
            variant="primary" 
            onClick={() => window.location.href = '/'}
            className="mt-3"
          >
            Go to Login
          </Button>
        </div>
      </div>
    );
  }

  const renderPage = () => {
    switch (activePage) {
      case "dashboard":
        return <Admindash />;
      case "settings":
        return <Profile staffData={userData} />;
      case "adminstudent": 
        return <Adminstudent userData={userData} />;
      case "staffs": 
        return <AdminStaff/>;
      case "finance":
        return <IncomeExpenseManager userData={userData} initialTab="cashflow" />;
      case "payment":
        return <IncomeExpenseManager userData={userData} initialTab="income" />;
      case "expenses":
        return <IncomeExpenseManager userData={userData} initialTab="expenses" />;
      case "credits":
        return <CreditManager userData={userData} />;
      case "tasks": 
        return <AdminTasks userData={userData}/>;
      case "mytasks":
        return <ViewTasks userData={userData}/>;
      case "certificate":
        return <CertificateGeneration/>;
      case "ktuinternship":
        return <KTUInternshipList />;
      case "clients":
        return <ClientList />;
      case "calendar":
        return <CalendarView role={userData?.role} />;
      default:
        return <Admindash />;
    }
  };

  const handleNavigation = (pageName) => {
    const pageKey = pageName.toLowerCase();
    setActivePage(pageKey);
    localStorage.setItem("adminActivePage", pageKey);
    if (window.innerWidth < 992) {
      setSidebarOpen(false);
    }
  };

  const handleLogout = async () => {
    if (window.confirm("Are you sure you want to logout?")) {
      try {
        await logout();
        localStorage.removeItem("adminActivePage");
      } catch (error) {
        console.error("Logout error:", error);
      }
    }
  };

  const menuItems = [
    { key: "dashboard", label: "Dashboard", icon: "speedometer2" },
    { key: "mytasks", label: "My Tasks", icon: "clipboard-check" },
    { key: "adminstudent", label: "Student", icon: "people" },
    { key: "staffs", label: "Staffs", icon: "people" },
    { key: "finance", label: "Income & Expenses", icon: "wallet2" },
    { key: "credits", label: "Liability Ledger", icon: "cash-stack" },
    { key: "tasks", label: "Tasks", icon: "check-square" },
    { key: "ktuinternship", label: " Internships", icon: "mortarboard" },
    { key: "clients", label: "Clients", icon: "building" },
    { key: "calendar", label: "Calendar", icon: "calendar3" },
    { key: "certificate", label: "Certificate", icon: "person" },
    { key: "settings", label: "Profile", icon: "person" },
  ];

  return (
  <>
    <style>{`
      /* Admin Sidebar - Responsive */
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

    <div className="d-flex" style={{
      height: "100vh",
      maxHeight: "100vh",
      overflow: "hidden",
      fontFamily: "'Inter', sans-serif",
      background: "var(--bg-gradient)",
      color: "var(--text-primary)"
    }}>
      <BirthdayGreeting userData={userData} />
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
          borderRight: "1px solid var(--sidebar-border)",
          zIndex: 1045,
        }}
      >
        <div className="p-3 admin-dash d-flex justify-content-between align-items-center">
          <h4 className="mb-0 fw-bolder fs-5">Admin Panel</h4>
          <button className="buttons d-lg-none p-2 text-white" style={{ background: "none", border: "none" }} onClick={() => setSidebarOpen(false)}>
            <i className="bi bi-x-lg"></i>
          </button>
        </div>

        <Nav className="flex-column px-2 py-3">
          {menuItems.map((item) => (
            <div key={item.key} className="sidebar-link mb-1">
              <Nav.Link href="#" className={`text-white d-flex align-items-center gap-2 py-2 px-3 rounded ${activePage === item.key ? "active-nav-link" : ""}`} onClick={(e) => { e.preventDefault(); handleNavigation(item.key); }} >
                <i className={`bi bi-${item.icon}`}></i>
                {item.label}
              </Nav.Link>
            </div>
          ))}
          <div className="mt-2 pt-2 border-top border-secondary">
            <div className="sidebar-link">
              <Nav.Link href="#" className="text-white d-flex align-items-center gap-2 py-2 px-3 rounded" onClick={handleLogout}>
                <i className="bi bi-box-arrow-right me-2"></i>
                Logout
              </Nav.Link>
            </div>
          </div>
        </Nav>
      </Offcanvas>

      {/* Main Content */}
      <div className="flex-grow-1 d-flex flex-column" style={{ height: "100vh", minWidth: 0, overflow: "hidden" }}>
        <Navbar style={{
          flexShrink: 0,
          background: "var(--nav-bg)",
          backdropFilter: "blur(20px)",
          borderBottom: "1px solid var(--nav-border)",
          position: "relative",
          zIndex: 1030,
        }}>
          <Container fluid>
            {/* Mobile Header Nav */}
            <div className="d-flex align-items-center justify-content-between w-100 d-lg-none">
              <div className="d-flex align-items-center">
                <button className="buttons2 me-3" style={{ background: "none", border: "none" }} onClick={() => setSidebarOpen(!sidebarOpen)}>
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



            <div className="d-none d-lg-flex align-items-center ms-auto">
              <NotificationDropdown onNavigate={handleNavigation} className="me-2" />
              <ThemeToggle className="me-3" />
              <Dropdown align="end">
                <Dropdown.Toggle variant="outline-light" id="dropdown-user" className="d-flex align-items-center ms-2">
                  <div className="rounded-circle d-flex align-items-center justify-content-center me-3" style={{ width: '40px', height: '40px', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', fontSize: '1.5rem', fontWeight: '600', color: 'white' }}>
                    {userInitial}
                  </div>
                  <span>{userName}</span>
                </Dropdown.Toggle>
                <Dropdown.Menu className="custom-dropdown">
                  <Dropdown.Item href="#" onClick={(e) => { e.preventDefault(); handleNavigation("settings"); }} className="text-dark">
                    <i className="bi bi-person me-2"></i>Profile
                  </Dropdown.Item>
                  <Dropdown.Divider />
                  <Dropdown.Item onClick={handleLogout} className="text-dark">
                    <i className="bi bi-box-arrow-right me-2"></i>Logout
                  </Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown>
            </div>
          </Container>
        </Navbar>

        <div className="flex-grow-1 p-2 p-md-3" style={{ overflowY: "auto", overflowX: "hidden", minHeight: 0, width: "100%" }}>
          {renderPage()}
        </div>
      </div>
    </div>
    </>
  );
}

export default Admin;