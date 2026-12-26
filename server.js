const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_JSON = path.join(__dirname, 'data', 'valendor_evolaris.json');
const GDD_MD = path.join(__dirname, 'docs', 'Valendor_Evolaris_GDD.md');
const BALANCE_MD = path.join(__dirname, 'docs', 'Valendor_Evolaris_Balance_Report.md');
const FIREBASE_CFG = path.join(__dirname, 'firebase-applet-config.json');

app.use(express.static(PUBLIC_DIR, { maxAge: '1h' }));
app.use('/vendor/three', express.static(path.join(__dirname, 'node_modules', 'three', 'build'), { maxAge: '7d' }));
app.use('/vendor/three-addons', express.static(path.join(__dirname, 'node_modules', 'three', 'examples', 'jsm'), { maxAge: '7d' }));

app.get('/explorer', (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'explorer.html'));
});

app.get('/play', (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'play.html'));
});

app.get('/3d', (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'play3d.html'));
});

app.get('/tabletop', (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'tabletop.html'));
});

app.get('/pitch', (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'pitch.html'));
});

app.get('/encyclopedia', (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'encyclopedia.html'));
});

app.get('/story', (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'story.html'));
});

app.get('/api/story/pdf', (_req, res) => {
  const fullPath = path.join(PUBLIC_DIR, 'downloads', 'Valendor_Evolaris_Regeny_HUN.pdf');
  if (!fs.existsSync(fullPath)) return res.status(404).send('Story PDF not found');
  return res.download(fullPath, 'Valendor_Evolaris_Regeny_HUN.pdf');
});

app.get('/api/story/md', (_req, res) => {
  const mdPath = path.join(__dirname, 'docs', 'Valendor_Evolaris_Chronicle_HUN.md');
  if (!fs.existsSync(mdPath)) return res.status(404).send('Story Markdown not found');
  res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
  return res.sendFile(mdPath);
});

app.get('/api/3d/source-pack', (_req, res) => {
  const zipPath = path.join(PUBLIC_DIR, 'downloads', 'Valendor_3D_ImageTo3D_Pack.zip');
  if (!fs.existsSync(zipPath)) return res.status(404).send('3D source pack not found');
  return res.download(zipPath, 'Valendor_3D_ImageTo3D_Pack.zip');
});

app.get('/api/3d/source-image/:id', (req, res) => {
  const safeId = String(req.params.id || '').replace(/[^a-z0-9_]/gi, '');
  const imgPath = path.join(PUBLIC_DIR, 'assets', 'source3d', `${safeId}.jpg`);
  if (!safeId || !fs.existsSync(imgPath)) return res.status(404).send('Source image not found');
  return res.download(imgPath, `${safeId}.jpg`);
});

app.get('/api/encyclopedia/download', (_req, res) => {
  res.download(path.join(PUBLIC_DIR, 'encyclopedia.html'), 'Valendor_Evolaris_Encyclopedia_Offline.html');
});

app.get('/api/tabletop/rulebook-pdf', (req, res) => {
  const isEng = String(req.query.lang || '').toLowerCase() === 'eng';
  const fname = isEng ? 'Valendor_Evolaris_Rulebook_ENG.pdf' : 'Valendor_Evolaris_Rulebook_HUN.pdf';
  const fullPath = path.join(PUBLIC_DIR, 'downloads', fname);
  if (!fs.existsSync(fullPath)) {
    return res.status(404).send('Rulebook PDF not found');
  }
  return res.download(fullPath, fname);
});

app.get('/api/codex', (_req, res) => {
  if (!fs.existsSync(DATA_JSON)) {
    return res.status(404).json({ error: 'Codex data not found' });
  }
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  return res.sendFile(DATA_JSON);
});

app.get('/api/gdd', (_req, res) => {
  if (!fs.existsSync(GDD_MD)) {
    return res.status(404).send('GDD not found');
  }
  res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
  return res.sendFile(GDD_MD);
});

app.get('/api/balance', (_req, res) => {
  if (!fs.existsSync(BALANCE_MD)) {
    return res.status(404).send('Balance report not found');
  }
  res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
  return res.sendFile(BALANCE_MD);
});

app.get('/api/firebase-config', (_req, res) => {
  if (!fs.existsSync(FIREBASE_CFG)) {
    return res.status(404).json({ error: 'Cloud config not found' });
  }
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  return res.sendFile(FIREBASE_CFG);
});

app.get('/healthz', (_req, res) => {
  res.status(200).json({ status: 'ok', world: 'Valendor Evolaris' });
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Valendor Evolaris listening at http://localhost:${PORT}`);
});
