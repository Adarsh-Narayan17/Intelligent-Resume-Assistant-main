
import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { upload } from '../middleware/upload';
import { parseResume } from '../services/resumeParser';
import { runAgentTurn } from '../services/agent';
import { Session } from '../models/Session';

export const resumeRouter = Router();

// ── POST /api/resume/upload ────

resumeRouter.post(
  '/upload',
  upload.single('resume'), 
  async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'No file uploaded. Please attach a PDF or .txt file.' });
        return;
      }

      const { path: filePath, mimetype } = req.file;

      // Parse the file: extract raw text and structured data via LLM.
      console.log(`📄 Parsing resume: ${req.file.originalname}`);
      const { raw, structured } = await parseResume(filePath, mimetype);

      if (!raw || raw.trim().length === 0) {
        res.status(422).json({ error: 'Could not extract text from the uploaded file.' });
        return;
      }

      // Create a new session document in MongoDB.
      const sessionId = uuidv4();
      const session = new Session({
        sessionId,
        resumeRaw: raw,
        resumeStructured: structured,
        messages: [],
      });
      await session.save();

      console.log(`✅ Session created: ${sessionId} for ${structured.name || 'Unknown'}`);

      res.status(200).json({
        sessionId,
        candidate: structured.name || 'Unknown',
        skills: structured.skills,
        message: 'Resume uploaded and processed successfully. You can now start chatting.',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Upload failed.';
      console.error('Upload error:', message);
      res.status(500).json({ error: message });
    }
  }
);

// ── POST /api/resume/chat ──

resumeRouter.post('/chat', async (req: Request, res: Response) => {
  try {
    const { sessionId, message } = req.body as {
      sessionId?: string;
      message?: string;
    };

    if (!sessionId || !message) {
      res.status(400).json({ error: 'Both sessionId and message are required.' });
      return;
    }

    if (message.trim().length === 0) {
      res.status(400).json({ error: 'Message cannot be empty.' });
      return;
    }

    console.log(`💬 Chat [${sessionId}]: "${message}"`);

    // Run the agentic loop — this handles tool calling + structured output.
    const agentResponse = await runAgentTurn(sessionId, message);

    res.status(200).json(agentResponse);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Chat request failed.';
    console.error('Chat error:', message);

    if (message.includes('Session not found')) {
      res.status(404).json({ error: message });
    } else {
      res.status(500).json({ error: message });
    }
  }
});

resumeRouter.get('/session/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const session = await Session.findOne({ sessionId: id }).lean();

    if (!session) {
      res.status(404).json({ error: `Session not found: ${id}` });
      return;
    }

    res.status(200).json({
      sessionId: session.sessionId,
      candidate: session.resumeStructured,
      messages: session.messages,
      createdAt: session.createdAt,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Session retrieval failed.';
    console.error('Session error:', message);
    res.status(500).json({ error: message });
  }
});