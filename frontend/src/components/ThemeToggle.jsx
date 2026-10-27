import React from "react";
import { useTheme } from "../context/ThemeContext";

const ThemeToggle = ({ className = "" }) => {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className={`btn d-flex align-items-center justify-content-center theme-toggle-btn ${className}`}
      title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
      aria-label="Toggle Theme"
      style={{
        width: "40px",
        height: "40px",
        borderRadius: "50%",
        border: "1px solid var(--card-border)",
        background: "var(--card-bg)",
        color: "var(--text-primary)",
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
        transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
        padding: 0,
        boxShadow: "0 4px 12px rgba(0, 0, 0, 0.1)",
      }}
    >
      <span className="theme-toggle-icon-wrapper" style={{ position: "relative", width: "20px", height: "20px" }}>
        <i
          className="bi bi-sun-fill"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            fontSize: "1.2rem",
            transform: theme === "light" ? "scale(1) rotate(0)" : "scale(0) rotate(-90deg)",
            opacity: theme === "light" ? 1 : 0,
            transition: "all 0.5s cubic-bezier(0.4, 0, 0.2, 1)",
            color: "#f39c12",
          }}
        ></i>
        <i
          className="bi bi-moon-stars-fill"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            fontSize: "1.2rem",
            transform: theme === "dark" ? "scale(1) rotate(0)" : "scale(0) rotate(90deg)",
            opacity: theme === "dark" ? 1 : 0,
            transition: "all 0.5s cubic-bezier(0.4, 0, 0.2, 1)",
            color: "#f1c40f",
          }}
        ></i>
      </span>
    </button>
  );
};

export default ThemeToggle;
