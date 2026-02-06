import axios from 'axios';

const API_BASE_URL = 'http://localhost:4000/api';

// Auth APIs
export const loginUser = (email, password) => {
  return axios.post(`${API_BASE_URL}/login`, { email, password });
};

export const registerUser = (formData) => {
  return axios.post(`${API_BASE_URL}/register`, formData);
};

// Game APIs
export const startGame = (token) => {
  return axios.post(`${API_BASE_URL}/game/start`, {}, {
    headers: { 'Authorization': 'Bearer ' + token }
  });
};

export const submitGameAnswer = (body, token) => {
  return axios.post(`${API_BASE_URL}/game/answer`, body, {
    headers: { 'Authorization': 'Bearer ' + token }
  });
};

export const getGameResult = (gameId, token) => {
  return axios.get(`${API_BASE_URL}/game/result/${gameId}`, {
    headers: { 'Authorization': 'Bearer ' + token }
  });
};
