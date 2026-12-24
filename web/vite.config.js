// Sends /api requests to the Express server during development.
const proxy = { '/api': 'http://localhost:3000' };
export default {
  server: { proxy },
  preview: { proxy },
  build: { rollupOptions: { input: ['index.html', 'admin.html', 'shop.html'] } },
};
