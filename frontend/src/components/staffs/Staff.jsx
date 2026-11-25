
import React, { useState } from "react";
import {
  Container,
  Navbar,
  Nav,
  Dropdown,
} from "react-bootstrap";
import Staffdash from "./Staffdash";
import { useAuth } from "../../context/AuthContext";
import StaffProfile from "./StaffProfile";
import StaffViewTasks from "./StaffTasks";
import StaffProjects from "./StaffProjects";
import ThemeToggle from "../ThemeToggle";
import NotificationDropdown from "../NotificationDropdown";
import AssignedClients from "./AssignedClients";
import CalendarView from "../CalendarView";
import BirthdayGreeting from "../BirthdayGreeting";

function Staff() {
  const [activePage, setActivePage] = useState("dashboard");
  const [expanded, setExpanded] = useState(false);

  const { auth, logout } = useAuth();
  const userData = auth.user;

  const handleLogout = async () => {
    if (window.confirm("Are you sure you want to logout?")) {
      try {
        await logout();
      } catch (error) {
        console.error("Logout error:", error);
      }
    }
  };

  const renderPage = () => {
    switch (activePage) {
      case "dashboard":
        return <Staffdash staffData={userData} onNavigate={handleNavigation} />;

      case "profile":
        return <StaffProfile staffData={userData} />;

      case "tasks":
        return <StaffViewTasks userData={userData} />;

      case "projects":
        return <StaffProjects userData={userData} categoryFilter="project" />;

      case "internship":
        return <StaffProjects userData={userData} categoryFilter="internship" />;

      case "clients":
        return <AssignedClients userData={userData} />;

      case "calendar":
        return <CalendarView role={userData?.role} />;

      default:
        return <Staffdash staffData={userData} onNavigate={handleNavigation} />;
    }
  };

  // Function to handle navigation clicks
  const handleNavigation = (pageName) => {
    const pageKey = pageName.toLowerCase();
    setActivePage(pageKey);
    setExpanded(false);
  };

  // Menu items configuration
  const menuItems = [
    { key: "dashboard", label: "Dashboard", icon: "speedometer2" },
    { key: "projects", label: "Projects", icon: "folder" },
    { key: "internship", label: "Internship", icon: "mortarboard" },
    { key: "tasks", label: "Tasks", icon: "check-square" },
    { key: "clients", label: "Clients", icon: "building" },
    { key: "calendar", label: "Calendar", icon: "calendar3" },
    { key: "profile", label: "Profile", icon: "person" },
  ];

  return (
    <div
      className="d-flex flex-column"
      style={{
        minHeight: "100vh",
        fontFamily: "'Inter', sans-serif",
        background: "var(--bg-gradient)",
        color: "var(--text-primary)",
      }}
    >
      <BirthdayGreeting userData={userData} />

      <style>{`
        .nav-tab-link {
          cursor: pointer;
          transition: all 0.2s ease;
          color: var(--text-secondary) !important;
          font-weight: 500;
        }

        .nav-tab-link:hover {
          color: #2563eb !important;
          background: rgba(37, 99, 235, 0.04);
        }

        .nav-tab-link.active {
          background: rgba(37, 99, 235, 0.08) !important;
          color: #2563eb !important;
          font-weight: 600;
          border: 1px solid rgba(37, 99, 235, 0.15) !important;
        }

        .custom-dropdown {
          background: rgba(255, 255, 255, 0.95);
          backdrop-filter: blur(20px);
          border: 1px solid rgba(255, 255, 255, 0.2);
        }

        .active-dropdown-item {
          background-color: rgba(0, 123, 255, 0.1) !important;
          color: #007bff !important;
        }

        .dropdown-toggle::after {
          margin-left: 0.5rem;
        }

        @media (max-width: 991.98px) {
          .staff-navbar-collapse {
            max-height: calc(100vh - 75px);
            overflow-y: auto;
            padding-bottom: 12px;
          }

          .staff-nav-links {
            align-items: stretch !important;
          }

          .staff-nav-links .nav-link {
            width: 100%;
          }

          .staff-user-dropdown {
            width: 100%;
          }

          .staff-user-dropdown .dropdown-toggle {
            width: 100%;
            justify-content: flex-start;
          }

          .staff-user-dropdown .dropdown-menu {
            position: static !important;
            transform: none !important;
            width: 100% !important;
            min-width: 0 !important;
            margin-top: 6px !important;
          }
        }
      `}</style>

      {/* Navbar */}
      <Navbar
        expand="lg"
        sticky="top"
        expanded={expanded}
        onToggle={(nextExpanded) => setExpanded(nextExpanded)}
        style={{
          background: "var(--nav-bg)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
          borderBottom: "1px solid var(--nav-border)",
          position: "sticky",
          top: 0,
          zIndex: 1080,
        }}
      >
        <Container fluid className="px-2 px-sm-3">

          {/* Brand */}
          <Navbar.Brand
            href="#"
            className="d-flex align-items-center gap-2"
            style={{ color: "var(--text-primary)" }}
          >
            <h4 className="mb-0 fw-bolder d-none d-sm-block">Staff Panel</h4>
            <h5 className="mb-0 fw-bolder d-sm-none">Staff</h5>
          </Navbar.Brand>

          {/* Mobile Header elements (NotificationDropdown + ThemeToggle + Burger menu) */}
          <div className="d-flex align-items-center ms-auto d-lg-none gap-1">
            <NotificationDropdown onNavigate={handleNavigation} />
            <ThemeToggle className="me-2" />

            <Navbar.Toggle
              aria-controls="staff-navbar"
              className="border-0"
              style={{
                background: "var(--sidebar-active-bg)",
                color: "var(--text-primary)"
              }}
            >
              <i className="bi bi-list"></i>
            </Navbar.Toggle>
          </div>

          {/* Navbar Collapse */}
          <Navbar.Collapse id="staff-navbar" className="staff-navbar-collapse">

            {/* Center: Navigation tab links */}
            <Nav className="me-auto my-3 my-lg-0 gap-1 gap-lg-2 align-items-start staff-nav-links">
              {menuItems.map((item) => {
                const isActive = activePage === item.key;

                return (
                  <Nav.Link
                    key={item.key}
                    onClick={() => handleNavigation(item.key)}
                    className={`nav-tab-link px-3 py-1.5 rounded-pill d-flex align-items-center gap-2 ${isActive ? 'active' : ''}`}
                  >
                    <i className={`bi bi-${item.icon}`}></i>
                    <span>{item.label}</span>
                  </Nav.Link>
                );
              })}
            </Nav>

            {/* Right: User and Theme Options */}
            <Nav className="ms-auto d-flex flex-column flex-lg-row align-items-stretch align-items-lg-start gap-2 gap-lg-3">

              <NotificationDropdown
                onNavigate={handleNavigation}
                className="d-none d-lg-flex"
              />

              <ThemeToggle className="d-none d-lg-flex" />

              {/* User Dropdown */}
              <Dropdown align="end" className="staff-user-dropdown">

                <Dropdown.Toggle
                  variant="outline-light"
                  id="dropdown-user"
                  className="d-flex align-items-center border-0"
                  style={{
                    background: "rgba(255, 255, 255, 0.1)",
                  }}
                >
                  {/* <img
                    src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face"
                    alt="User"
                    className="rounded-circle me-2"
                    style={{
                      width: "32px",
                      height: "32px",
                      objectFit: "cover",
                    }}
                  /> */}

                  <div
                    className="rounded-circle d-flex align-items-center justify-content-center me-3"
                    style={{
                      width: '40px',
                      height: '40px',
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      fontSize: '1.5rem',
                      fontWeight: '600',
                      color: 'white'
                    }}
                  >
                    {userData?.name?.charAt(0).toUpperCase() || 'A'}
                  </div>

                  <span>{userData?.name}</span>
                </Dropdown.Toggle>

                <Dropdown.Menu
                  className="custom-dropdown"
                  style={{
                    background: "rgba(255, 255, 255, 0.95)",
                    backdropFilter: "blur(20px)",
                    border: "1px solid rgba(255, 255, 255, 0.2)",
                    minWidth: "200px"
                  }}
                >
                  <Dropdown.Header>
                    <div className="d-flex align-items-center">

                      {/* <img
                        src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face"
                        alt="User"
                        className="rounded-circle me-2"
                        style={{
                          width: "40px",
                          height: "40px",
                          objectFit: "cover",
                        }}
                      /> */}

                      <div
                        className="rounded-circle d-flex align-items-center justify-content-center me-3"
                        style={{
                          width: '40px',
                          height: '40px',
                          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                          fontSize: '1.5rem',
                          fontWeight: '600',
                          color: 'white'
                        }}
                      >
                        {userData?.name?.charAt(0) || 'A'}
                      </div>

                      <div>
                        <div className="fw-bold">{userData?.name}</div>
                        <small className="text-muted">{userData?.email}</small>
                      </div>
                    </div>
                  </Dropdown.Header>

                  <Dropdown.Divider />

                  {/* <Dropdown.Item
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavigation("settings");
                      if (window.innerWidth < 992) {
                        document.querySelector('.navbar-toggler').click();
                      }
                    }}
                    className="text-dark d-flex align-items-center"
                  >
                    <i className="bi bi-gear me-2"></i>
                    Settings
                  </Dropdown.Item> */}

                  <Dropdown.Item
                    className="text-dark d-flex align-items-center"
                    onClick={() => handleNavigation("profile")}
                  >
                    <i className="bi bi-person me-2"></i>
                    Profile
                  </Dropdown.Item>

                  {/* <Dropdown.Item href="#help" className="text-dark d-flex align-items-center">
                    <i className="bi bi-question-circle me-2"></i>
                    Help & Support
                  </Dropdown.Item> */}

                  <Dropdown.Divider />

                  <Dropdown.Item
                    href="#logout"
                    className="text-dark d-flex align-items-center"
                    onClick={(e) => {
                      e.preventDefault();
                      handleLogout();
                    }}
                  >
                    <i className="bi bi-box-arrow-right me-2"></i>
                    Sign Out
                  </Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown>
            </Nav>
          </Navbar.Collapse>
        </Container>
      </Navbar>

      {/* Page Content */}
      <div className="flex-grow-1 p-2 p-sm-3">
        {renderPage()}
      </div>

      {/* Add some custom CSS */}
      <style jsx>{`
        .custom-dropdown {
          background: rgba(255, 255, 255, 0.95);
          backdrop-filter: blur(20px);
          border: 1px solid rgba(255, 255, 255, 0.2);
        }

        .active-dropdown-item {
          background-color: rgba(0, 123, 255, 0.1) !important;
          color: #007bff !important;
        }

        .dropdown-toggle::after {
          margin-left: 0.5rem;
        }

        /* Ensure dropdowns don't overflow on mobile */
        @media (max-width: 991.98px) {
          .dropdown-menu {
            position: absolute !important;
            width: 100% !important;
          }
        }
      `}</style>
    </div>
  );
}

export default Staff;
