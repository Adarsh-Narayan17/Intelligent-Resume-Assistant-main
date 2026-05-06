import 'dotenv/config'; 
import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import cors from 'cors';
import { Server as SocketIOServer } from 'socket.io';

import { connectDB } from './config/db';
import { resumeRouter } from './routes/resume';
import { healthRouter } from './routes/health';
import { registerWebRTCHandlers } from './signaling/webrtc';

// ── Express App Setup ───

const app = express();
const PORT = parseInt(process.env.PORT ?? '5000', 10);
const CORS_ORIGIN = process.env.CORS_ORIGIN ?? 'http://localhost:5173';

// Allow the React dev server to call our API without CORS errors.
app.use(
  cors({
    origin: CORS_ORIGIN,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);

// Parse incoming JSON bodies (for chat requests etc.)
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// ── Routes ────

app.use('/api/health', healthRouter);
app.use('/api/resume', resumeRouter);

// 404 handler — catches any route not matched above.
app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Route not found.' });
});

// Global error handler — catches errors thrown by route handlers.
// Must have 4 parameters to be recognised as an error handler by Express.
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({ error: err.message ?? 'Internal server error.' });
});

// ── HTTP Server + Socket.io ───

const httpServer = http.createServer(app);

const io = new SocketIOServer(httpServer, {
  cors: {
    origin: CORS_ORIGIN,
    methods: ['GET', 'POST'],
    credentials: true,
  },
  // Prefer WebSocket transport for low-latency signaling.
  transports: ['websocket', 'polling'],
});

// Register all WebRTC signaling event handlers.
registerWebRTCHandlers(io);

// ── Start Server ────

async function start(): Promise<void> {
  // Connect to MongoDB before accepting any requests.
  await connectDB();

  httpServer.listen(PORT, () => {
    console.log(`

   Intelligent Resume Assistant Backend       
   HTTP  →  http://localhost:${PORT}                  
   WS    →  ws://localhost:${PORT}/webrtc           
   Model →  ${process.env.GEMINI_MODEL ?? 'gemini-2.5-flash'}
  -`);
  });
}

start().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});