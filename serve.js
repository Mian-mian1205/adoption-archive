// 本機預覽用的小伺服器：node serve.js → http://127.0.0.1:8790
// 另外模擬 GitHub 的檔案 API（/__gh/...），讓管理模式可以在本機先試用，存檔會直接寫進這個資料夾。
// 只允許寫入 data/、img/ponies/ 和分享頁（p/、img/share/）。
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = __dirname, port = 8790;
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const sha = buf => crypto.createHash('sha1').update(buf).digest('hex');
const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };

function mockGitHub(req, res, p) {
  if (!req.headers.authorization) return json(res, 401, { message: 'Requires authentication' });
  const m = p.match(/^\/__gh\/repos\/[^/]+\/[^/]+(?:\/contents\/(.+))?$/);
  if (!m) return json(res, 404, { message: 'Not Found' });
  if (!m[1]) return json(res, 200, { full_name: 'local/site', permissions: { push: true } });
  const rel = m[1], file = path.join(root, rel);
  if (!file.startsWith(root)) return json(res, 403, { message: 'Forbidden' });
  if (req.method === 'GET') {
    return fs.readFile(file, (err, buf) => err ? json(res, 404, { message: 'Not Found' })
      : json(res, 200, { path: rel, sha: sha(buf), encoding: 'base64', content: buf.toString('base64') }));
  }
  if (!/^(data\/|img\/ponies\/|img\/share\/|p\/)/.test(rel)) return json(res, 403, { message: '本機模擬只允許寫入 data/、img/ponies/、img/share/ 和 p/' });
  let body = '';
  req.on('data', c => (body += c));
  req.on('end', () => {
    let b; try { b = JSON.parse(body || '{}'); } catch { return json(res, 400, { message: 'Bad JSON' }); }
    const cur = fs.existsSync(file) ? sha(fs.readFileSync(file)) : null;
    if (req.method === 'PUT') {
      if (cur && b.sha !== cur) return json(res, 409, { message: 'sha does not match' });
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const buf = Buffer.from(b.content || '', 'base64');
      fs.writeFileSync(file, buf);
      console.log('[模擬存檔]', b.message, '→', rel);
      return json(res, cur ? 200 : 201, { content: { path: rel, sha: sha(buf) }, commit: { message: b.message } });
    }
    if (req.method === 'DELETE') {
      if (!cur) return json(res, 404, { message: 'Not Found' });
      if (b.sha !== cur) return json(res, 409, { message: 'sha does not match' });
      fs.unlinkSync(file);
      console.log('[模擬刪除]', b.message, '→', rel);
      return json(res, 200, { commit: { message: b.message } });
    }
    json(res, 405, { message: 'Method not allowed' });
  });
}

http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.startsWith('/__gh/')) return mockGitHub(req, res, p);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(root, p);
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': (types[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port));
