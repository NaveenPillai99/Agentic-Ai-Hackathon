import { Router, type Response } from 'express';

export const eventsRouter = Router();

// Active SSE client connections
const clients = new Set<Response>();

// Ping keep-alive interval (15s)
setInterval(() => {
  clients.forEach((res) => {
    try {
      res.write(': ping\n\n');
    } catch {
      clients.delete(res);
    }
  });
}, 15_000);

/**
 * Broadcasts a real-time event to all connected SSE clients.
 */
export function emitCaseEvent(caseId: string, eventType: string, data?: unknown) {
  const payload = JSON.stringify({
    caseId,
    eventType,
    data,
    timestamp: new Date().toISOString(),
  });

  const sseMessage = `event: case_updated\ndata: ${payload}\n\n`;

  clients.forEach((res) => {
    try {
      res.write(sseMessage);
    } catch {
      clients.delete(res);
    }
  });
}

// GET /api/events/stream — Server-Sent Events stream connection
eventsRouter.get('/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // Disable proxy buffering

  res.write(`event: connected\ndata: ${JSON.stringify({ message: 'Connected to Care Mediator real-time stream' })}\n\n`);

  clients.add(res);

  req.on('close', () => {
    clients.delete(res);
  });
});
