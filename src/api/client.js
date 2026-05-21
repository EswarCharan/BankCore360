import axios from 'axios';
//Client is a custome instance of axios .Acts as a centralized Axios client for all API calls in the app.
// Instead of repeating config everywhere, we define it once and reuse it.
const client = axios.create({
  baseURL: '/',
  timeout: 15000,  //if api doesnt respond within 15 sec it fails.
  headers: { 'Content-Type': 'application/json' },
});

/*
interceptor lets us to modify the request tbefore sending it to api. 
role of interceptor is to take the token form local storage and
attach it to the headers in config basically api call.
or url .*/

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('bc360_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

//Checks whethwre the token is valid or not and also checks the expiry time of the token.
function isTokenExpiredOrMissing() {
  const token = localStorage.getItem('bc360_token');
  if (!token) return true;
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return payload.exp ? payload.exp * 1000 < Date.now() : false;
  } catch {
    return true;
  }
}

//If the result is an object then it unwraps the result object. and returns data.
client.interceptors.response.use(
  (res) => {
    // Unwrap the backend ApiResponse envelope { success, message, data, timestamp }
    if (res.data && typeof res.data === 'object' && 'success' in res.data && 'data' in res.data) {
      res.data = res.data.data;
    }
    return res;
  },
  //handles the error and return response as error.
  (err) => {
    if (err.response?.status === 401) {
      // Some services return 401 instead of 403 for forbidden (missing AccessDeniedHandler).
      // Only force-logout when the JWT is genuinely absent or expired — not on every 401.
      if (isTokenExpiredOrMissing()) {
        localStorage.removeItem('bc360_token');
        localStorage.removeItem('bc360_user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);//Returns promise inorder to preserve the chain of axios as Client is used in every other service.
  }
);

export default client;
