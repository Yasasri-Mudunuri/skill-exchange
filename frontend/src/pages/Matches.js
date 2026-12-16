import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import { getSuggestions } from "../api/match";
import { sendRequest } from "../api/connections";

function SkillChips({ skills, tone }) {
  return (
    <div className="skill-chips">
      {skills.map((s, i) => (
        <span key={i} className={`skill-chip skill-chip-static chip-${tone}`}>
          {s.skillName} <em>{s.level}</em>
        </span>
      ))}
    </div>
  );
}

function ConnectionAction({ connection, sending, onSend }) {
  if (!connection) {
    return (
      <button type="button" className="btn-connect" onClick={onSend} disabled={sending}>
        {sending ? "Sending..." : "Send request"}
      </button>
    );
  }
  if (connection.status === "accepted") {
    return <span className="status-note status-ok">Connected</span>;
  }
  if (connection.status === "pending" && connection.direction === "sent") {
    return <span className="status-note">Request sent</span>;
  }
  if (connection.status === "pending" && connection.direction === "received") {
    return (
      <Link to="/connections" className="status-note status-link">
        Wants to connect. Reply in Connections
      </Link>
    );
  }
  return <span className="status-note">Request declined</span>;
}

function Matches() {
  const navigate = useNavigate();
  const [matches, setMatches] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [sendingId, setSendingId] = useState(null);

  useEffect(() => {
    const loadMatches = async () => {
      try {
        const data = await getSuggestions();
        setMatches(data);
      } catch (err) {
        if (err.response?.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          navigate("/login");
        } else {
          setError("Could not load matches. Check that the backend is running.");
        }
      } finally {
        setLoading(false);
      }
    };

    loadMatches();
  }, [navigate]);

  const handleSend = async (userId) => {
    setError("");
    setSendingId(userId);
    try {
      await sendRequest(userId);
      setMatches((prev) =>
        prev.map((m) =>
          m.user.id === userId
            ? { ...m, connection: { status: "pending", direction: "sent" } }
            : m
        )
      );
    } catch (err) {
      setError(err.response?.data?.message || "Could not send the request. Please try again.");
    } finally {
      setSendingId(null);
    }
  };

  const directCount = matches.filter((m) => m.matchType === "direct").length;

  return (
    <div className="app-shell">
      <Navbar />

      <main className="page-container">
        <h1 className="page-title">Your matches</h1>
        <p className="page-sub">
          People whose skills fit what you teach and what you want to learn.
          {!loading && matches.length > 0 && (
            <> {directCount} of {matches.length} can swap skills with you both ways.</>
          )}
        </p>

        {loading && <p className="profile-loading">Finding your matches...</p>}
        {error && <div className="msg-error">{error}</div>}

        {!loading && matches.length === 0 && !error && (
          <div className="panel empty-panel">
            <h3>No matches yet</h3>
            <p className="panel-sub">
              Add skills you can teach and skills you want to learn. Matches show up
              as soon as someone else's skills fit yours.
            </p>
            <Link to="/profile" className="panel-link">Update your skills</Link>
          </div>
        )}

        <div className="match-list">
          {matches.map((m) => (
            <article className="match-card" key={m.user.id}>
              <div className="match-head">
                <div className="avatar avatar-md">
                  {m.user.name ? m.user.name.charAt(0).toUpperCase() : "U"}
                </div>
                <div className="match-who">
                  <h3>
                    <Link to={`/users/${m.user.id}`} className="name-link">{m.user.name}</Link>
                  </h3>
                  <p>
                    {m.user.location || "Location not set"}
                    {m.sameLocation && " · Same place as you"}
                  </p>
                  <p className="match-rating">
                    {m.user.totalReviews > 0
                      ? `★ ${m.user.rating} (${m.user.totalReviews} ${m.user.totalReviews === 1 ? "review" : "reviews"})`
                      : "No reviews yet"}
                  </p>
                </div>
                <span className={`match-badge badge-${m.matchType}`}>
                  {m.matchType === "direct" ? "Two-way swap" : "One-way match"}
                </span>
              </div>

              {m.user.bio && <p className="match-bio">{m.user.bio}</p>}

              <div className="match-skills">
                {m.canTeachMe.length > 0 && (
                  <div>
                    <p className="match-label">Can teach you</p>
                    <SkillChips skills={m.canTeachMe} tone="teach" />
                  </div>
                )}
                {m.wantsFromMe.length > 0 && (
                  <div>
                    <p className="match-label">Wants to learn from you</p>
                    <SkillChips skills={m.wantsFromMe} tone="learn" />
                  </div>
                )}
              </div>

              <div className="match-actions">
                <Link to={`/users/${m.user.id}`} className="view-profile-link">View profile</Link>
                <ConnectionAction
                  connection={m.connection}
                  sending={sendingId === m.user.id}
                  onSend={() => handleSend(m.user.id)}
                />
              </div>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}

export default Matches;