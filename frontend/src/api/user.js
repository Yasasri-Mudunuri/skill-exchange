import axios from "axios";

const API_URL = "http://localhost:5000/api/users";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

export const getMyProfile = async () => {
  const response = await axios.get(`${API_URL}/me`, authHeader());
  return response.data;
};

export const updateMyProfile = async (profileData) => {
  const response = await axios.put(`${API_URL}/me`, profileData, authHeader());
  return response.data;
};
export const getUserProfile = async (id) => {
  const response = await axios.get(`${API_URL}/${id}`, authHeader());
  return response.data;
};