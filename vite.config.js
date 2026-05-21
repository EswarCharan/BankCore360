import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const GATEWAY = 'http://localhost:9080';

// Several proxy prefixes (/customers, /accounts, /transactions, /loans, /admin, …)
// double as SPA route paths. Without this bypass, direct URL entry or a reload
// on any of those paths gets forwarded to the gateway and returns JSON instead of
// index.html, so the React app never mounts. Axios sends `Accept: application/json,
// text/plain, */*` and EventSource sends `text/event-stream` — neither matches
// `text/html`, so XHR/fetch/SSE still proxy normally.
const apiProxy = {
  target: GATEWAY,
  changeOrigin: true,
  bypass(req) {
    if (req.method === 'GET' && req.headers.accept?.includes('text/html')) {
      return req.originalUrl ?? req.url;
    }
  },
};

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/auth':             apiProxy,
      '/users':            apiProxy,
      '/branches':         apiProxy,
      '/customers':        apiProxy,
      '/accounts':         apiProxy,
      '/account-requests': apiProxy,
      '/transactions':     apiProxy,
      '/loans':            apiProxy,
      '/csr':              apiProxy,
      '/officer':          apiProxy,
      '/admin':            apiProxy,
      '/notifications':    apiProxy,
    },
  },
});
