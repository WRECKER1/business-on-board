// Vercel entry point: every page request is sent here (see vercel.json).
import { start } from '../lib/start.js';

let ready;
export default async function handler(req, res) {
  try {
    ready ??= start(process.env);
    return (await ready).app(req, res);
  } catch (e) {
    ready = undefined; // try again on the next request
    console.error(e);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.end(e.missing ? `Setup is not finished. Add these in Vercel > Settings > Environment Variables, then redeploy: ${e.missing.join(', ')}` : 'The site is temporarily unavailable. Please try again shortly.');
  }
}
