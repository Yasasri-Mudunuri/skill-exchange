import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import { getMyProfile, updateMyProfile } from "../api/user";

const LEVELS = ["Beginner", "Intermediate", "Expert"];

function SkillSection({ title, hint, tone, skills, setSkills }) {
  const [skillName, setSkillName] = useState("");
  const [level, setLevel] = useState("Beginner");

  const addSkill = () => {
    const name = skillName.trim();
    if (!name) return;
    const exists = skills.some(
      (s) => s.skillName.toLowerCase() === name.toLowerCase()
    );
    if (exists) return;
    setSkills([...skills, { skillName: name, level }]);
    setSkillName("");
  };

  const removeSkill = (index) => {
    setSkills(skills.filter((_, i) => i !== index));
  };

  return (
    <div className="skill-section">
      <h3>{title}</h3>
      <p className="skill-hint">{hint}</p>

      <div className="skill-add-row">
        <input
          type="text"
          placeholder="e.g. Guitar"
          value={skillName}
          onChange={(e) => setSkillName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addSkill();
            }
          }}
        />
        <select value={level} onChange={(e) => setLevel(e.target.value)}>
          {LEVELS.map((l) => (
            <option key={l} value={l}>{l}</option>
          ))}
        </select>
        <button type="button" className="btn-small" onClick={addSkill}>
          Add
        </button>
      </div>

      <div className="skill-chips">
        {skills.length === 0 && (
          <span className="skill-empty">No skills added yet</span>
        )}
        {skills.map((s, i) => (
          <span className={`skill-chip chip-${tone}`} key={i}>
            {s.skillName} <em>{s.level}</em>
            <button
              type="button"
              onClick={() => removeSkill(i)}
              aria-label={`Remove ${s.skillName}`}
            >
              ×
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}

function Profile() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [skillsOffered, setSkillsOffered] = useState([]);
  const [skillsWanted, setSkillsWanted] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const data = await getMyProfile();
        setUser(data);
        setBio(data.bio || "");
        setLocation(data.location || "");
        setSkillsOffered(data.skillsOffered || []);
        setSkillsWanted(data.skillsWanted || []);
      } catch (err) {
        if (err.response?.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          navigate("/login");
        } else {
          setError("Could not load your profile. Check that the backend is running.");
        }
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [navigate]);

  const handleSave = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    try {
      const updated = await updateMyProfile({
        bio,
        location,
        skillsOffered,
        skillsWanted,
      });
      setUser(updated);
      setMessage("Profile saved");
    } catch (err) {
      setError(err.response?.data?.message || "Could not save. Please try again.");
    }
  };

  const initial = user && user.name ? user.name.charAt(0).toUpperCase() : "U";

  return (
    <div className="app-shell">
      <Navbar />

      <main className="page-container">
        <h1 className="page-title">My profile</h1>
        <p className="page-sub">Keep this up to date so the right people find you.</p>

        {loading && <p className="profile-loading">Loading your profile...</p>}
        {error && <div className="msg-error">{error}</div>}
        {message && <div className="msg-success">{message}</div>}

        {!loading && user && (
          <div className="profile-layout">
            <aside className="profile-summary">
              <div className="avatar avatar-lg">{initial}</div>
              <h2>{user.name}</h2>
              <p className="summary-email">{user.email}</p>
              <p className="summary-location">{location || "Location not set"}</p>
              <p className="summary-rating">
                {user.totalReviews > 0
                  ? `★ ${user.rating} (${user.totalReviews})`
                  : "No reviews yet"}
              </p>
              <div className="summary-counts">
                <div>
                  <strong>{skillsOffered.length}</strong>
                  <span>can teach</span>
                </div>
                <div>
                  <strong>{skillsWanted.length}</strong>
                  <span>want to learn</span>
                </div>
              </div>
            </aside>

            <form onSubmit={handleSave} className="profile-card">
              <div className="field-group">
                <label>Location</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  required
                />
              </div>

              <div className="field-group">
                <label>About you</label>
                <textarea
                  rows="3"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="A line or two about yourself"
                />
              </div>

              <SkillSection
                title="Skills I can teach"
                hint="Things you know well enough to teach someone else."
                tone="teach"
                skills={skillsOffered}
                setSkills={setSkillsOffered}
              />

              <SkillSection
                title="Skills I want to learn"
                hint="Things you'd like to pick up from someone nearby."
                tone="learn"
                skills={skillsWanted}
                setSkills={setSkillsWanted}
              />

              <button type="submit" className="btn-primary">Save profile</button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}

export default Profile;