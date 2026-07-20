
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
        return <Adminstudent/>;
      case "staffs": 
        return <AdminStaff/>;
      case "payment":
        return <PaymentView staffData={userData}/>;
      case "tasks": 
        return <AdminTasks userData={userData}/>
      case "mytasks":
        return <ViewTasks userData={userData}/>
      case "certificate":
        return <CertificateGeneration/>
      case "ktuinternship":
        return <KTUInternshipList />;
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
    await logout();
    localStorage.removeItem("adminActivePage");
  };

  const menuItems = [
    { key: "dashboard", label: "Dashboard", icon: "speedometer2" },
    { key: "mytasks", label: "My Tasks", icon: "clipboard-check" },
    { key: "adminstudent", label: "Student", icon: "people" },
    { key: "staffs", label: "Staffs", icon: "people" },
    { key: "payment", label: "Payment", icon: "credit-card" }, 
    { key: "tasks", label: "Tasks", icon: "check-square" },
    { key: "ktuinternship", label: " Internships", icon: "mortarboard" },
    { key: "settings", label: "Profile", icon: "person" },
    { key: "certificate", label: "Certificate", icon: "person" },

  ];

  return (
    <div className="d-flex" style={{
      minHeight: "100vh",
      fontFamily: "'Inter', sans-serif",
      background: "var(--bg-gradient)",
      color: "var(--text-primary)"
    }}>
      {/* Sidebar */}
      <div className={`d-lg-block ${sidebarOpen ? "d-block" : "d-none"}`} style={{
        width: "300px",
        position: sidebarOpen ? "fixed" : "static",
        height: sidebarOpen ? "100vh" : "auto",
        background: "var(--sidebar-bg)",
        backdropFilter: "blur(20px)",
        borderRight: "1px solid var(--sidebar-border)",
        zIndex: 1000,
      }}>
        <div className="p-3 admin-dash d-flex justify-content-between align-items-center">
          <h3 className="mb-0 fw-bolder">Admin Panel</h3>
          <button className="buttons d-lg-none p-2" style={{ background: "none", border: "none" }} onClick={() => setSidebarOpen(false)}>
            <i className="bi bi-x-lg"></i>
          </button>
        </div>

        <Nav className="flex-column p-3">
          {menuItems.map((item) => (
            <div key={item.key} className="sidebar-link mb-2">
              <Nav.Link href="#" className={`text-white d-flex align-items-center gap-2 py-2 px-3 rounded ${activePage === item.key ? "active-nav-link" : ""}`} onClick={(e) => { e.preventDefault(); handleNavigation(item.key); }} >
                <i className={`bi bi-${item.icon}`}></i>
                {item.label}
              </Nav.Link>
            </div>
          ))}
          <div className="mt-4 pt-3 border-top border-secondary">
            <div className="sidebar-link">
              <Nav.Link href="#" className="text-white d-flex align-items-center gap-2 py-2 px-3 rounded" onClick={handleLogout}>
                <i className="bi bi-box-arrow-right me-2"></i>
                Logout
              </Nav.Link>
            </div>
          </div>
        </Nav>
      </div>

      {/* Main Content */}
      <div className="flex-grow-1 d-flex flex-column" style={{ marginLeft: sidebarOpen ? "300px" : "0" }}>
        <Navbar style={{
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
              <ThemeToggle />
            </div>

            <Form className="d-none d-lg-flex me-auto">
              <InputGroup style={{ width: "300px" }}>
                <Form.Control type="search" placeholder="Search..." className="search-input" />
                <Button variant="outline-secondary" style={{ border: "1px solid var(--card-border)" }}>
                  <i className="bi bi-search"></i>
                </Button>
              </InputGroup>
            </Form>

            <div className="d-none d-lg-flex align-items-center">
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

        <div className="flex-grow-1 p-3" style={{ overflowY: "auto", maxHeight: "calc(100vh - 76px)" }}>
          {renderPage()}
        </div>
      </div>
    </div>
  );
}

export default Admin;