import http from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const folder = dirname(fileURLToPath(import.meta.url));
const root = existsSync(resolve(folder, 'browser/index.html'))
  ? resolve(folder, 'browser')
  : resolve(folder, 'dist/subidha/browser');
if (!existsSync(resolve(root, 'index.html'))) {
  console.error('Build the portal with npm run build first.');
  process.exit(1);
}
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.jpeg': 'image/jpeg', '.png': 'image/png', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  try {
    if (!['GET','HEAD'].includes(req.method)) { res.writeHead(405).end(); return; }
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    let file = resolve(root, '.' + pathname);
    if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403).end(); return; }
    if (!extname(file) && (!existsSync(file) || statSync(file).isDirectory())) file = resolve(root,'index.html');
    if (!existsSync(file) || !statSync(file).isFile()) { res.writeHead(404).end(); return; }
    res.writeHead(200, {'Content-Type':types[extname(file)] || 'application/octet-stream'});
    if (req.method === 'HEAD') res.end();
    else createReadStream(file).on('error',()=>res.destroy()).pipe(res);
  } catch { res.writeHead(400).end(); }
});
const port = Number(process.env.PORT || 4200);
server.on('error', error=>{ console.error(error.message); process.exitCode=1; });
server.listen(port,'127.0.0.1',()=>console.log('Suvidha Portal: http://127.0.0.1:'+port+'  (Ctrl+C to stop)'));
