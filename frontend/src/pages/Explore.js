import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import { searchPeople } from "../api/search";
import { sendRequest } from "../api/connections";

const MAX_SKILLS = 10;

function SkillChips({ skills, tone, highlight }) {
  return (
    <div className="skill-chips">
      {skills.map((s, i) => (
        <span
          key={i}
          className={`skill-chip skill-chip-static chip-${tone}${
            highlight && highlight.includes(s.skillName) ? " chip-hit" : ""
          }`}
        >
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

function Explore() {
  const navigate = useNavigate();

  // What the user is typing
  const [type, setType] = useState("teach");
  const [skills, setSkills] = useState([]);
  const [skillInput, setSkillInput] = useState("");
  const [location, setLocation] = useState("");

  // What was actually searched
  const [applied, setApplied] = useState({ type: "teach", skills: [], location: "" });

  const [results, setResults] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [sendingId, setSendingId] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const runSearch = async () => {
      setLoading(true);
      setError("");
      try {
        const data = await searchPeople(applied);
        if (!cancelled) setResults(data);
      } catch (err) {
        if (cancelled) return;
        if (err.response?.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          navigate("/login");
        } else {
          setError("Could not search right now. Check that the backend is running.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    runSearch();
    return () => {
      cancelled = true;
    };
  }, [applied, navigate]);

  // Adds the typed skill as a chip and returns the updated list
  const addSkill = () => {
    const name = skillInput.trim();
    if (!name) return skills;

    const exists = skills.some((s) => s.toLowerCase() === name.toLowerCase());
    if (exists || skills.length >= MAX_SKILLS) {
      setSkillInput("");
      return skills;
    }

    const next = [...skills, name];
    setSkills(next);
    setSkillInput("");
    return next;
  };

  const removeSkill = (name) => {
    setSkills(skills.filter((s) => s !== name));
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const finalSkills = addSkill();
    setApplied({ type, skills: finalSkills, location: location.trim() });
  };

  const changeType = (newType) => {
    setType(newType);
    setApplied({ type: newType, skills, location: location.trim() });
  };

  const handleSend = async (userId) => {
    setError("");
    setSendingId(userId);
    try {
      await sendRequest(userId);
      setResults((prev) =>
        prev.map((r) =>
          r.user.id === userId
            ? { ...r, connection: { status: "pending", direction: "sent" } }
            : r
        )
      );
    } catch (err) {
      setError(err.response?.data?.message || "Could not send the request. Please try again.");
    } finally {
      setSendingId(null);
    }
  };

  const tone = type === "teach" ? "teach" : "learn";
  const summary =
    applied.skills.length > 0
      ? `${applied.type === "teach" ? "Who can teach" : "Who wants to learn"}: ${applied.skills.join(", ")}`
      : applied.type === "teach"
      ? "Everyone who can teach something"
      : "Everyone who wants to learn something";

  return (
    <div className="app-shell">
      <Navbar />

      <main className="page-container">
        <h1 className="page-title">Explore people</h1>
        <p className="page-sub">
          Search for a skill to find who can teach it, or who wants to learn it.
        </p>

        <div className="explore-tabs">
          <button
            type="button"
            className={`explore-tab ${type === "teach" ? "active" : ""}`}
            onClick={() => changeType("teach")}
          >
            People who can teach
          </button>
          <button
            type="button"
            className={`explore-tab ${type === "learn" ? "active" : ""}`}
            onClick={() => changeType("learn")}
          >
            People who want to learn
          </button>
        </div>

        <form className="panel search-panel" onSubmit={handleSearch}>
          <div className="search-row">
            <input
              type="text"
              placeholder="Type a skill and press Enter, e.g. Python"
              value={skillInput}
              maxLength={50}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addSkill();
                }
              }}
            />
            <button type="button" className="btn-small" onClick={addSkill}>
              Add
            </button>
          </div>

          {skills.length > 0 && (
            <div className="search-chips">
              {skills.map((name) => (
                <span key={name} className={`skill-chip chip-${tone}`}>
                  {name}
                  <button type="button" onClick={() => removeSkill(name)} aria-label={`Remove ${name}`}>
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="search-filters">
            <input
              type="text"
              placeholder="Place (optional)"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
            <button type="submit" className="btn-connect">Search</button>
          </div>

          <p className="search-hint">
            Add more than one skill to see people who match the most of them first.
          </p>
        </form>

        {error && <div className="msg-error">{error}</div>}

        {loading && <p className="profile-loading">Searching...</p>}

        {!loading && !error && (
          <p className="result-count">
            {results.length} {results.length === 1 ? "person" : "people"} found. {summary}
            {applied.location ? ` in ${applied.location}` : ""}
          </p>
        )}

        {!loading && !error && results.length === 0 && (
          <div className="panel empty-panel">
            <h3>No one found</h3>
            <p className="panel-sub">
              Try fewer skills, a shorter word (for example "excel" instead of "advanced excel"),
              or remove the place filter.
            </p>
          </div>
        )}

        {!loading && (
          <div className="match-list">
            {results.map((r) => (
              <article className="match-card" key={r.user.id}>
                <div className="match-head">
                  <div className="avatar avatar-md">
                    {r.user.name ? r.user.name.charAt(0).toUpperCase() : "U"}
                  </div>
                  <div className="match-who">
                    <h3>
                      <Link to={`/users/${r.user.id}`} className="name-link">{r.user.name}</Link>
                    </h3>
                    <p>{r.user.location || "Location not set"}</p>
                    <p className="match-rating">
                      {r.user.totalReviews > 0
                        ? `★ ${r.user.rating} (${r.user.totalReviews} ${
                            r.user.totalReviews === 1 ? "review" : "reviews"
                          })`
                        : "No reviews yet"}
                    </p>
                  </div>
                  {applied.skills.length > 1 && (
                    <span className="match-badge badge-direct">
                      {r.matchedTerms} of {applied.skills.length} skills
                    </span>
                  )}
                </div>

                {r.user.bio && <p className="match-bio">{r.user.bio}</p>}

                <div className="match-skills">
                  {r.skillsOffered.length > 0 && (
                    <div>
                      <p className="match-label">Can teach</p>
                      <SkillChips
                        skills={r.skillsOffered}
                        tone="teach"
                        highlight={applied.type === "teach" ? r.matchedSkills : null}
                      />
                    </div>
                  )}
                  {r.skillsWanted.length > 0 && (
                    <div>
                      <p className="match-label">Wants to learn</p>
                      <SkillChips
                        skills={r.skillsWanted}
                        tone="learn"
                        highlight={applied.type === "learn" ? r.matchedSkills : null}
                      />
                    </div>
                  )}
                </div>

                <div className="match-actions">
                  <Link to={`/users/${r.user.id}`} className="view-profile-link">View profile</Link>
                  <ConnectionAction
                    connection={r.connection}
                    sending={sendingId === r.user.id}
                    onSend={() => handleSend(r.user.id)}
                  />
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default Explore;