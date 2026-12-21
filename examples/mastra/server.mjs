// Serves the example page and its MCP endpoint from the same loopback origin.
import { createServer } from 'node:http';
import { createServer as createViteServer } from 'vite';
import { serveTools } from './mcp.mjs';

const host = '127.0.0.1';
const port = 7108;
const origin = `http://${host}:${port}`;
const vite = await createViteServer({ server: { middlewareMode: true, hmr: false } });

createServer((req, res) => {
  const url = new URL(req.url ?? '/', origin);
  if (url.pathname !== '/api/mcp') {
    vite.middlewares(req, res);
    return;
  }

  if (req.headers.origin && req.headers.origin !== origin) {
    res.writeHead(403).end();
    return;
  }

  serveTools(req, res, url).catch((error) => {
    console.error(error);
    if (!res.headersSent) {
      res.writeHead(500);
    }
    res.end();
  });
}).listen(port, host, () => console.log(`Mastra example: ${origin}`));
