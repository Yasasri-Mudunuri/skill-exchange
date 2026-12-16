import axios from "axios";

const API_URL = "http://localhost:5000/api/connections";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

export const sendRequest = async (recipientId) => {
  const response = await axios.post(API_URL, { recipientId }, authHeader());
  return response.data;
};

export const getConnections = async () => {
  const response = await axios.get(API_URL, authHeader());
  return response.data;
};

export const acceptRequest = async (id) => {
  const response = await axios.put(`${API_URL}/${id}/accept`, {}, authHeader());
  return response.data;
};

export const declineRequest = async (id) => {
  const response = await axios.put(`${API_URL}/${id}/decline`, {}, authHeader());
  return response.data;
};