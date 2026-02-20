import React, { useEffect, useState } from "react";
import axios from "axios";

function ChatBox({ socket, roomId, userRole }) {
  const [messages, setMessages] = useState([]);
  const [msg, setMsg] = useState("");

  // ⭐ LOAD OLD MESSAGES FROM DB
  const loadMessages = async () => {
    const res = await axios.get(
      `http://localhost:5000/api/chat/${roomId}`
    );
    setMessages(res.data);
  };

  useEffect(() => {
    if (!socket) return;

    socket.emit("joinRoom", roomId);

    loadMessages(); // ⭐ LOAD ON OPEN

    socket.on("receiveMessage", (data) => {
      setMessages((prev) => [...prev, data]);
    });

    return () => {
      socket.off("receiveMessage");
    };
  }, [socket, roomId]);

  const sendMessage = () => {
    if (!msg.trim()) return;

    const messageData = {
      roomId,
      sender: userRole,
      message: msg,
    };

    socket.emit("sendMessage", messageData);

    setMsg("");
  };

  return (
    <div className="card p-2 mt-2">
      <h6>💬 Live Chat</h6>

      <div
        style={{
          height: "120px",
          overflowY: "auto",
          border: "1px solid #ddd",
          padding: "8px",
        }}
      >
        {messages.map((m, i) => (
          <div key={i}>
            <b>{m.sender}: </b> {m.message}
          </div>
        ))}
      </div>

      <input
        className="form-control mt-2"
        placeholder="Type message..."
        value={msg}
        onChange={(e) => setMsg(e.target.value)}
      />

      <button
        className="btn btn-primary mt-2"
        onClick={sendMessage}
      >
        Send
      </button>
    </div>
  );
}

export default ChatBox;
