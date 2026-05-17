const express = require('express');
const path = require('path');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();
const dist = path.join(__dirname, 'dist', 'my-eta-planning-frontend');
const apiTarget = process.env.API_TARGET_URL || 'http://localhost:3000';

app.use(
  '/api',
  createProxyMiddleware({
    target: apiTarget,
    changeOrigin: true,
  }),
);
app.use(express.static(dist));
app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
app.listen(process.env.PORT || 8080);
