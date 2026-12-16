import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';

const types = {html:'text/html',css:'text/css',mjs:'text/javascript',js:'text/javascript',
  webmanifest:'application/manifest+json',png:'image/png'};
const files = new Set(['index.html','style.css','app.mjs','style-engine.mjs','storage.mjs',
  'sw.js','manifest.webmanifest','icon-192.png','icon-512.png']);
const port = Number(process.argv[2] ?? 8000);
const prefix = process.argv[3] ?? '/';
createServer(async (request,response) => {
  const path = new URL(request.url,'http://localhost').pathname;
  const file = path === prefix ? 'index.html' : path.slice(prefix.length);
  if (!path.startsWith(prefix) || !files.has(file)) {
    response.writeHead(404).end('File not found');
    return;
  }
  try {
    const body = await readFile(new URL(file,import.meta.url));
    response.writeHead(200,{'Content-Type':types[file.split('.').pop()],'Cache-Control':'no-cache'}).end(body);
  } catch {
    response.writeHead(500).end('Could not read the app file');
  }
}).listen(port,'127.0.0.1',() => console.log('http://127.0.0.1:' + port + prefix));
