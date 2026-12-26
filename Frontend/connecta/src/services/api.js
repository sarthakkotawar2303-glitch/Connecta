import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const user = JSON.parse(localStorage.getItem("userInfo"));
  if (user?.accessToken) {
    config.headers.Authorization = `Bearer ${user.accessToken}`;
  }
  return config;
});

// Response interceptor to unwrap `{ success: true, data: ... }` envelope
api.interceptors.response.use(
  (response) => {
    if (response.data && response.data.success === true && Object.prototype.hasOwnProperty.call(response.data, "data")) {
      response.data = response.data.data;
    }
    return response;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// ─── Auto-refresh on 401 ─────────────────────────────────────────────────────
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error);
    } else {
      resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(null, async (error) => {
  const originalRequest = error.config;

  // Only intercept 401s that are NOT the refresh or login/signup endpoints
  if (
    error.response?.status === 401 &&
    !originalRequest._retry &&
    !originalRequest.url?.includes("/user/refresh") &&
    !originalRequest.url?.includes("/user/login") &&
    !originalRequest.url?.includes("/user/signup")
  ) {
    if (isRefreshing) {
      // Queue this request until the ongoing refresh completes
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then((token) => {
        originalRequest.headers.Authorization = `Bearer ${token}`;
        return api(originalRequest);
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const { data } = await axios.post("/api/user/refresh", {}, { withCredentials: true });
      const refreshedUser = data.data || data;
      const newToken = refreshedUser.accessToken;

      // Update localStorage with fresh token
      const stored = JSON.parse(localStorage.getItem("userInfo"));
      if (stored) {
        stored.accessToken = newToken;
        localStorage.setItem("userInfo", JSON.stringify(stored));
      }

      processQueue(null, newToken);
      originalRequest.headers.Authorization = `Bearer ${newToken}`;
      return api(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);
      // Refresh token is also invalid — force logout
      localStorage.removeItem("userInfo");
      window.location.href = "/";
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }

  return Promise.reject(error);
});

export default api;
