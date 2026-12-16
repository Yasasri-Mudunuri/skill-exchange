import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import { getConnections } from "../api/connections";
import {
  getSessions,
  createSession,
  acceptSession,
  suggestTime,
  declineSession,
  acceptNewTime,
  cancelSession,
  completeSession,
} from "../api/sessions";
import { submitReview } from "../api/reviews";

const DURATIONS = [30, 45, 60, 90, 120];

const emptyForm = {
  connectionId: "",
  topic: "",
  startsAt: "",
  durationMinutes: "60",
  mode: "online",
  note: "",
};

const formatWhen = (iso) =>
  new Date(iso).toLocaleString([], {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

// Value for the "min" attribute of a datetime-local input (local time, not UTC)
const nowForInput = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 16);
};

function Stars({ value }) {
  return (
    <span className="review-stars" aria-label={`${value} out of 5 stars`}>
      {"★".repeat(value)}
      {"☆".repeat(5 - value)}
    </span>
  );
}

function statusInfo(s, isPast) {
  const learner = s.role === "learner";

  if (s.status === "completed") return { label: "Completed", tone: "completed" };
  if (s.status === "declined") return { label: "Declined", tone: "muted" };
  if (s.status === "cancelled") return { label: "Cancelled", tone: "muted" };
  if (s.status === "confirmed") {
    return isPast
      ? { label: "Time has passed", tone: "pending" }
      : { label: "Confirmed", tone: "confirmed" };
  }
  if (isPast) return { label: "Expired", tone: "muted" };

  if (s.status === "counter") {
    return learner
      ? { label: "New time suggested", tone: "pending" }
      : { label: `Waiting for ${s.other.name}`, tone: "pending" };
  }

  // pending
  return learner
    ? { label: `Waiting for ${s.other.name}`, tone: "pending" }
    : { label: "Needs your reply", tone: "pending" };
}

function MeetingInfo({ s }) {
  if (!s.meetingLink) return null;
  const isUrl = /^https?:\/\/\S+$/i.test(s.meetingLink);

  return (
    <p className="meeting-line">
      <span className="meeting-label">{s.mode === "online" ? "Meeting link" : "Place"}</span>
      {isUrl ? (
        <a href={s.meetingLink} target="_blank" rel="noopener noreferrer">
          {s.meetingLink}
        </a>
      ) : (
        s.meetingLink
      )}
    </p>
  );
}

function SessionCard({ s, onAction, onReview }) {
  // Teacher reply forms: null | "accept" | "suggest" | "decline"
  const [replyMode, setReplyMode] = useState(null);
  const [link, setLink] = useState("");
  const [newTime, setNewTime] = useState("");
  const [replyMessage, setReplyMessage] = useState("");
  const [working, setWorking] = useState(false);
  const [actionError, setActionError] = useState("");

  // Review form
  const [reviewing, setReviewing] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [savingReview, setSavingReview] = useState(false);

  const isPast = new Date(s.startsAt) <= new Date();
  const info = statusInfo(s, isPast);
  const isLearner = s.role === "learner";
  const isTeacher = s.role === "teacher";

  const teacherCanReply = s.status === "pending" && isTeacher && !isPast;
  const learnerCanRespond = s.status === "counter" && isLearner && !isPast;
  const canWithdraw =
    !isPast &&
    ((s.status === "pending" && isLearner) || (s.status === "counter" && isTeacher));
  const canCancel = s.status === "confirmed" && !isPast;
  const canComplete = s.status === "confirmed" && isPast && isTeacher;

  const run = async (action, payload) => {
    setActionError("");
    setWorking(true);
    try {
      await onAction(s.id, action, payload);
      setReplyMode(null);
    } catch (err) {
      setActionError(err.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setWorking(false);
    }
  };

  const openReply = (mode) => {
    setActionError("");
    setReplyMode(mode);
  };

  const submitAccept = (e) => {
    e.preventDefault();
    run("accept", { meetingLink: link });
  };

  const submitSuggest = (e) => {
    e.preventDefault();
    if (!newTime) {
      setActionError("Pick a new date and time");
      return;
    }
    run("suggest", {
      startsAt: new Date(newTime).toISOString(),
      meetingLink: link,
      message: replyMessage,
    });
  };

  const submitDecline = (e) => {
    e.preventDefault();
    run("decline", { message: replyMessage });
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (rating < 1) {
      setReviewError("Choose a rating from 1 to 5 stars");
      return;
    }
    setReviewError("");
    setSavingReview(true);
    try {
      await onReview(s.id, rating, comment);
      setReviewing(false);
    } catch (err) {
      setReviewError(
        err.response?.data?.message || "Could not save your review. Please try again."
      );
    } finally {
      setSavingReview(false);
    }
  };

  const linkLabel = s.mode === "online" ? "Meeting link" : "Place to meet";
  const linkPlaceholder =
    s.mode === "online" ? "https://meet.google.com/..." : "e.g. Public library, main gate";

  return (
    <article className="session-card">
      <div className="session-top">
        <div>
          <h3 className="session-topic">{s.topic}</h3>
          <p className="session-with">
            With {s.other.name}
            {s.other.location ? `, ${s.other.location}` : ""}
          </p>
        </div>
        <span className={`status-pill pill-${info.tone}`}>{info.label}</span>
      </div>

      <p className="role-line">
        <span className={`role-tag ${isTeacher ? "role-teach" : "role-learn"}`}>
          {isTeacher ? "You teach" : "You learn"}
        </span>
        {isTeacher ? `You will teach ${s.other.name}` : `${s.other.name} will teach you`}
      </p>

      <div className="session-meta">
        <span>{formatWhen(s.startsAt)}</span>
        <span>{s.durationMinutes} min</span>
        <span>{s.mode === "online" ? "Online" : "In person"}</span>
      </div>

      {s.status === "counter" && (
        <p className="time-note">
          {isLearner ? `${s.other.name} suggested this new time. ` : "You suggested this new time. "}
          Originally requested: {formatWhen(s.requestedStartsAt)}
        </p>
      )}

      {s.note && (
        <p className="session-note">
          <strong>{isLearner ? "You" : s.other.name}:</strong> {s.note}
        </p>
      )}

      {s.teacherMessage && (
        <p className="session-note">
          <strong>{isTeacher ? "You" : s.other.name}:</strong> {s.teacherMessage}
        </p>
      )}

      {(s.status === "confirmed" || s.status === "counter") && <MeetingInfo s={s} />}

      {actionError && <div className="msg-error session-error">{actionError}</div>}

      {/* Teacher: answer a new request */}
      {teacherCanReply && replyMode === null && (
        <div className="session-actions">
          <button type="button" className="btn-cancel" onClick={() => openReply("decline")}>
            Can't do it
          </button>
          <button type="button" className="btn-cancel" onClick={() => openReply("suggest")}>
            Suggest another time
          </button>
          <button type="button" className="btn-connect" onClick={() => openReply("accept")}>
            Accept
          </button>
        </div>
      )}

      {teacherCanReply && replyMode === "accept" && (
        <form className="reply-form" onSubmit={submitAccept}>
          <p className="reply-help">
            Accepting confirms this time. Share how {s.other.name} can join.
          </p>
          <div className="field-group">
            <label>{linkLabel}</label>
            <input
              type="text"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder={linkPlaceholder}
              maxLength={300}
              required
            />
          </div>
          <div className="session-actions">
            <button type="button" className="btn-cancel" onClick={() => setReplyMode(null)}>
              Back
            </button>
            <button type="submit" className="btn-connect" disabled={working}>
              {working ? "Saving..." : "Confirm session"}
            </button>
          </div>
        </form>
      )}

      {teacherCanReply && replyMode === "suggest" && (
        <form className="reply-form" onSubmit={submitSuggest}>
          <p className="reply-help">
            Tell {s.other.name} this time does not suit you and offer a new one.
          </p>
          <div className="field-group">
            <label>Message (optional)</label>
            <textarea
              rows="2"
              maxLength={300}
              value={replyMessage}
              onChange={(e) => setReplyMessage(e.target.value)}
              placeholder="e.g. I am busy at this time. How about the evening?"
            />
          </div>
          <div className="field-group">
            <label>New date and time</label>
            <input
              type="datetime-local"
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              min={nowForInput()}
              required
            />
          </div>
          <div className="field-group">
            <label>{linkLabel}</label>
            <input
              type="text"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder={linkPlaceholder}
              maxLength={300}
              required
            />
          </div>
          <div className="session-actions">
            <button type="button" className="btn-cancel" onClick={() => setReplyMode(null)}>
              Back
            </button>
            <button type="submit" className="btn-connect" disabled={working}>
              {working ? "Sending..." : "Send new time"}
            </button>
          </div>
        </form>
      )}

      {teacherCanReply && replyMode === "decline" && (
        <form className="reply-form" onSubmit={submitDecline}>
          <p className="reply-help">Let {s.other.name} know why, so they can ask someone else.</p>
          <div className="field-group">
            <label>Message (optional)</label>
            <textarea
              rows="2"
              maxLength={300}
              value={replyMessage}
              onChange={(e) => setReplyMessage(e.target.value)}
              placeholder="e.g. I cannot do this time"
            />
          </div>
          <div className="session-actions">
            <button type="button" className="btn-cancel" onClick={() => setReplyMode(null)}>
              Back
            </button>
            <button type="submit" className="btn-connect" disabled={working}>
              {working ? "Saving..." : "Decline request"}
            </button>
          </div>
        </form>
      )}

      {/* Learner: answer the new time the teacher suggested */}
      {learnerCanRespond && (
        <>
          <div className="session-actions">
            <button type="button" className="btn-cancel" disabled={working} onClick={() => run("decline")}>
              No thanks
            </button>
            <button type="button" className="btn-connect" disabled={working} onClick={() => run("accept-time")}>
              Accept new time
            </button>
          </div>
          <p className="session-help">
            Not suitable? Choose "No thanks" and request the session from someone else.
          </p>
        </>
      )}

      {(canWithdraw || canCancel || canComplete) && (
        <div className="session-actions">
          {canWithdraw && (
            <button type="button" className="btn-cancel" disabled={working} onClick={() => run("cancel")}>
              {s.status === "counter" ? "Withdraw suggestion" : "Withdraw request"}
            </button>
          )}
          {canCancel && (
            <button type="button" className="btn-cancel" disabled={working} onClick={() => run("cancel")}>
              Cancel session
            </button>
          )}
          {canComplete && (
            <button type="button" className="btn-connect" disabled={working} onClick={() => run("complete")}>
              Mark as completed
            </button>
          )}
        </div>
      )}

      {s.status === "confirmed" && isPast && isLearner && (
        <p className="session-help">
          Waiting for {s.other.name} to mark this session as completed. You can rate after that.
        </p>
      )}

      {s.status === "completed" && (
        <div className="review-box">
          {isTeacher &&
            (s.receivedReview ? (
              <div>
                <p className="review-line">
                  <strong>{s.other.name}</strong> rated you <Stars value={s.receivedReview.rating} />
                </p>
                {s.receivedReview.comment && (
                  <p className="review-comment">{s.receivedReview.comment}</p>
                )}
              </div>
            ) : (
              <p className="review-line">Waiting for {s.other.name} to leave a review.</p>
            ))}

          {isLearner &&
            (s.myReview ? (
              <div>
                <p className="review-line">
                  You rated {s.other.name} <Stars value={s.myReview.rating} />
                </p>
                {s.myReview.comment && <p className="review-comment">{s.myReview.comment}</p>}
              </div>
            ) : reviewing ? (
              <form className="review-form" onSubmit={handleReviewSubmit}>
                <p className="review-line">How was your session with {s.other.name}?</p>
                <div className="star-picker">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`star-btn ${n <= rating ? "on" : ""}`}
                      onClick={() => setRating(n)}
                      aria-label={`${n} star${n > 1 ? "s" : ""}`}
                    >
                      ★
                    </button>
                  ))}
                </div>
                <textarea
                  rows="3"
                  maxLength={300}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Add a short comment (optional)"
                />
                {reviewError && <div className="msg-error">{reviewError}</div>}
                <div className="review-form-actions">
                  <button type="button" className="btn-cancel" onClick={() => setReviewing(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn-connect" disabled={savingReview}>
                    {savingReview ? "Saving..." : "Submit review"}
                  </button>
                </div>
              </form>
            ) : (
              <button type="button" className="btn-connect" onClick={() => setReviewing(true)}>
                Rate {s.other.name}
              </button>
            ))}
        </div>
      )}
    </article>
  );
}

function Sessions() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [connections, setConnections] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [sessionData, connectionData] = await Promise.all([
        getSessions(),
        getConnections(),
      ]);
      setSessions(sessionData);
      setConnections(connectionData.filter((c) => c.status === "accepted"));
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
      } else {
        setError("Could not load your sessions. Check that the backend is running.");
      }
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!form.connectionId) {
      setError("Choose a person to learn from");
      return;
    }
    if (!form.startsAt) {
      setError("Pick a date and time");
      return;
    }

    setSaving(true);
    try {
      await createSession({
        connectionId: form.connectionId,
        topic: form.topic,
        startsAt: new Date(form.startsAt).toISOString(),
        durationMinutes: Number(form.durationMinutes),
        mode: form.mode,
        note: form.note,
      });
      const person = connections.find((c) => c.id === form.connectionId);
      setMessage(`Request sent. Waiting for ${person ? person.other.name : "them"} to reply.`);
      setForm(emptyForm);
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Could not send the request. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  // Errors are thrown on purpose so the card can show them next to its buttons
  const handleAction = async (id, action, payload = {}) => {
    setError("");
    setMessage("");

    if (action === "accept") await acceptSession(id, payload.meetingLink);
    if (action === "suggest") await suggestTime(id, payload);
    if (action === "decline") await declineSession(id, payload.message);
    if (action === "accept-time") await acceptNewTime(id);
    if (action === "cancel") await cancelSession(id);
    if (action === "complete") await completeSession(id);

    await loadAll();
  };

  const handleReview = async (sessionId, rating, comment) => {
    setError("");
    setMessage("");
    await submitReview(sessionId, rating, comment);
    setMessage("Thanks, your review has been saved.");
    await loadAll();
  };

  const selectedPerson = connections.find((c) => c.id === form.connectionId);
  const teacherName = selectedPerson ? selectedPerson.other.name : "them";

  const now = new Date();
  const isFuture = (s) => new Date(s.startsAt) > now;

  const needsReply = sessions.filter(
    (s) =>
      isFuture(s) &&
      ((s.status === "pending" && s.role === "teacher") ||
        (s.status === "counter" && s.role === "learner"))
  );
  const upcoming = sessions.filter(
    (s) =>
      isFuture(s) &&
      (s.status === "confirmed" ||
        (s.status === "pending" && s.role === "learner") ||
        (s.status === "counter" && s.role === "teacher"))
  );
  const past = sessions
    .filter((s) => !needsReply.includes(s) && !upcoming.includes(s))
    .reverse();

  return (
    <div className="app-shell">
      <Navbar />

      <main className="page-container">
        <h1 className="page-title">Sessions</h1>
        <p className="page-sub">
          Ask people you are connected with to teach you, and reply to requests from people you teach.
        </p>

        {error && <div className="msg-error">{error}</div>}
        {message && <div className="msg-success">{message}</div>}

        {loading && <p className="profile-loading">Loading your sessions...</p>}

        {!loading && (
          <>
            <section className="panel">
              <h3>Request a session</h3>
              <p className="panel-sub">
                They can accept and share the meeting link, or suggest a different time.
              </p>

              {connections.length === 0 ? (
                <p className="panel-sub">
                  You need a connection first. Find people on the{" "}
                  <Link to="/explore" className="panel-link-inline">Explore</Link> or{" "}
                  <Link to="/matches" className="panel-link-inline">Matches</Link> page and send a request.
                </p>
              ) : (
                <form onSubmit={handleSubmit}>
                  <div className="session-form-grid">
                    <div className="field-group">
                      <label>Learn from</label>
                      <select name="connectionId" value={form.connectionId} onChange={handleChange}>
                        <option value="">Choose a person</option>
                        {connections.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.other.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="field-group">
                      <label>How</label>
                      <select name="mode" value={form.mode} onChange={handleChange}>
                        <option value="online">Online</option>
                        <option value="in-person">In person</option>
                      </select>
                    </div>

                    <div className="field-group full-row">
                      <label>What do you want to learn?</label>
                      <input
                        type="text"
                        name="topic"
                        value={form.topic}
                        onChange={handleChange}
                        placeholder="e.g. Python basics"
                        maxLength={100}
                        required
                      />
                    </div>

                    <div className="field-group">
                      <label>Preferred date and time</label>
                      <input
                        type="datetime-local"
                        name="startsAt"
                        value={form.startsAt}
                        onChange={handleChange}
                        min={nowForInput()}
                        required
                      />
                    </div>

                    <div className="field-group">
                      <label>Duration</label>
                      <select name="durationMinutes" value={form.durationMinutes} onChange={handleChange}>
                        {DURATIONS.map((d) => (
                          <option key={d} value={d}>
                            {d} minutes
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="field-group full-row">
                      <label>Message to {teacherName} (optional)</label>
                      <input
                        type="text"
                        name="note"
                        value={form.note}
                        onChange={handleChange}
                        placeholder="e.g. I am a complete beginner"
                        maxLength={300}
                      />
                    </div>
                  </div>

                  <button type="submit" className="btn-connect" disabled={saving}>
                    {saving ? "Sending..." : "Send request"}
                  </button>
                </form>
              )}
            </section>

            <h2 className="section-heading">Needs your reply</h2>
            {needsReply.length === 0 && <p className="skill-empty">Nothing waiting for you.</p>}
            {needsReply.map((s) => (
              <SessionCard key={s.id} s={s} onAction={handleAction} onReview={handleReview} />
            ))}

            <h2 className="section-heading">Upcoming</h2>
            {upcoming.length === 0 && <p className="skill-empty">No upcoming sessions.</p>}
            {upcoming.map((s) => (
              <SessionCard key={s.id} s={s} onAction={handleAction} onReview={handleReview} />
            ))}

            <h2 className="section-heading">Past and closed</h2>
            {past.length === 0 && <p className="skill-empty">Nothing here yet.</p>}
            {past.map((s) => (
              <SessionCard key={s.id} s={s} onAction={handleAction} onReview={handleReview} />
            ))}
          </>
        )}
      </main>
    </div>
  );
}

export default Sessions;