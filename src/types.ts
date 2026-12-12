export type UserRole = 'student' | 'teacher' | 'admin';
export type QuestionType = 'mcq' | 'true_false' | 'fill_blank' | 'mixed';
export type DifficultyLevel = 'Easy' | 'Medium' | 'Hard' | 'Adaptive';

export type AppRoute =
  | { name: 'landing' }
  | { name: 'register' }
  | { name: 'login' }
  | { name: 'student-dashboard' }
  | { name: 'teacher-dashboard' }
  | { name: 'admin-dashboard' }
  | { name: 'generate'; initialTopic?: string; materialId?: string }
  | { name: 'upload' }
  | { name: 'instructions'; quizId: string }
  | { name: 'attempt'; quizId: string; adaptiveOverride?: boolean }
  | { name: 'result'; attemptId: string }
  | { name: 'analytics' }
  | { name: 'history' }
  | { name: 'profile' };

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  institution: string;
  bio: string;
  preferredLanguage: string;
  studyGoal: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Quiz {
  id: string;
  title: string;
  description: string;
  topic: string;
  difficulty: DifficultyLevel;
  questionType: QuestionType;
  numQuestions: number;
  timeLimitMinutes: number;
  language: string;
  sourceType: 'topic' | 'text' | 'document' | 'practice';
  materialId?: string;
  createdBy: string;
  creatorName: string;
  creatorRole: UserRole;
  isPublished: boolean;
  shareCode: string;
  isAdaptive: boolean;
  createdAt: string;
}

export interface QuizQuestion {
  id: string;
  quizId: string;
  orderIndex: number;
  type: 'mcq' | 'true_false' | 'fill_blank';
  difficulty: 'Easy' | 'Medium' | 'Hard';
  prompt: string;
  options: string[];
  conceptTag: string;
  correctAnswer?: string;
  explanation?: string;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  quizTitle: string;
  topic: string;
  userId: string;
  userName: string;
  status: 'in_progress' | 'completed';
  isAdaptive: boolean;
  questionIds: string[];
  answers: Record<string, string>;
  markedForReview: string[];
  startedAt: string;
  completedAt?: string;
  timeSpentSeconds: number;
}

export interface QuestionEvaluation {
  questionId: string;
  prompt: string;
  type: 'mcq' | 'true_false' | 'fill_blank';
  difficulty: 'Easy' | 'Medium' | 'Hard';
  options: string[];
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  explanation: string;
  aiDetailedExplanation?: string;
  conceptTag: string;
}

export interface QuizResult {
  id: string;
  attemptId: string;
  quizId: string;
  quizTitle: string;
  topic: string;
  userId: string;
  userName: string;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  percentage: number;
  timeSpentSeconds: number;
  feedbackSummary: string;
  weakConcepts: string[];
  evaluations: QuestionEvaluation[];
  createdAt: string;
}

export interface UserPerformance {
  id: string;
  userId: string;
  topic: string;
  attemptsCount: number;
  totalQuestions: number;
  totalCorrect: number;
  averageScore: number;
  lastScore: number;
  lastAttemptAt: string;
}

export interface StudyMaterial {
  id: string;
  title: string;
  fileName: string;
  fileType: 'pdf' | 'docx' | 'txt';
  fileSizeBytes: number;
  extractedText?: string;
  extractedTextPreview?: string;
  wordCount: number;
  uploadedBy: string;
  uploaderName: string;
  uploaderRole: UserRole;
  isShared: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  userRole: UserRole | 'system';
  action: string;
  details: string;
  createdAt: string;
}

export interface LearningRecommendations {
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
