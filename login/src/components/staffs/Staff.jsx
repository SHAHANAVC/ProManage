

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
} from "react-bootstrap";
import Staffdash from "./Staffdash";
import { useAuth } from "../../context/AuthContext";
import StaffProfile from "./StaffProfile";
import { useNavigate } from "react-router-dom";
import StaffTasks from "./StaffTasks";
import StaffViewTasks from "./StaffTasks";
import StaffProjects from "./StaffProjects";
import ThemeToggle from "../ThemeToggle";


function Staff() {
  const [activePage, setActivePage] = useState("dashboard");
    const { auth, logout } = useAuth();
    const userData = auth.user;
//   const userName = userData?.name || 'staff';
// console.log(userData,userName);
// const navigate = useNavigate()
const navigate = useNavigate();

  
  const handleLogout = async () => {
    await logout();
  };

  const renderPage = () => {
    switch (activePage) {
      case "dashboard":
        return <Staffdash staffData={userData}/>;
      case "profile":
        return <StaffProfile staffData={userData}/>;
        case "tasks": 
          return <StaffViewTasks userData={userData}/>
      // case "clients":
      // case "reports":
      case "projects":
          return <StaffProjects userData={userData} />

      case "calendar":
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
        return <Staffdash />;
    }
  };

  // Function to handle navigation clicks
  const handleNavigation = (pageName) => {
    const pageKey = pageName.toLowerCase();
    setActivePage(pageKey);
  };

  // Menu items configuration for dropdown
  const menuItems = [
    { key: "dashboard", label: "Dashboard", icon: "speedometer2" },
    // { key: "clients", label: "Clients", icon: "people" },
    { key: "projects", label: "Projects", icon: "folder" },
    { key: "tasks", label: "Tasks", icon: "check-square" },
    { key: "calendar", label: "Calendar", icon: "calendar" },
    // { key: "reports", label: "Reports", icon: "graph-up" },
    { key: "profile", label: "Profile", icon: "person" },
  ];

  const getActiveItem = () => {
    return menuItems.find(item => item.key === activePage) || menuItems[0];
  };

  const activeItem = getActiveItem();

  return (
    <div
      className="d-flex flex-column"
      style={{
        minHeight: "100vh",
        fontFamily: "'Inter', sans-serif",
        background: "var(--bg-gradient)",
        color: "var(--text-primary)",
        overflowX: "hidden"
      }}
    >
      {/* Navbar */}
      <Navbar
        expand="lg"
        style={{
          background: "var(--nav-bg)",
          backdropFilter: "blur(20px)",
          borderBottom: "1px solid var(--nav-border)",
          position: "relative",
          zIndex: 1080,
        }}
      >
        <Container fluid className="px-2 px-sm-3">
          {/* Brand */}
          <Navbar.Brand href="#" className="text-white">
            <h4 className="mb-0 fw-bolder d-none d-sm-block">Staff Panel</h4>
            <h5 className="mb-0 fw-bolder d-sm-none">Staff</h5>
          </Navbar.Brand>

          {/* Mobile Header elements (ThemeToggle + Burger menu) */}
          <div className="d-flex align-items-center ms-auto d-lg-none">
            <ThemeToggle className="me-2" />
            <Navbar.Toggle 
              aria-controls="staff-navbar"
              className="border-0"
              style={{
                background: "rgba(255, 255, 255, 0.1)",
                color: "white"
              }}
            >
              <i className="bi bi-list"></i>
            </Navbar.Toggle>
          </div>

          {/* Navbar Collapse - Contains both desktop and mobile content */}
          <Navbar.Collapse id="staff-navbar">
            {/* Navigation and User Dropdowns */}
            <Nav className="ms-lg-auto d-flex flex-column flex-lg-row align-items-stretch align-items-lg-center gap-2 gap-lg-3">
              <ThemeToggle className="d-none d-lg-flex" />
              {/* Navigation Dropdown */}
              <Dropdown>
                <Dropdown.Toggle
                  variant="outline-light"
                  id="navigation-dropdown"
                  className="d-flex align-items-center gap-2 px-3 py-2 border-0"
                  style={{
                    background: "rgba(255, 255, 255, 0.1)",
                    minWidth: "180px",
                    justifyContent: "space-between"
                  }}
                >
                  <span className="d-flex align-items-center gap-2">
                    <i className={`bi bi-${activeItem.icon}`}></i>
                    {activeItem.label}
                  </span>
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
                  {menuItems.map((item) => (
                    <Dropdown.Item
                      key={item.key}
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        handleNavigation(item.key);
                        // Close navbar on mobile after selection
                        if (window.innerWidth < 992) {
                          document.querySelector('.navbar-toggler').click();
                        }
                      }}
                      className={`d-flex align-items-center gap-2 py-2 ${
                        activePage === item.key ? "active-dropdown-item" : "text-dark"
                      }`}
                      style={{
                        background: activePage === item.key ? "rgba(0, 123, 255, 0.1)" : "transparent"
                      }}
                    >
                      <i className={`bi bi-${item.icon}`}></i>
                      {item.label}
                      {activePage === item.key && (
                        <i className="bi bi-check2 ms-auto text-primary"></i>
                      )}
                    </Dropdown.Item>
                  ))}
                </Dropdown.Menu>
              </Dropdown>

              {/* User Dropdown */}
              <Dropdown align="end">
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
                  {userData.name?.charAt(0).toUpperCase() || 'A'}
                </div>
                  <span className="d-none d-lg-inline">{userData.name}</span>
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
                  {userData.name?.charAt(0) || 'A'}
                </div>
                      <div>
                        <div className="fw-bold">{userData.name}</div>
                        <small className="text-muted">{userData.email}</small>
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
                  <Dropdown.Item  className="text-dark d-flex align-items-center"onClick={(e) => { e.preventDefault(); handleNavigation("profile"); }}>
                    <i className="bi bi-person me-2"></i>
                    Profile
                  </Dropdown.Item>
                  {/* <Dropdown.Item href="#help" className="text-dark d-flex align-items-center">
                    <i className="bi bi-question-circle me-2"></i>
                    Help & Support
                  </Dropdown.Item> */}
                  <Dropdown.Divider />
                  {/* <Dropdown.Item href="#logout" className="text-dark d-flex align-items-center" onClick={handleLogout}>
                    <i className="bi bi-box-arrow-right me-2"></i>
                    Sign Out
                  </Dropdown.Item> */}
                  <Dropdown.Item
  as="button"
  className="text-dark d-flex align-items-center"
  onClick={handleLogout}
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
      <div
        className="flex-grow-1 p-2 p-sm-3"
        style={{
          overflowY: "auto",
        }}
      >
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