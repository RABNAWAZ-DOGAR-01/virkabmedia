// Serves the repo root over HTTP so the original HTTrack mirror under
// shinta.framer.media/ can be opened in a browser as a reference.
//
// The mirror's markup still points at framerusercontent.com for its JS
// runtime, so with network access the original renders *with* its
// animations and scroll effects — which is what makes it usable as a
// side-by-side reference for the React app (see scripts/compare.mjs).
//
//   node scripts/serve-original.mjs        # http://localhost:4180/shinta.framer.media/index.html
import http from 'http';
import fs from 'fs';
import path from 'path';

const PORT = Number(process.env.PORT) || 4180;
const ROOT = process.cwd();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
};

http
  .createServer((req, res) => {
    const urlPath = decodeURIComponent(req.url.split('?')[0]);
    const filePath = path.join(ROOT, urlPath);
    // Refuse to serve outside the repo root.
    if (!filePath.startsWith(ROOT)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    fs.stat(filePath, (err, stat) => {
      if (err || stat.isDirectory()) {
        res.writeHead(404).end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
  })
  .listen(PORT, () => {
    console.log(`Original mirror: http://localhost:${PORT}/shinta.framer.media/index.html`);
  });
