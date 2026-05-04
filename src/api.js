const BASE_URL = "https://chatbot-project-t2cl.onrender.com";

export const getThreads = async (userId) => {
  const res = await fetch(`${BASE_URL}/threads/${userId}`);
  return res.json();
};

export const getHistory = async (userId, threadId) => {
  const res = await fetch(`${BASE_URL}/history/${userId}/${threadId}`);
  return res.json();
};

export const sendMessage = async (data) => {
  const res = await fetch(`${BASE_URL}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return res.json();
};