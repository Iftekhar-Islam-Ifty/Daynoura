const express = require('express');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

const distDir = path.join(__dirname, 'dist');
const indexFile = path.join(distDir, 'index.html');

app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

app.use(express.static(distDir, { dotfiles: 'ignore' }));

app.use((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).end();
  }
  return res.sendFile(indexFile);
});

app.listen(PORT, HOST, () => {
  console.log(`Glow Planner listening at http://${HOST}:${PORT}`);
});
