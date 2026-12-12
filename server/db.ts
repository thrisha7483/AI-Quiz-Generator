import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  ActivityLog,
  DatabaseSchema,
  PublicUser,
  Quiz,
  QuizAttempt,
  QuizResult,
  StudyMaterial,
  User,
  UserPerformance,
  UserRole,
} from './types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'quizgen-db.json');

const EMPTY_DB: DatabaseSchema = {
  users: [],
  quizzes: [],
  questions: [],
  quizAttempts: [],
  quizResults: [],
  userPerformance: [],
  studyMaterials: [],
  activityLogs: [],
  meta: {
    adminClaimed: false,
  },
};

let dbState: DatabaseSchema = loadDatabase();
let writeChain: Promise<void> = Promise.resolve();

function loadDatabase(): DatabaseSchema {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(EMPTY_DB, null, 2), 'utf-8');
      return structuredClone(EMPTY_DB);
    }
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      quizzes: Array.isArray(parsed.quizzes) ? parsed.quizzes : [],
      questions: Array.isArray(parsed.questions) ? parsed.questions : [],
      quizAttempts: Array.isArray(parsed.quizAttempts) ? parsed.quizAttempts : [],
      quizResults: Array.isArray(parsed.quizResults) ? parsed.quizResults : [],
      userPerformance: Array.isArray(parsed.userPerformance) ? parsed.userPerformance : [],
      studyMaterials: Array.isArray(parsed.studyMaterials) ? parsed.studyMaterials : [],
      activityLogs: Array.isArray(parsed.activityLogs) ? parsed.activityLogs : [],
      meta: {
        adminClaimed: Boolean(parsed.meta?.adminClaimed),
      },
    };
  } catch (err) {
    console.error('Failed to load database file, starting with clean store:', err);
    return structuredClone(EMPTY_DB);
  }
}

export async function saveDatabase(): Promise<void> {
  const snapshot = JSON.stringify(dbState, null, 2);
  writeChain = writeChain.then(async () => {
    if (!fs.existsSync(DATA_DIR)) {
      await fs.promises.mkdir(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${DB_FILE}.${crypto.randomUUID()}.tmp`;
    await fs.promises.writeFile(tmpFile, snapshot, 'utf-8');
    await fs.promises.rename(tmpFile, DB_FILE);
  });
  return writeChain;
}

export function getDb(): DatabaseSchema {
  return dbState;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function sanitizeUser(user: User): PublicUser {
  const { passwordHash: _removed, ...rest } = user;
  return rest;
}

export function generateId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
}

export function generateShareCode(): string {
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

export function addActivityLog(
  userId: string,
  userName: string,
  userRole: UserRole | 'system',
  action: string,
  details: string
): ActivityLog {
  const entry: ActivityLog = {
    id: generateId('act'),
    userId,
    userName,
    userRole,
    action,
    details,
    createdAt: new Date().toISOString(),
  };
  dbState.activityLogs.unshift(entry);
  if (dbState.activityLogs.length > 500) {
    dbState.activityLogs = dbState.activityLogs.slice(0, 500);
  }
  return entry;
}

export function updateUserPerformanceFromResult(result: QuizResult): UserPerformance {
  const normalizedTopic = result.topic.trim() || 'General';
  let perf = dbState.userPerformance.find(
    (p) =>
      p.userId === result.userId &&
      p.topic.toLowerCase() === normalizedTopic.toLowerCase()
  );

  if (!perf) {
    perf = {
      id: generateId('perf'),
      userId: result.userId,
      topic: normalizedTopic,
      attemptsCount: 1,
      totalQuestions: result.totalQuestions,
      totalCorrect: result.correctCount,
      averageScore: result.percentage,
      lastScore: result.percentage,
      lastAttemptAt: result.createdAt,
    };
    dbState.userPerformance.push(perf);
  } else {
    perf.attemptsCount += 1;
    perf.totalQuestions += result.totalQuestions;
    perf.totalCorrect += result.correctCount;
    perf.averageScore =
      perf.totalQuestions > 0
        ? Math.round((perf.totalCorrect / perf.totalQuestions) * 100)
        : result.percentage;
    perf.lastScore = result.percentage;
    perf.lastAttemptAt = result.createdAt;
  }
  return perf;
}

export function hasAnyAdmin(): boolean {
  return (
    dbState.meta.adminClaimed ||
    dbState.users.some((u) => u.role === 'admin')
  );
}

export function findUserByEmail(email: string): User | undefined {
  const normalized = email.trim().toLowerCase();
  return dbState.users.find((u) => u.email.toLowerCase() === normalized);
}

export function findUserById(id: string): User | undefined {
  return dbState.users.find((u) => u.id === id);
}

export function findQuizById(id: string): Quiz | undefined {
  return dbState.quizzes.find((q) => q.id === id);
}

export function getQuestionsForQuiz(quizId: string) {
  return dbState.questions
    .filter((q) => q.quizId === quizId)
    .sort((a, b) => a.orderIndex - b.orderIndex);
}

export function findAttemptById(id: string): QuizAttempt | undefined {
  return dbState.quizAttempts.find((a) => a.id === id);
}

export function findResultByAttemptId(attemptId: string): QuizResult | undefined {
  return dbState.quizResults.find((r) => r.attemptId === attemptId);
}

export function findMaterialById(id: string): StudyMaterial | undefined {
  return dbState.studyMaterials.find((m) => m.id === id);
}
