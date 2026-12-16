import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import { getConnections, acceptRequest, declineRequest } from "../api/connections";

function Person({ name, location }) {
  return (
    <div className="conn-person">
      <div className="avatar avatar-md">
        {name ? name.charAt(0).toUpperCase() : "U"}
      </div>
      <div>
        <h4>{name}</h4>
        <p>{location || "Location not set"}</p>
      </div>
    </div>
  );
}

function Connections() {
  const navigate = useNavigate();
  const [connections, setConnections] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getConnections();
        setConnections(data);
      } catch (err) {
        if (err.response?.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          navigate("/login");
        } else {
          setError("Could not load your connections. Check that the backend is running.");
        }
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [navigate]);

  const respond = async (id, action) => {
    setError("");
    setBusyId(id);
    try {
      if (action === "accept") {
        await acceptRequest(id);
      } else {
        await declineRequest(id);
      }
      const newStatus = action === "accept" ? "accepted" : "declined";
      setConnections((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status: newStatus } : c))
      );
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  const incoming = connections.filter((c) => c.status === "pending" && c.direction === "received");
  const accepted = connections.filter((c) => c.status === "accepted");
  const sent = connections.filter((c) => c.status === "pending" && c.direction === "sent");

  return (
    <div className="app-shell">
      <Navbar />

      <main className="page-container">
        <h1 className="page-title">Connections</h1>
        <p className="page-sub">Requests you have received, people you are connected with, and requests you sent.</p>

        {loading && <p className="profile-loading">Loading your connections...</p>}
        {error && <div className="msg-error">{error}</div>}

        {!loading && (
          <>
            <section className="panel conn-section">
              <h3>Requests for you</h3>
              {incoming.length === 0 && (
                <p className="skill-empty">No new requests right now.</p>
              )}
              {incoming.map((c) => (
                <div className="conn-row" key={c.id}>
                  <Person name={c.other.name} location={c.other.location} />
                  <div className="conn-buttons">
                    <button
                      type="button"
                      className="btn-cancel"
                      disabled={busyId === c.id}
                      onClick={() => respond(c.id, "decline")}
                    >
                      Decline
                    </button>
                    <button
                      type="button"
                      className="btn-connect"
                      disabled={busyId === c.id}
                      onClick={() => respond(c.id, "accept")}
                    >
                      Accept
                    </button>
                  </div>
                </div>
              ))}
            </section>

            <section className="panel conn-section">
              <h3>Connected</h3>
              {accepted.length === 0 && (
                <p className="skill-empty">
                  No connections yet. Find people on the <Link to="/matches" className="panel-link-inline">Matches</Link> page.
                </p>
              )}
              {accepted.map((c) => (
                <div className="conn-row" key={c.id}>
                  <Person name={c.other.name} location={c.other.location} />
                  <span className="status-note status-ok">Connected</span>
                </div>
              ))}
            </section>

            <section className="panel conn-section">
              <h3>Requests you sent</h3>
              {sent.length === 0 && (
                <p className="skill-empty">You have no pending requests.</p>
              )}
              {sent.map((c) => (
                <div className="conn-row" key={c.id}>
                  <Person name={c.other.name} location={c.other.location} />
                  <span className="status-note">Waiting for reply</span>
                </div>
              ))}
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default Connections;