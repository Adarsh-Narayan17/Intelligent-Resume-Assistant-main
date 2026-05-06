

import { genAI, GEMINI_MODEL } from '../config/gemini';
import { Session, AgentResponse, ConversationMessage } from '../models/Session';
import { toolDefinitions, executeTool } from './tools';
import { SchemaType, Content } from '@google/generative-ai';

const AGENT_RESPONSE_SCHEMA = {
  type: SchemaType.OBJECT,
  properties: {
    answer: { type: SchemaType.STRING, description: "The answer grounded strictly in the resume." },
    confidence: { type: SchemaType.NUMBER, description: "0.0 to 1.0" },
    source: { type: SchemaType.STRING, description: "resume or inference" },
    missing_data: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING }, description: "Data asked about but not found." },
  },
  required: ['answer', 'confidence', 'source', 'missing_data'],
};

function buildSystemPrompt(resumeRaw: string, resumeStructured: object): string {
  return `
You are a professional Hiring Assistant AI. Your SOLE purpose is to answer questions about the candidate's resume.

STRICT RULES:
1. You MUST base every answer STRICTLY on the provided resume context below.
2. You MUST NEVER fabricate, hallucinate, infer, or guess information not present in the resume.
3. If information is not explicitly present in the resume, you MUST use the phrase "Not mentioned in resume" in your answer.
4. Set "source" to "resume" only if the data is directly stated.
5. Set "source" to "inference" if you are drawing a reasonable conclusion from resume data.
6. "confidence" must reflect how certain you are: 1.0 = explicitly stated, 0.5 = inferred, 0.1 = not found.
7. "missing_data" must list every piece of information the user asked about that is not in the resume.

--- RESUME CONTEXT START ---
${resumeRaw}
--- RESUME CONTEXT END ---

--- STRUCTURED SUMMARY ---
${JSON.stringify(resumeStructured, null, 2)}
--- STRUCTURED SUMMARY END ---
`.trim();
}

export async function runAgentTurn(
  sessionId: string,
  userMessage: string
): Promise<AgentResponse> {
  const session = await Session.findOne({ sessionId });
  if (!session) throw new Error(`Session not found: ${sessionId}`);

  session.messages.push({
    role: 'user',
    content: userMessage,
    timestamp: new Date(),
  });

  const systemInstruction = buildSystemPrompt(session.resumeRaw, session.resumeStructured);

  const history: Content[] = session.messages
    .filter((m) => m.role !== 'system')
    .map((m) => {
      if (m.role === 'tool') {
        return {
          role: 'function',
          parts: [{ functionResponse: { name: m.toolName || 'unknown', response: JSON.parse(m.content) } }],
        };
      }
      return {
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.content }],
      };
    });
  const chat = genAI.getGenerativeModel({
    model: GEMINI_MODEL,
    systemInstruction,
    tools: [{ functionDeclarations: toolDefinitions }],
    generationConfig: {
      temperature: 0.2,
   
    },
  }).startChat({ history: history.slice(0, -1) }); 

  let finalResponse: AgentResponse | null = null;
  const MAX_TOOL_ITERATIONS = 5;
  let iteration = 0;
  let currentInput: Content | string = userMessage;

  while (iteration < MAX_TOOL_ITERATIONS) {
    iteration++;
    
    const instructionString = `\n\nReturn ONLY a JSON object matching this schema: {"answer": "string", "confidence": number, "source": "resume"|"inference", "missing_data": ["string"]}`;
    
    let msgToSend = typeof currentInput === 'string' ? currentInput + instructionString : currentInput;
    
    const result = await chat.sendMessage(msgToSend as any);
    const response = result.response;
    
    const functionCalls = response.functionCalls();
    if (functionCalls && functionCalls.length > 0) {
      const toolCall = functionCalls[0];
      console.log(`🔧 Executing tool: ${toolCall.name}`, toolCall.args);
      
      const toolResult = executeTool(toolCall.name, toolCall.args);
      console.log(`✅ Tool result:`, toolResult);

      session.messages.push({
        role: 'tool',
        content: JSON.stringify(toolResult),
        toolCallId: 'gemini-tool',
        toolName: toolCall.name,
        timestamp: new Date(),
      });
      currentInput = {
        role: 'function',
        parts: [{
          functionResponse: {
            name: toolCall.name,
            response: toolResult,
          }
        }]
      };
      continue;
    }
    const textResponse = response.text();
    if (textResponse) {
      try {
        const jsonString = textResponse.replace(/```json/g, '').replace(/```/g, '').trim();
        finalResponse = JSON.parse(jsonString) as AgentResponse;
      } catch (e) {
        console.error("Failed to parse Gemini response as JSON:", textResponse);
        finalResponse = {
          answer: textResponse,
          confidence: 0.5,
          source: 'inference',
          missing_data: [],
        };
      }
      break;
    }

    break;
  }

  if (!finalResponse) {
    finalResponse = {
      answer: 'I was unable to generate a response. Please try again.',
      confidence: 0,
      source: 'inference',
      missing_data: [],
    };
  }

  session.messages.push({
    role: 'assistant',
    content: JSON.stringify(finalResponse),
    timestamp: new Date(),
  });

  await session.save();
  return finalResponse;
}