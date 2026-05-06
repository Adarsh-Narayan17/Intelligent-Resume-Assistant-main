
import mongoose, { Schema, Document } from 'mongoose';
export interface ExperienceEntry {
  company: string;
  role: string;
  duration: string;
  description: string;
}

export interface EducationEntry {
  institution: string;
  degree: string;
  year: string;
}

export interface ResumeStructured {
  name: string;
  email: string;
  phone: string;
  skills: string[];
  experience: ExperienceEntry[];
  education: EducationEntry[];
  summary: string;
}

export interface ConversationMessage {
  role: 'user' | 'assistant' | 'tool' | 'system';
  content: string;
  toolCallId?: string;   
  toolName?: string;     
  timestamp: Date;
}


export interface AgentResponse {
  answer: string;
  confidence: number;    
  source: 'resume' | 'inference';
  missing_data: string[];
}

export interface ISession extends Document {
  sessionId: string;
  resumeRaw: string;
  resumeStructured: ResumeStructured;
  messages: ConversationMessage[];
  createdAt: Date;
  updatedAt: Date;
}


const ExperienceSchema = new Schema<ExperienceEntry>(
  {
    company: String,
    role: String,
    duration: String,
    description: String,
  },
  { _id: false }
);

const EducationSchema = new Schema<EducationEntry>(
  {
    institution: String,
    degree: String,
    year: String,
  },
  { _id: false }
);

const MessageSchema = new Schema<ConversationMessage>(
  {
    role: {
      type: String,
      enum: ['user', 'assistant', 'tool', 'system'],
      required: true,
    },
    content: { type: String, required: true },
    toolCallId: { type: String },
    toolName: { type: String },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const SessionSchema = new Schema<ISession>(
  {
    sessionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    resumeRaw: {
      type: String,
      required: true,
    },
    resumeStructured: {
      name: String,
      email: String,
      phone: String,
      skills: [String],
      experience: [ExperienceSchema],
      education: [EducationSchema],
      summary: String,
    },
    messages: [MessageSchema],
  },
  {
    timestamps: true,
  }
);

export const Session = mongoose.model<ISession>('Session', SessionSchema);