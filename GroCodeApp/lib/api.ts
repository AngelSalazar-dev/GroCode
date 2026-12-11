import axios from "axios";
import * as SecureStore from "expo-secure-store";

// Use the local network IP so physical devices can connect to the dev server
const BASE_URL = "http://192.168.100.5:3000/api"; 

const api = axios.create({
  baseURL: BASE_URL,
});

api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync("auth_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
