
import { FunctionDeclaration, SchemaType } from '@google/generative-ai';


export interface SkillMatchResult {
  matched: string[];
  missing: string[];
  score: number;
}

export function analyzeSkillMatch(
  resumeSkills: string[],
  requiredSkills: string[]
): SkillMatchResult {
  if (requiredSkills.length === 0) {
    return { matched: [], missing: [], score: 0 };
  }

  const normalised = (arr: string[]) => arr.map((s) => s.toLowerCase().trim());
  const resumeSet = new Set(normalised(resumeSkills));

  const matched: string[] = [];
  const missing: string[] = [];

  for (const skill of requiredSkills) {
    const lower = skill.toLowerCase().trim();
    const isMatch = resumeSet.has(lower) || [...resumeSet].some((s) => s.includes(lower) || lower.includes(s));
    if (isMatch) {
      matched.push(skill);
    } else {
      missing.push(skill);
    }
  }

  const score = parseFloat((matched.length / requiredSkills.length).toFixed(2));
  return { matched, missing, score };
}

export interface MissingKeywordsResult {
  missingKeywords: string[];
  suggestions: string[];
}

export function extractMissingKeywords(
  resumeText: string,
  jobDescription: string
): MissingKeywordsResult {
  const wordPattern = /\b[a-zA-Z]{4,}\b/g;

  const resumeWords = new Set(
    (resumeText.match(wordPattern) ?? []).map((w) => w.toLowerCase())
  );
  const jdWords = new Set(
    (jobDescription.match(wordPattern) ?? []).map((w) => w.toLowerCase())
  );

  const stopWords = new Set([
    'that', 'with', 'have', 'this', 'will', 'your', 'from', 'they',
    'would', 'there', 'their', 'what', 'about', 'which', 'when', 'make',
    'like', 'time', 'just', 'know', 'take', 'people', 'into', 'year',
    'good', 'some', 'could', 'them', 'than', 'then', 'look', 'only',
    'come', 'over', 'also', 'back', 'after', 'work', 'first', 'well',
  ]);

  const missingKeywords: string[] = [];
  for (const word of jdWords) {
    if (!resumeWords.has(word) && !stopWords.has(word)) {
      missingKeywords.push(word);
    }
  }

  const suggestions = missingKeywords
    .sort((a, b) => b.length - a.length)
    .slice(0, 20);

  return { missingKeywords, suggestions };
}


export const toolDefinitions: FunctionDeclaration[] = [
  {
    name: 'analyzeSkillMatch',
    description: 'Compares the candidate\'s resume skills against a list of required skills from a job description. Returns matched skills, missing skills, and a match score between 0 and 1.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        resumeSkills: {
          type: SchemaType.ARRAY,
          items: { type: SchemaType.STRING },
          description: 'List of skills extracted from the candidate\'s resume.',
        },
        requiredSkills: {
          type: SchemaType.ARRAY,
          items: { type: SchemaType.STRING },
          description: 'List of required skills from the job description or user query.',
        },
      },
      required: ['resumeSkills', 'requiredSkills'],
    },
  },
  {
    name: 'extractMissingKeywords',
    description: 'Identifies important keywords from a job description that are absent from the resume text.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        resumeText: {
          type: SchemaType.STRING,
          description: 'The full raw text of the candidate\'s resume.',
        },
        jobDescription: {
          type: SchemaType.STRING,
          description: 'The job description text to compare against.',
        },
      },
      required: ['resumeText', 'jobDescription'],
    },
  },
];


export function executeTool(
  name: string,
  args: Record<string, any>
): any {
  switch (name) {
    case 'analyzeSkillMatch': {
      return analyzeSkillMatch(
        args['resumeSkills'] as string[],
        args['requiredSkills'] as string[]
      );
    }
    case 'extractMissingKeywords': {
      return extractMissingKeywords(
        args['resumeText'] as string,
        args['jobDescription'] as string
      );
    }
    default:
      return { error: `Unknown tool: ${name}` };
  }
}