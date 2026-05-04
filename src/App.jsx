import React, { useState, useEffect, useRef } from "react";
import "./App.css";
import { getThreads, getHistory, sendMessage } from "./api";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { materialOceanic } from "react-syntax-highlighter/dist/esm/styles/prism";

function App() {
  const [userId, setUserId] = useState(null);
  const [usernameInput, setUsernameInput] = useState("");
  const [chats, setChats] = useState({});
  const [currentChat, setCurrentChat] = useState(null);
  const [input, setInput] = useState("");
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const savedUser = localStorage.getItem("nexus_user");
    if (savedUser) {
      setUserId(savedUser);
      loadThreads(savedUser);
    }
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (chats[currentChat]?.messages?.length > 0) {
      scrollToBottom();
    }
  }, [chats, currentChat]);

  const loadThreads = async (uid) => {
    try {
      const res = await getThreads(uid);
      const threads = res.threads || [];
      let newChats = {};
      threads.forEach((t) => {
        newChats[t.thread_id] = { title: t.title, messages: [] };
      });
      setChats(newChats);
      if (threads.length > 0) setCurrentChat(threads[0].thread_id);
      else createNewChat(newChats);
    } catch {
      createNewChat({});
    }
  };

  const loadHistory = async (threadId) => {
    if (!userId || !threadId) return;
    try {
      const res = await getHistory(userId, threadId);
      setChats((prev) => ({
        ...prev,
        [threadId]: { ...prev[threadId], messages: res.history || [] },
      }));
    } catch {}
  };

  const createNewChat = (existingChats = chats) => {
    const id = crypto.randomUUID();
    setChats({ ...existingChats, [id]: { title: "New Chat", messages: [] } });
    setCurrentChat(id);
    setSidebarOpen(false); // ✅ Fix: Closes sidebar on mobile
  };

  const handleLogin = async () => {
    if (!usernameInput.trim()) return;
    const uid = usernameInput.trim();
    setUserId(uid);
    localStorage.setItem("nexus_user", uid);
    await loadThreads(uid);
  };

  const handleSend = async () => {
    if (!input.trim()) return;
    const userMsg = { role: "user", content: input };
    const chatId = currentChat;

    setChats((prev) => ({
      ...prev,
      [chatId]: {
        ...prev[chatId],
        messages: [...prev[chatId].messages, userMsg],
        title:
          prev[chatId].title === "New Chat"
            ? input.slice(0, 20)
            : prev[chatId].title,
      },
    }));

    const tempInput = input;
    setInput("");

    setChats((prev) => ({
      ...prev,
      [chatId]: {
        ...prev[chatId],
        messages: [
          ...prev[chatId].messages,
          { role: "assistant", content: "..." },
        ],
      },
    }));

    try {
      const res = await sendMessage({
        message: tempInput,
        thread_id: chatId,
        user_id: userId,
      });
      setChats((prev) => {
        const msgs = [...prev[chatId].messages];
        msgs[msgs.length - 1].content = res.reply;
        return { ...prev, [chatId]: { ...prev[chatId], messages: msgs } };
      });
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (currentChat && chats[currentChat]?.messages.length === 0)
      loadHistory(currentChat);
  }, [currentChat]);

  if (!userId) {
    return (
      <div className="st-app-container">
        <div className="st-login-main">
          <header className="st-header">
            <div className="st-title-row">
              <h1 className="st-logo">
                <span className="sparkle">✨</span> Nexus AI
              </h1>
            </div>

            <div className="st-tech-badge">
              ⚡ LangChain • LangGraph • FastAPI
            </div>
          </header>
          <div className="st-login-content">
            <p className="st-text">
              Your personal AI assistant with private memory.
            </p>
            <div className="st-callout">
              <span className="callout-emoji">⚠️</span>
              <p>
                <strong>Note:</strong> Free-tier backend. Initial spin-up takes
                1-2 mins.
              </p>
            </div>
            <div className="st-input-group">
              <label>Username</label>
              <input
                className="st-input-field"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
              />
            </div>
            <button className="st-btn-outline" onClick={handleLogin}>
              Continue
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`st-app-container ${isSidebarOpen ? "sidebar-open" : ""}`}>
      {/* Sidebar Overlay for Mobile */}
      {isSidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <button
        className="mobile-toggle"
        onClick={() => setSidebarOpen(!isSidebarOpen)}
      >
        {isSidebarOpen ? "✕" : "☰"}
      </button>

      <aside className="st-sidebar">
        <div className="sidebar-top">
          <h2 className="st-logo-small">✨ Nexus AI</h2>
          <div className="st-user-info">👤 {userId}</div>
          <button
            className="st-btn-logout"
            onClick={() => {
              setUserId(null);
              localStorage.removeItem("nexus_user");
              setChats({});
              setCurrentChat(null);
            }}
          >
            Logout
          </button>
        </div>
        <div className="sidebar-divider" />
        <button className="st-btn-new-chat" onClick={() => createNewChat()}>
          + New Chat
        </button>
        <div className="st-sidebar-nav">
          <h3>Recent</h3>
          {Object.entries(chats).map(([id, c]) => (
            <div
              key={id}
              className={`st-nav-item ${currentChat === id ? "active" : ""}`}
              onClick={() => {
                setCurrentChat(id);
                setSidebarOpen(false); // ✅ Close on select
              }}
            >
              💬 {c.title}
            </div>
          ))}
        </div>
      </aside>

      <main className="st-chat-main">
        <div className="st-chat-header">
          <h1>Intelligent Assistant</h1>
          <div className="st-badge">⚡ Engine Online</div>
        </div>

        <div className="st-messages-area">
          {chats[currentChat]?.messages.map((msg, i) => (
            <div key={i} className={`st-message-row ${msg.role}`}>
              <div className={`st-avatar ${msg.role}`}>
                {msg.role === "user" ? (
                  <svg width="18" height="18" fill="white" viewBox="0 0 24 24">
                    <path d="M12 12c2.7 0 4.5-2.2 4.5-5S14.7 2 12 2 7.5 4.2 7.5 7s1.8 5 4.5 5zm0 2c-3 0-9 1.5-9 4.5V22h18v-3.5C21 15.5 15 14 12 14z" />
                  </svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <rect
                      x="4"
                      y="4"
                      width="16"
                      height="16"
                      rx="4"
                      stroke="white"
                      strokeWidth="1.5"
                    />
                    <circle cx="9" cy="10" r="1" fill="white" />
                    <circle cx="15" cy="10" r="1" fill="white" />
                    <path
                      d="M9 14h6"
                      stroke="white"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
              </div>
              <div className="st-message-bubble">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    code({ inline, className, children }) {
                      const match = /language-(\w+)/.exec(className || "");

                      return !inline && match ? (
                        <SyntaxHighlighter
                          style={materialOceanic}
                          language={match[1]}
                          PreTag="div"
                        >
                          {String(children).replace(/\n$/, "")}
                        </SyntaxHighlighter>
                      ) : (
                        <code className="inline-code">{children}</code>
                      );
                    },
                  }}
                >
                  {msg.content}
                </ReactMarkdown>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        <div className="st-input-container">
          <div className="st-input-box-wrapper">
            <input
              placeholder="Ask anything..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
            />
            <button onClick={handleSend} className="st-send-btn">
              ↑
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
