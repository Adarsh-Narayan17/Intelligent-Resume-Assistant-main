import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import cors from 'cors';
import { Server as SocketIOServer } from 'socket.io';

import { connectDB } from './config/db';
import { resumeRouter } from './routes/resume';
import { healthRouter } from './routes/health';
import { registerWebRTCHandlers } from './signaling/webrtc';

const app = express();
const PORT = parseInt(process.env.PORT ?? '5000', 10);

const allowedOrigins = [
  process.env.CORS_ORIGIN,
  'http://localhost:5173',
].filter((origin): origin is string => Boolean(origin));

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/api/health', healthRouter);
app.use('/api/resume', resumeRouter);

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Route not found.' });
});
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({ error: err.message ?? 'Internal server error.' });
});

const httpServer = http.createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: allowedOrigins,
    credentials: true,
  },
  transports: ['websocket', 'polling'],
});

registerWebRTCHandlers(io);
async function start(): Promise<void> {
  await connectDB();

  httpServer.listen(PORT, () => {
    console.log(`
Intelligent Resume Assistant Backend
Server running on port ${PORT}
WebSocket enabled
Model: ${process.env.GEMINI_MODEL ?? 'gemini-2.5-flash'}
    `);
  });
}

start().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
