import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import ConnectionAction from "../components/ConnectionAction";
import { getUserProfile } from "../api/user";
import { sendRequest } from "../api/connections";

function Stars({ value }) {
  return (
    <span className="review-stars" aria-label={`${value} out of 5 stars`}>
      {"★".repeat(value)}
      {"☆".repeat(5 - value)}
    </span>
  );
}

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

function UserProfile() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const result = await getUserProfile(id);
        if (!cancelled) setData(result);
      } catch (err) {
        if (cancelled) return;
        const status = err.response?.status;
        if (status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          navigate("/login");
        } else if (status === 400 || status === 404) {
          setError("This profile could not be found.");
        } else {
          setError("Could not load this profile. Check that the backend is running.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [id, navigate]);

  const handleSend = async () => {
    setError("");
    setSending(true);
    try {
      await sendRequest(id);
      setData((prev) => ({ ...prev, connection: { status: "pending", direction: "sent" } }));
    } catch (err) {
      setError(err.response?.data?.message || "Could not send the request. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const user = data ? data.user : null;
  const initial = user && user.name ? user.name.charAt(0).toUpperCase() : "U";

  return (
    <div className="app-shell">
      <Navbar />

      <main className="page-container">
        <button type="button" className="link-button back-button" onClick={() => navigate(-1)}>
          ← Back
        </button>

        {loading && <p className="profile-loading">Loading profile...</p>}
        {error && <div className="msg-error">{error}</div>}

        {!loading && data && (
          <div className="profile-layout">
            <aside className="profile-summary">
              <div className="avatar avatar-lg">{initial}</div>
              <h2>{user.name}</h2>
              <p className="summary-location">{user.location || "Location not set"}</p>
              <p className="summary-rating">
                {user.totalReviews > 0
                  ? `★ ${user.rating} (${user.totalReviews} ${user.totalReviews === 1 ? "review" : "reviews"})`
                  : "No reviews yet"}
              </p>
              <p className="summary-since">
                Member since{" "}
                {new Date(user.memberSince).toLocaleDateString([], { month: "long", year: "numeric" })}
              </p>

              <div className="summary-counts">
                <div>
                  <strong>{data.skillsOffered.length}</strong>
                  <span>can teach</span>
                </div>
                <div>
                  <strong>{data.skillsWanted.length}</strong>
                  <span>want to learn</span>
                </div>
              </div>

              <div className="profile-actions">
                {data.isMe ? (
                  <>
                    <span className="profile-note">This is how others see you.</span>
                    <Link to="/profile" className="panel-link-inline">Edit my profile</Link>
                  </>
                ) : (
                  <>
                    <ConnectionAction connection={data.connection} sending={sending} onSend={handleSend} />
                    {data.connection && data.connection.status === "accepted" && (
                      <Link to="/sessions" className="panel-link-inline">Schedule a session</Link>
                    )}
                  </>
                )}
              </div>
            </aside>

            <div className="public-main">
              <section className="panel">
                <h3>About</h3>
                <p className="public-bio">{user.bio || "This person has not written anything yet."}</p>
              </section>

              <section className="panel">
                <h3>Can teach</h3>
                <p className="panel-sub">Skills {user.name} can teach others.</p>
                {data.skillsOffered.length === 0 ? (
                  <span className="skill-empty">Nothing added yet</span>
                ) : (
                  <SkillChips skills={data.skillsOffered} tone="teach" />
                )}
              </section>

              <section className="panel">
                <h3>Wants to learn</h3>
                <p className="panel-sub">Skills {user.name} would like to pick up.</p>
                {data.skillsWanted.length === 0 ? (
                  <span className="skill-empty">Nothing added yet</span>
                ) : (
                  <SkillChips skills={data.skillsWanted} tone="learn" />
                )}
              </section>

              <section className="panel">
                <h3>Reviews</h3>
                {data.reviews.length === 0 ? (
                  <p className="skill-empty">No reviews yet. They appear after a completed session.</p>
                ) : (
                  data.reviews.map((r, i) => (
                    <div className="review-item" key={i}>
                      <p className="review-line">
                        <strong>{r.reviewerName}</strong> <Stars value={r.rating} />
                        <span className="review-date">
                          {new Date(r.createdAt).toLocaleDateString([], {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </p>
                      {r.comment && <p className="review-comment">{r.comment}</p>}
                    </div>
                  ))
                )}
              </section>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default UserProfile;