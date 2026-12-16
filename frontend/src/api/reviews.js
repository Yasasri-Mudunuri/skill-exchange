import axios from "axios";

const API_URL = "http://localhost:5000/api/reviews";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

export const submitReview = async (sessionId, rating, comment) => {
  const response = await axios.post(
    API_URL,
    { sessionId, rating, comment },
    authHeader()
  );
  return response.data;
};