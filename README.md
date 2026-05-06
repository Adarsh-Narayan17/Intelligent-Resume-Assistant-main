# 🤖 Intelligent Resume Assistant

An agentic AI system that acts as a **Hiring Assistant** strictly grounded in an uploaded resume.

## Tech Stack
| Layer | Tech |
|---|---|
| Backend | Node.js + Express + TypeScript |
| LLM | Google Gemini 2.5 Flash (Structured Outputs + Function Calling) |
| Database | MongoDB (Mongoose) |
| File Parsing | multer + pdf-parse |
| Real-time | Socket.io + WebRTC |
| Frontend | React + Vite + TypeScript + Framer Motion |

---

## ⚡ Quick Start

### 1. Prerequisites
- Node.js 18+
- MongoDB (local: `mongod` or Atlas free tier)
- A **Google Gemini API key** — [get one here](https://aistudio.google.com/app/apikey)

### 2. Configure Environment
```bash
# In backend/
cp  .env
# Edit .env and fill in GEMINI_API_KEY and MONGODB_URI
```

### 3. Install Dependencies
```bash
# Backend
cd backend && npm install

# Frontend
cd ../frontend && npm install
```

### 4. Run Development Servers
```bash
# Terminal 1 — Backend (port 5000)
cd backend && npm run dev

# Terminal 2 — Frontend (port 5173)
cd frontend && npm run dev
```

Open **http://localhost:5173** in your browser.

---

## 🏗️ Architecture

```
backend/src/
├── server.ts              ← Express + Socket.io bootstrap
├── config/
│   ├── db.ts              ← MongoDB connection (with retry)
│   └── gemini.ts          ← Gemini SDK singleton
├── models/
│   └── Session.ts         ← Mongoose schema (resume + messages)
├── middleware/
│   └── upload.ts          ← multer (PDF/txt, 10MB limit)
├── services/
│   ├── resumeParser.ts    ← PDF extraction + LLM structured extraction
│   ├── tools.ts           ← analyzeSkillMatch + extractMissingKeywords
│   └── agent.ts           ← Agentic loop (tool calling + structured output)
├── routes/
│   ├── resume.ts          ← /upload, /chat, /session/:id
│   └── health.ts          ← /health
└── signaling/
    └── webrtc.ts          ← Socket.io WebRTC signaling relay

frontend/src/
├── App.tsx                ← Three-tab layout (Upload | Chat | Voice)
├── hooks/
│   ├── useChat.ts         ← Chat state + API integration
│   └── useWebRTC.ts       ← RTCPeerConnection lifecycle
└── components/
    ├── UploadZone.tsx     ← Drag-and-drop file upload
    ├── ChatWindow.tsx     ← Message list + input
    ├── MessageBubble.tsx  ← User/assistant bubble renderer
    ├── MetadataPanel.tsx  ← Confidence bar + source badge + missing data
    └── VoiceRoom.tsx      ← WebRTC audio controls
```

---

## 🤖 Agentic Features

### Guardrails
Every LLM call injects a strict system prompt:
> *"You MUST base every answer STRICTLY on the provided resume context. NEVER fabricate or guess. State 'Not mentioned in resume' if data is absent."*

### Tool Calling
The agent autonomously decides when to call:
| Tool | Trigger | Output |
|---|---|---|
| `analyzeSkillMatch` | User asks about role fit | `{matched[], missing[], score}` |
| `extractMissingKeywords` | User asks about resume gaps | `{missingKeywords[], suggestions[]}` |

### Structured Output
Every response is enforced via Gemini JSON Mode / Schema:
```json
{
  "answer": "string",
  "confidence": 0.0–1.0,
  "source": "resume | inference",
  "missing_data": ["string"]
}
```

---

## 🎙 WebRTC Voice (Phase 3)

- Open **two browser tabs** and navigate to the Voice tab
- Use the **same Room ID** in both tabs
- Click **"Start Audio Connection"** in both
- Direct P2P audio will be established (signaling only goes through the server)
- No STT/TTS — pure transport layer

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/resume/upload` | Upload PDF/txt resume |
| `POST` | `/api/resume/chat` | Send message to agent |
| `GET` | `/api/resume/session/:id` | Get session history |
| `GET` | `/api/health` | Health check |

---

## ⚠️ Before Going to Production
- Add TURN servers to `ICE_SERVERS` in `useWebRTC.ts` for cross-network WebRTC
- Use MongoDB Atlas or a managed DB — not local `mongod`
- Store `GEMINI_API_KEY` in a secrets manager, not `.env` files
- Add rate limiting (e.g., `express-rate-limit`) to the chat endpoint
