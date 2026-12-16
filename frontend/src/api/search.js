import axios from "axios";

const API_URL = "http://localhost:5000/api/search";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

export const searchPeople = async ({ type, skills, location }) => {
  const response = await axios.get(`${API_URL}/people`, {
    ...authHeader(),
    params: { type, skills: skills.join(","), location },
  });
  return response.data;
};