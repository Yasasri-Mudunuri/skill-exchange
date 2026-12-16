import axios from "axios";

const API_URL = "http://localhost:5000/api/sessions";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

export const getSessions = async () => {
  const response = await axios.get(API_URL, authHeader());
  return response.data;
};

// Learner asks for a session
export const createSession = async (sessionData) => {
  const response = await axios.post(API_URL, sessionData, authHeader());
  return response.data;
};

// Teacher accepts and shares the link / place
export const acceptSession = async (id, meetingLink) => {
  const response = await axios.put(`${API_URL}/${id}/accept`, { meetingLink }, authHeader());
  return response.data;
};

// Teacher suggests another time: { startsAt, meetingLink, message }
export const suggestTime = async (id, data) => {
  const response = await axios.put(`${API_URL}/${id}/suggest`, data, authHeader());
  return response.data;
};

// Teacher declines (with an optional message), or learner turns down the new time
export const declineSession = async (id, message) => {
  const response = await axios.put(`${API_URL}/${id}/decline`, { message }, authHeader());
  return response.data;
};

// Learner accepts the new time
export const acceptNewTime = async (id) => {
  const response = await axios.put(`${API_URL}/${id}/accept-time`, {}, authHeader());
  return response.data;
};

export const cancelSession = async (id) => {
  const response = await axios.put(`${API_URL}/${id}/cancel`, {}, authHeader());
  return response.data;
};

export const completeSession = async (id) => {
  const response = await axios.put(`${API_URL}/${id}/complete`, {}, authHeader());
  return response.data;
};