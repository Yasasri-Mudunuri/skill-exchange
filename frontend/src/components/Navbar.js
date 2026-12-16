import React, { useEffect, useState } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";

function Navbar() {
  const navigate = useNavigate();
  const [showConfirm, setShowConfirm] = useState(false);

  // Esc నొక్కితే popup మూసుకుంటుంది
  useEffect(() => {
    if (!showConfirm) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setShowConfirm(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showConfirm]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/");
  };

  return (
    <>
      <header className="app-nav">
        <div className="app-nav-inner">
          <Link to="/dashboard" className="brand">Skill Exchange</Link>

          <div className="app-nav-right">
            <nav className="app-nav-links">
              <NavLink to="/dashboard" className={({ isActive }) => (isActive ? "active" : "")}>
                Dashboard
              </NavLink>
              <NavLink to="/explore" className={({ isActive }) => (isActive ? "active" : "")}>
                Explore
              </NavLink>
              <NavLink to="/matches" className={({ isActive }) => (isActive ? "active" : "")}>
                Matches
              </NavLink>
              <NavLink to="/connections" className={({ isActive }) => (isActive ? "active" : "")}>
                Connections
              </NavLink>
              <NavLink to="/sessions" className={({ isActive }) => (isActive ? "active" : "")}>
                Sessions
              </NavLink>
              <NavLink to="/profile" className={({ isActive }) => (isActive ? "active" : "")}>
                My profile
              </NavLink>
            </nav>

            <button
              type="button"
              className="nav-logout"
              onClick={() => setShowConfirm(true)}
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {showConfirm && (
        <div className="modal-backdrop" onClick={() => setShowConfirm(false)}>
          <div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="logout-title">Logout</h3>
            <p>Are you sure you want to logout?</p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn-cancel"
                onClick={() => setShowConfirm(false)}
                autoFocus
              >
                Cancel
              </button>
              <button type="button" className="btn-danger" onClick={handleLogout}>
                Yes, logout
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Navbar;