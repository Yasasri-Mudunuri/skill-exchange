import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import { getMyProfile } from "../api/user";

function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const data = await getMyProfile();
        setUser(data);
      } catch (err) {
        if (err.response?.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          navigate("/login");
        } else {
          setError("Could not load your dashboard. Check that the backend is running.");
        }
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [navigate]);

  const offered = (user && user.skillsOffered) || [];
  const wanted = (user && user.skillsWanted) || [];

  const checklist = [
    { label: "Add your location", done: Boolean(user && user.location) },
    { label: "Write a short bio", done: Boolean(user && user.bio) },
    { label: "Add a skill you can teach", done: offered.length > 0 },
    { label: "Add a skill you want to learn", done: wanted.length > 0 },
  ];
  const doneCount = checklist.filter((item) => item.done).length;
  const percent = Math.round((doneCount / checklist.length) * 100);
  const firstName = user && user.name ? user.name.split(" ")[0] : "";

  return (
    <div className="app-shell">
      <Navbar />

      <main className="page-container">
        {loading && <p className="profile-loading">Loading your dashboard...</p>}
        {error && <div className="msg-error">{error}</div>}

        {!loading && user && (
          <>
            <section className="welcome-banner">
              <div>
                <h1>Welcome back, {firstName}</h1>
                <p>
                  {percent === 100
                    ? "Your profile is complete. People nearby can now see what you teach and what you want to learn."
                    : "Finish your profile so people nearby know what you can teach and what you want to learn."}
                </p>
                {percent < 100 && (
                  <Link to="/profile" className="banner-btn">Complete your profile</Link>
                )}
              </div>

              <div className="strength">
                <div className="strength-label">
                  <span>Profile strength</span>
                  <strong>{percent}%</strong>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${percent}%` }} />
                </div>
                <ul className="checklist">
                  {checklist.map((item) => (
                    <li key={item.label} className={item.done ? "done" : ""}>
                      <span className="check-dot">{item.done ? "✓" : ""}</span>
                      {item.label}
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            <section className="dash-grid">
              <div className="panel">
                <h3>Skills you can teach</h3>
                <p className="panel-sub">Others will see these when looking for a teacher.</p>
                <div className="skill-chips">
                  {offered.length === 0 && <span className="skill-empty">Nothing added yet</span>}
                  {offered.map((s, i) => (
                    <span key={i} className="skill-chip skill-chip-static chip-teach">
                      {s.skillName} <em>{s.level}</em>
                    </span>
                  ))}
                </div>
                <Link to="/profile" className="panel-link">Edit skills</Link>
              </div>

              <div className="panel">
                <h3>Skills you want to learn</h3>
                <p className="panel-sub">We will use these to find people who can teach you.</p>
                <div className="skill-chips">
                  {wanted.length === 0 && <span className="skill-empty">Nothing added yet</span>}
                  {wanted.map((s, i) => (
                    <span key={i} className="skill-chip skill-chip-static chip-learn">
                      {s.skillName} <em>{s.level}</em>
                    </span>
                  ))}
                </div>
                <Link to="/profile" className="panel-link">Edit skills</Link>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default Dashboard;