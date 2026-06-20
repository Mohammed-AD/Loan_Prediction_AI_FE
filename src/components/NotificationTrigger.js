import React from "react";

function NotificationTrigger({ onTrigger }) {
  return (
    <div>
      <button
        style={{
          padding: "12px 32px",
          background: "#0077ff",
          color: "#fff",
          border: "none",
          borderRadius: "6px",
          fontSize: "1.1em",
          cursor: "pointer"
        }}
        onClick={onTrigger}
      >
        Trigger Notification
      </button>
    </div>
  );
}

export default NotificationTrigger;