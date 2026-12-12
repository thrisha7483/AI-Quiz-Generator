import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { DifficultyLevel, QuestionType } from './types.ts';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const MODEL_NAME = 'gemini-4-hydrogen';

export interface GeneratedQuestionPayload {
  type: 'mcq' | 'true_false' | 'fill_blank';
  difficulty: 'Easy' | 'Medium' | 'Hard';
  prompt: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  conceptTag: string;
}

export interface GeneratedQuizOutput {
  title: string;
  description: string;
  questions: GeneratedQuestionPayload[];
}

export async function generateQuizWithGemini(params: {
  topic: string;
  sourceText?: string;
  numQuestions: number;
  difficulty: DifficultyLevel;
  questionType: QuestionType;
  language: string;
  avoidStems?: string[];
  weakConcepts?: string[];
}): Promise<GeneratedQuizOutput> {
  const ai = getGeminiClient();

  const difficultyInstruction =
    params.difficulty === 'Adaptive'
      ? 'Generate a balanced mix of Easy, Medium, and Hard questions starting with Easy/Medium and progressing to Hard.'
      : `All questions should target the "${params.difficulty}" difficulty level.`;

  const typeInstruction =
    params.questionType === 'mixed'
      ? 'Use a thoughtful mix of "mcq", "true_false", and "fill_blank" questions.'
      : `Generate strictly "${params.questionType}" questions.`;

  const sourceBlock = params.sourceText?.trim()
    ? `\n\nSOURCE STUDY MATERIAL (base your questions strictly on the key concepts, facts, and reasoning in this material):\n"""\n${params.sourceText.slice(0, 28000)}\n"""`
    : '';

  const avoidBlock =
    params.avoidStems && params.avoidStems.length > 0
      ? `\n\nSMART DEDUPLICATION (DO NOT repeat or closely paraphrase any of these previously generated questions):\n${params.avoidStems
          .slice(0, 30)
          .map((s, i) => `${i + 1}. ${s}`)
          .join('\n')}`
      : '';

  const weakBlock =
    params.weakConcepts && params.weakConcepts.length > 0
      ? `\n\nTARGETED PRACTICE CONCEPTS (prioritize testing and reinforcing these weak concepts):\n${params.weakConcepts.join(', ')}`
      : '';

  const promptText = `You are an expert educational assessment designer. Create a high-quality, unambiguous quiz on the topic "${params.topic}".
Requirements:
- Language: Generate ALL titles, descriptions, prompts, options, answers, and explanations in ${params.language}.
- Total Questions: Exactly ${params.numQuestions} questions.
- Difficulty: ${difficultyInstruction}
- Question Type Rules: ${typeInstruction}
  - For "mcq": provide exactly 4 distinct plausible options in "options", and set "correctAnswer" to the EXACT string matching one of the 4 options.
  - For "true_false": provide exactly 2 options ["True", "False"] (or their exact equivalent in ${params.language}), and set "correctAnswer" to the exact winning option string.
  - For "fill_blank": include "_____" in the prompt where the missing word/phrase goes, provide an empty array [] for "options", and set "correctAnswer" to a concise, canonical 1-3 word answer.
- Each question must include a clear 2-3 sentence pedagogical "explanation" and a concise 1-3 word "conceptTag".
${sourceBlock}${avoidBlock}${weakBlock}`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: promptText,
    config: {
      systemInstruction:
        'You are QuizGen AI, a rigorous academic quiz generator. Always output strictly valid JSON matching the requested schema.',
      responseMimeType: 'application/json',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: 'Concise, engaging quiz title.',
          },
          description: {
            type: Type.STRING,
            description: 'One-sentence overview of what the quiz covers.',
          },
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                type: {
                  type: Type.STRING,
                  description: 'Must be one of: mcq, true_false, fill_blank',
                },
                difficulty: {
                  type: Type.STRING,
                  description: 'Must be one of: Easy, Medium, Hard',
                },
                prompt: {
                  type: Type.STRING,
                  description: 'The question text.',
                },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description:
                    '4 options for mcq, 2 options for true_false, empty array [] for fill_blank.',
                },
                correctAnswer: {
                  type: Type.STRING,
                  description: 'The exact correct answer string.',
                },
                explanation: {
                  type: Type.STRING,
                  description: 'Clear explanation of why the answer is correct.',
                },
                conceptTag: {
                  type: Type.STRING,
                  description: 'Short 1-3 word subtopic label.',
                },
              },
              required: [
                'type',
                'difficulty',
                'prompt',
                'options',
                'correctAnswer',
                'explanation',
                'conceptTag',
              ],
            },
          },
        },
        required: ['title', 'description', 'questions'],
      },
    },
  });

  const rawText = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawText) as GeneratedQuizOutput;

  if (!parsed.questions || !Array.isArray(parsed.questions) || parsed.questions.length === 0) {
    throw new Error('Gemini returned an empty question set. Please try again.');
  }

  const normalizedQuestions: GeneratedQuestionPayload[] = parsed.questions
    .slice(0, params.numQuestions)
    .map((q) => {
      const qType: 'mcq' | 'true_false' | 'fill_blank' =
        q.type === 'true_false' || q.type === 'fill_blank' ? q.type : 'mcq';
      const qDiff: 'Easy' | 'Medium' | 'Hard' =
        q.difficulty === 'Easy' || q.difficulty === 'Hard' ? q.difficulty : 'Medium';

      let options = Array.isArray(q.options) ? q.options.map((o) => String(o).trim()).filter(Boolean) : [];
      let correct = String(q.correctAnswer ?? '').trim();

      if (qType === 'mcq') {
        if (options.length < 2) {
          options = [correct || 'Option A', 'Option B', 'Option C', 'Option D'];
        }
        if (!options.includes(correct)) {
          options[0] = correct || options[0];
          correct = options[0];
        }
      } else if (qType === 'true_false') {
        if (options.length !== 2) {
          options = ['True', 'False'];
        }
        if (!options.includes(correct)) {
          correct = options[0];
        }
      } else {
        options = [];
      }

      return {
        type: qType,
        difficulty: qDiff,
        prompt: String(q.prompt ?? '').trim(),
        options,
        correctAnswer: correct,
        explanation: String(q.explanation ?? '').trim() || 'Review the core concept for this topic.',
        conceptTag: String(q.conceptTag ?? params.topic).trim().slice(0, 40),
      };
    });

  return {
    title: String(parsed.title || `${params.topic} Assessment`).trim(),
    description: String(
      parsed.description || `AI-generated ${params.difficulty} quiz on ${params.topic}.`
    ).trim(),
    questions: normalizedQuestions,
  };
}

export async function generateAdaptiveNextQuestion(params: {
  topic: string;
  targetDifficulty: 'Easy' | 'Medium' | 'Hard';
  questionType: QuestionType;
  language: string;
  existingStems: string[];
}): Promise<GeneratedQuestionPayload> {
  const result = await generateQuizWithGemini({
    topic: params.topic,
    numQuestions: 1,
    difficulty: params.targetDifficulty,
    questionType: params.questionType,
    language: params.language,
    avoidStems: params.existingStems,
  });
  return result.questions[0];
}

export async function explainAnswerWithGemini(params: {
  topic: string;
  questionPrompt: string;
  options: string[];
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  language?: string;
}): Promise<string> {
  const ai = getGeminiClient();

  const prompt = `A student just answered a quiz question on "${params.topic}".
Question: ${params.questionPrompt}
${params.options.length > 0 ? `Options: ${params.options.join(' | ')}` : ''}
Student's Answer: ${params.userAnswer || '(No answer submitted)'}
Correct Answer: ${params.correctAnswer}
Result: ${params.isCorrect ? 'Correct' : 'Incorrect'}

Provide a clear, encouraging, pedagogical explanation in ${params.language || 'English'} (3-5 concise sentences):
1. Explain why "${params.correctAnswer}" is correct.
2. ${
    params.isCorrect
      ? 'Reinforce the underlying principle and how to remember it.'
      : `Directly address why "${params.userAnswer || 'skipping'}" is incorrect or a common misconception.`
  }
3. Give a quick practical takeaway or memory tip.`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  return (response.text ?? '').trim() || 'Unable to generate explanation right now.';
}

export interface LearningRecommendationOutput {
  overallAssessment: string;
  weakTopicsAnalysis: Array<{
    topic: string;
    reason: string;
    actionPlan: string;
  }>;
  improvementSuggestions: string[];
  recommendedTopics: Array<{
    topic: string;
    difficulty: 'Easy' | 'Medium' | 'Hard';
    rationale: string;
  }>;
}

export async function generateRecommendationsWithGemini(params: {
  userName: string;
  performanceSummary: Array<{
    topic: string;
    averageScore: number;
    attemptsCount: number;
  }>;
  recentWeakConcepts: string[];
}): Promise<LearningRecommendationOutput> {
  const ai = getGeminiClient();

  const prompt = `Analyze the learning progress of student "${params.userName}" and provide personalized study recommendations.
Performance by Topic:
${JSON.stringify(params.performanceSummary, null, 2)}

Recent Missed Concepts:
${params.recentWeakConcepts.length > 0 ? params.recentWeakConcepts.join(', ') : 'None recorded yet'}

Return structured JSON with:
- overallAssessment: 2-sentence summary of progress and focus areas.
- weakTopicsAnalysis: up to 3 weak or developing topics with reason and concrete actionPlan.
- improvementSuggestions: 3-4 actionable study habits tailored to their scores.
- recommendedTopics: 3 specific follow-up quiz topics with suggested difficulty (Easy, Medium, or Hard) and rationale.`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          overallAssessment: { type: Type.STRING },
          weakTopicsAnalysis: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                topic: { type: Type.STRING },
                reason: { type: Type.STRING },
                actionPlan: { type: Type.STRING },
              },
              required: ['topic', 'reason', 'actionPlan'],
            },
          },
          improvementSuggestions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          recommendedTopics: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                topic: { type: Type.STRING },
                difficulty: { type: Type.STRING },
                rationale: { type: Type.STRING },
              },
              required: ['topic', 'difficulty', 'rationale'],
            },
          },
        },
        required: [
          'overallAssessment',
          'weakTopicsAnalysis',
          'improvementSuggestions',
          'recommendedTopics',
        ],
      },
    },
  });

  const text = (response.text ?? '{}').trim();
  return JSON.parse(text) as LearningRecommendationOutput;
}

export async function askStudyAssistantWithGemini(params: {
  topic: string;
  question: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  activeQuizContext?: string;
}): Promise<string> {
  const ai = getGeminiClient();

  const contextHint = params.activeQuizContext
    ? `\nThe student is currently reviewing or studying around: ${params.activeQuizContext}. Give helpful conceptual explanations without blindly spoiling active test answers if they ask for a direct answer key.`
    : '';

  const historyText = params.history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.content}`)
    .join('\n');

  const prompt = `Topic: ${params.topic}${contextHint}

Conversation so far:
${historyText}
Student: ${params.question}

Respond clearly, concisely, and helpfully as an expert AI Study Assistant. Use bullet points or brief examples when helpful.`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      systemInstruction:
        'You are the QuizGen AI Study Assistant, a patient and knowledgeable academic tutor.',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  return (response.text ?? '').trim() || 'I could not generate a study response. Please try rephrasing your question.';
}
