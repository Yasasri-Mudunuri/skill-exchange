import React from "react";
import { Link } from "react-router-dom";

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

export default ConnectionAction;