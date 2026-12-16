import axios from "axios";

const API_URL = "http://localhost:5000/api/match";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

export const getSuggestions = async () => {
  const response = await axios.get(`${API_URL}/suggestions`, authHeader());
  return response.data;
};