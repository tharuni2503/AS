import handler from '../server.cjs';

export default async function vercelHandler(req, res) {
  try {
    return await handler(req, res);
  } catch (error) {
    const message = error && error.message ? String(error.message) : String(error);
    console.error('[vercel] premium handler error:', message);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify({ ok: false, error: 'The site is temporarily unavailable.' }));
    } else if (!res.writableEnded) {
      res.end();
    }
  }
}
