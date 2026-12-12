import type {
  ActivityLog,
  DifficultyLevel,
  LearningRecommendations,
  QuestionType,
  Quiz,
  QuizAttempt,
  QuizQuestion,
  QuizResult,
  StudyMaterial,
  User,
  UserPerformance,
  UserRole,
} from '../types';

let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null) {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }
  return data as T;
}

export const api = {
  getBootstrapStatus: () =>
    request<{ adminExists: boolean; envPasscodeConfigured: boolean }>(
      '/auth/bootstrap-status'
    ),

  register: (payload: {
    fullName: string;
    email: string;
    password: string;
    role: 'student' | 'teacher';
    institution?: string;
    preferredLanguage?: string;
  }) =>
    request<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  claimAdmin: (payload: { fullName: string; email: string; password: string }) =>
    request<{ token: string; user: User }>('/auth/claim-admin', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  me: () => request<{ user: User }>('/auth/me'),

  updateProfile: (payload: {
    fullName?: string;
    institution?: string;
    bio?: string;
    preferredLanguage?: string;
    studyGoal?: string;
  }) =>
    request<{ user: User }>('/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    request<{ message: string }>('/profile/password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  uploadDocument: (formData: FormData) =>
    request<{ material: StudyMaterial }>('/documents/upload', {
      method: 'POST',
      body: formData,
    }),

  listDocuments: () => request<{ materials: StudyMaterial[] }>('/documents'),

  deleteDocument: (id: string) =>
    request<{ message: string }>(`/documents/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  generateQuiz: (payload: {
    topic?: string;
    title?: string;
    sourceType?: 'topic' | 'text' | 'document' | 'practice';
    sourceText?: string;
    materialId?: string;
    numQuestions: number;
    difficulty: DifficultyLevel;
    questionType: QuestionType;
    timeLimitMinutes: number;
    language: string;
    isPublished?: boolean;
  }) =>
    request<{ quiz: Quiz; questions: QuizQuestion[] }>('/quizzes/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listQuizzes: () => request<{ quizzes: Quiz[] }>('/quizzes'),

  getQuizByShareCode: (shareCode: string) =>
    request<{ quiz: Quiz }>(`/quizzes/shared/${encodeURIComponent(shareCode)}`),

  getQuiz: (id: string) =>
    request<{ quiz: Quiz; questions: QuizQuestion[] }>(
      `/quizzes/${encodeURIComponent(id)}`
    ),

  updateQuiz: (
    id: string,
    payload: { isPublished?: boolean; title?: string; description?: string }
  ) =>
    request<{ quiz: Quiz }>(`/quizzes/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteQuiz: (id: string) =>
    request<{ message: string }>(`/quizzes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  startAttempt: (quizId: string, adaptiveOverride?: boolean) =>
    request<{ attempt: QuizAttempt; quiz: Quiz; questions: QuizQuestion[] }>(
      '/attempts/start',
      {
        method: 'POST',
        body: JSON.stringify({ quizId, adaptiveOverride }),
      }
    ),

  getAdaptiveNextQuestion: (
    attemptId: string,
    currentAnswers: Record<string, string>
  ) =>
    request<{
      question: QuizQuestion;
      adaptedToDifficulty: 'Easy' | 'Medium' | 'Hard';
      runningAccuracy: number;
    }>(`/attempts/${encodeURIComponent(attemptId)}/adaptive-next`, {
      method: 'POST',
      body: JSON.stringify({ currentAnswers }),
    }),

  submitAttempt: (
    attemptId: string,
    payload: {
      answers: Record<string, string>;
      markedForReview: string[];
      timeSpentSeconds: number;
    }
  ) =>
    request<{ result: QuizResult }>(
      `/attempts/${encodeURIComponent(attemptId)}/submit`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  listAttempts: () => request<{ results: QuizResult[] }>('/attempts'),

  getResult: (attemptId: string) =>
    request<{ result: QuizResult }>(`/results/${encodeURIComponent(attemptId)}`),

  practiceMistakes: (attemptId: string) =>
    request<{ quiz: Quiz }>(
      `/results/${encodeURIComponent(attemptId)}/practice-mistakes`,
      { method: 'POST' }
    ),

  explainAnswer: (attemptId: string, questionId: string) =>
    request<{ explanation: string }>('/ai/explain', {
      method: 'POST',
      body: JSON.stringify({ attemptId, questionId }),
    }),

  getRecommendations: () =>
    request<{ recommendations: LearningRecommendations }>('/ai/recommendations', {
      method: 'POST',
      body: JSON.stringify({}),
    }),

  askAssistant: (payload: {
    topic: string;
    question: string;
    history: Array<{ role: 'user' | 'assistant'; content: string }>;
    activeQuizContext?: string;
  }) =>
    request<{ reply: string }>('/ai/assistant', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getStudentDashboard: () =>
    request<{
      stats: {
        quizzesCompleted: number;
        averageScore: number;
        topicsStudied: number;
        weakTopicsCount: number;
        recentMistakesCount: number;
      };
      performances: UserPerformance[];
      weakTopics: UserPerformance[];
      recentResults: QuizResult[];
      myQuizzes: Quiz[];
      sharedQuizzes: Quiz[];
    }>('/dashboard/student'),

  getTeacherDashboard: () =>
    request<{
      stats: {
        createdQuizzes: number;
        publishedQuizzes: number;
        studyMaterials: number;
        studentAttempts: number;
        classAverage: number;
      };
      quizzes: Quiz[];
      materials: StudyMaterial[];
      studentResults: QuizResult[];
    }>('/dashboard/teacher'),

  getAdminOverview: () =>
    request<{
      stats: {
        totalUsers: number;
        studentsCount: number;
        teachersCount: number;
        adminsCount: number;
        totalQuizzes: number;
        totalAttempts: number;
        totalMaterials: number;
        avgPlatformScore: number;
      };
      users: User[];
      quizzes: Quiz[];
      activityLogs: ActivityLog[];
    }>('/admin/overview'),

  adminUpdateUser: (
    userId: string,
    payload: { role?: UserRole; isActive?: boolean }
  ) =>
    request<{ user: User }>(`/admin/users/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  adminDeleteUser: (userId: string) =>
    request<{ message: string }>(`/admin/users/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
    }),
};
