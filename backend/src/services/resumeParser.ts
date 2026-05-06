
import fs from 'fs';
import path from 'path';
import pdfParse from 'pdf-parse';
import { genAI, GEMINI_MODEL } from '../config/gemini';
import { ResumeStructured } from '../models/Session';
import { SchemaType } from '@google/generative-ai';


export async function extractRawText(filePath: string, mimetype: string): Promise<string> {
  const buffer = fs.readFileSync(filePath);

  if (mimetype === 'application/pdf') {
    const parsed = await pdfParse(buffer);
    return parsed.text;
  }

  return buffer.toString('utf-8');
}


export async function extractStructured(rawText: string): Promise<ResumeStructured> {
  const model = genAI.getGenerativeModel({
    model: GEMINI_MODEL,
    generationConfig: {
      temperature: 0,
      responseMimeType: 'application/json',
      responseSchema: {
        type: SchemaType.OBJECT,
        properties: {
          name: { type: SchemaType.STRING },
          email: { type: SchemaType.STRING },
          phone: { type: SchemaType.STRING },
          skills: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
          experience: {
            type: SchemaType.ARRAY,
            items: {
              type: SchemaType.OBJECT,
              properties: {
                company: { type: SchemaType.STRING },
                role: { type: SchemaType.STRING },
                duration: { type: SchemaType.STRING },
                description: { type: SchemaType.STRING },
              },
            },
          },
          education: {
            type: SchemaType.ARRAY,
            items: {
              type: SchemaType.OBJECT,
              properties: {
                institution: { type: SchemaType.STRING },
                degree: { type: SchemaType.STRING },
                year: { type: SchemaType.STRING },
              },
            },
          },
          summary: { type: SchemaType.STRING },
        },
      },
    },
  });

  const prompt = `
You are a precise resume data extraction engine.
Extract the required fields from the provided resume text.
If a field is not found, use an empty string or empty array — never guess.

Resume text:
${rawText.slice(0, 12000)}
  `.trim();

  try {
    const result = await model.generateContent(prompt);
    const raw = result.response.text();
    return JSON.parse(raw) as ResumeStructured;
  } catch (err) {
    console.error('Failed to extract structured data:', err);
    return {
      name: '',
      email: '',
      phone: '',
      skills: [],
      experience: [],
      education: [],
      summary: '',
    };
  }
}

export async function parseResume(
  filePath: string,
  mimetype: string
): Promise<{ raw: string; structured: ResumeStructured }> {
  const raw = await extractRawText(filePath, mimetype);
  const structured = await extractStructured(raw);

  try {
    fs.unlinkSync(filePath);
  } catch {
    console.warn(`Could not delete temp file: ${filePath}`);
  }

  return { raw, structured };
}