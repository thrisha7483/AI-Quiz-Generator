import express, { type Response } from 'express';
import mammoth from 'mammoth';
import multer from 'multer';
import { PDFParse } from 'pdf-parse';
import {
  authenticate,
  requireRole,
  signAuthToken,
  type AuthenticatedRequest,
} from './auth.ts';
import {
  addActivityLog,
  findAttemptById,
  findMaterialById,
  findQuizById,
  findResultByAttemptId,
  findUserByEmail,
  findUserById,
  generateId,
  generateShareCode,
  getDb,
  getQuestionsForQuiz,
  hasAnyAdmin,
  hashPassword,
  sanitizeUser,
  saveDatabase,
  updateUserPerformanceFromResult,
  verifyPassword,
} from './db.ts';
import {
  askStudyAssistantWithGemini,
  explainAnswerWithGemini,
  generateAdaptiveNextQuestion,
  generateQuizWithGemini,
  generateRecommendationsWithGemini,
} from './gemini.ts';
import type {
  DifficultyLevel,
  Question,
  QuestionEvaluation,
  QuestionType,
  Quiz,
  QuizAttempt,
  QuizResult,
  SanitizedQuestion,
  StudyMaterial,
  User,
  UserRole,
} from './types.ts';

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
  },
});

function sanitizeQuestion(q: Question): SanitizedQuestion {
  const { correctAnswer: _c, explanation: _e, ...rest } = q;
  return rest;
}

function normalizeAnswerText(val: string): string {
  return val.trim().toLowerCase().replace(/\s+/g, ' ');
}

function getFeedbackSummary(pct: number): string {
  if (pct >= 90) {
    return 'Outstanding mastery. Your accuracy demonstrates a thorough grasp of the core principles and edge cases.';
  }
  if (pct >= 75) {
    return 'Strong performance. Review the missed concepts below to close the remaining knowledge gaps.';
  }
  if (pct >= 55) {
    return 'Solid foundation with room for targeted improvement. Focus on reviewing the explanations and practicing weak topics.';
  }
  return 'Early learning stage. Use the AI Study Assistant and Practice Mode to strengthen these foundational concepts.';
}

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ==================== AUTH & BOOTSTRAP ====================

router.get('/auth/bootstrap-status', (_req, res) => {
  const envPasscodeConfigured = Boolean(
    process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0
  );
  res.json({
    adminExists: hasAnyAdmin(),
    envPasscodeConfigured,
  });
});

router.post('/auth/register', async (req, res) => {
  try {
    const { fullName, email, password, role, institution, preferredLanguage } = req.body ?? {};
    if (typeof fullName !== 'string' || fullName.trim().length < 2) {
      res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      return;
    }
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const chosenRole: UserRole = role === 'teacher' ? 'teacher' : 'student';
    if (findUserByEmail(email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const now = new Date().toISOString();
    const newUser: User = {
      id: generateId('usr'),
      fullName: fullName.trim().slice(0, 80),
      email: email.trim().toLowerCase(),
      passwordHash: hashPassword(password),
      role: chosenRole,
      institution: typeof institution === 'string' ? institution.trim().slice(0, 120) : '',
      bio: '',
      preferredLanguage:
        typeof preferredLanguage === 'string' && preferredLanguage.trim()
          ? preferredLanguage.trim().slice(0, 40)
          : 'English',
      studyGoal: chosenRole === 'student' ? 'Build consistent subject mastery' : 'Create engaging assessments',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    const db = getDb();
    db.users.push(newUser);
    addActivityLog(newUser.id, newUser.fullName, newUser.role, 'USER_REGISTERED', `Registered as ${chosenRole}`);
    await saveDatabase();

    const token = signAuthToken(newUser.id, newUser.role);
    res.status(201).json({ token, user: sanitizeUser(newUser) });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Failed to register user.' });
  }
});

router.post('/auth/claim-admin', async (req, res) => {
  try {
    const db = getDb();
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();

    if (hasAnyAdmin() && !envPasscode) {
      res.status(403).json({
        error: 'An administrator account has already been initialized. Please sign in normally.',
      });
      return;
    }

    const { fullName, email, password } = req.body ?? {};
    if (typeof fullName !== 'string' || fullName.trim().length < 2) {
      res.status(400).json({ error: 'Admin name must be at least 2 characters.' });
      return;
    }
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'Valid email is required.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    if (envPasscode && password !== envPasscode) {
      res.status(403).json({ error: 'Provided passcode does not match configured ADMIN_PASSCODE.' });
      return;
    }

    if (findUserByEmail(email)) {
      res.status(409).json({ error: 'Email already registered. Use a distinct email for Admin.' });
      return;
    }

    const now = new Date().toISOString();
    const adminUser: User = {
      id: generateId('usr'),
      fullName: fullName.trim().slice(0, 80),
      email: email.trim().toLowerCase(),
      passwordHash: hashPassword(password),
      role: 'admin',
      institution: 'QuizGen AI Platform Administration',
      bio: 'System Administrator',
      preferredLanguage: 'English',
      studyGoal: 'Oversee platform quality and analytics',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    db.users.push(adminUser);
    db.meta.adminClaimed = true;
    addActivityLog(adminUser.id, adminUser.fullName, 'admin', 'ADMIN_CLAIMED', 'Initialized platform administrator account');
    await saveDatabase();

    const token = signAuthToken(adminUser.id, 'admin');
    res.status(201).json({ token, user: sanitizeUser(adminUser) });
  } catch (err) {
    console.error('Claim admin error:', err);
    res.status(500).json({ error: 'Failed to initialize admin account.' });
  }
});

router.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = findUserByEmail(email);
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();

    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const isEnvAdminOverride =
      user.role === 'admin' && Boolean(envPasscode) && password === envPasscode;
    const isPasswordValid = isEnvAdminOverride || verifyPassword(password, user.passwordHash);

    if (!isPasswordValid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ error: 'This account is currently suspended. Contact an administrator.' });
      return;
    }

    addActivityLog(user.id, user.fullName, user.role, 'USER_LOGIN', 'Signed in to QuizGen AI');
    await saveDatabase();

    const token = signAuthToken(user.id, user.role);
    res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed.' });
  }
});

router.get('/auth/me', authenticate, (req: AuthenticatedRequest, res: Response) => {
  res.json({ user: req.user });
});

router.patch('/profile', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = findUserById(req.user!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const { fullName, institution, bio, preferredLanguage, studyGoal } = req.body ?? {};
    if (typeof fullName === 'string' && fullName.trim().length >= 2) {
      user.fullName = fullName.trim().slice(0, 80);
    }
    if (typeof institution === 'string') {
      user.institution = institution.trim().slice(0, 120);
    }
    if (typeof bio === 'string') {
      user.bio = bio.trim().slice(0, 400);
    }
    if (typeof preferredLanguage === 'string' && preferredLanguage.trim()) {
      user.preferredLanguage = preferredLanguage.trim().slice(0, 40);
    }
    if (typeof studyGoal === 'string') {
      user.studyGoal = studyGoal.trim().slice(0, 200);
    }
    user.updatedAt = new Date().toISOString();

    addActivityLog(user.id, user.fullName, user.role, 'PROFILE_UPDATED', 'Updated profile settings');
    await saveDatabase();
    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    console.error('Profile update error:', err);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

router.post('/profile/password', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = findUserById(req.user!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const { currentPassword, newPassword } = req.body ?? {};
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
      res.status(400).json({ error: 'Current and new passwords are required.' });
      return;
    }
    if (!verifyPassword(currentPassword, user.passwordHash)) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }
    if (newPassword.length < 6) {
      res.status(400).json({ error: 'New password must be at least 6 characters.' });
      return;
    }
    user.passwordHash = hashPassword(newPassword);
    user.updatedAt = new Date().toISOString();
    addActivityLog(user.id, user.fullName, user.role, 'PASSWORD_CHANGED', 'Changed account password');
    await saveDatabase();
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    console.error('Password change error:', err);
    res.status(500).json({ error: 'Failed to update password.' });
  }
});

// ==================== DOCUMENT UPLOAD & MATERIALS ====================

router.post(
  '/documents/upload',
  authenticate,
  upload.single('file'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'Please select a PDF, DOCX, or TXT file to upload.' });
        return;
      }

      const ext = file.originalname.split('.').pop()?.toLowerCase();
      let fileType: 'pdf' | 'docx' | 'txt';
      let extractedText = '';

      if (ext === 'pdf' || file.mimetype === 'application/pdf') {
        fileType = 'pdf';
        const parser = new PDFParse({ data: file.buffer });
        try {
          const textResult = await parser.getText();
          extractedText = textResult.text || '';
        } finally {
          await parser.destroy();
        }
      } else if (
        ext === 'docx' ||
        file.mimetype ===
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ) {
        fileType = 'docx';
        const result = await mammoth.extractRawText({ buffer: file.buffer });
        extractedText = result.value || '';
      } else if (ext === 'txt' || file.mimetype === 'text/plain') {
        fileType = 'txt';
        extractedText = file.buffer.toString('utf-8');
      } else {
        res.status(400).json({
          error: 'Unsupported file format. Please upload a .pdf, .docx, or .txt file.',
        });
        return;
      }

      const cleaned = extractedText.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
      if (cleaned.length < 30) {
        res.status(400).json({
          error:
            'Could not extract enough readable text from this document. Ensure it contains selectable text (not scanned images only).',
        });
        return;
      }

      const titleInput = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
      const isShared =
        req.user!.role === 'teacher' || req.user!.role === 'admin'
          ? req.body?.isShared !== 'false'
          : false;

      const wordCount = cleaned.split(/\s+/).filter(Boolean).length;
      const material: StudyMaterial = {
        id: generateId('mat'),
        title: (titleInput || file.originalname.replace(/\.[^/.]+$/, '')).slice(0, 120),
        fileName: file.originalname.slice(0, 140),
        fileType,
        fileSizeBytes: file.size,
        extractedText: cleaned.slice(0, 60000),
        wordCount,
        uploadedBy: req.user!.id,
        uploaderName: req.user!.fullName,
        uploaderRole: req.user!.role,
        isShared,
        createdAt: new Date().toISOString(),
      };

      const db = getDb();
      db.studyMaterials.unshift(material);
      addActivityLog(
        req.user!.id,
        req.user!.fullName,
        req.user!.role,
        'DOCUMENT_UPLOADED',
        `Uploaded "${material.title}" (${fileType.toUpperCase()}, ${wordCount} words)`
      );
      await saveDatabase();

      res.status(201).json({ material });
    } catch (err) {
      console.error('Document upload error:', err);
      res.status(500).json({
        error:
          err instanceof Error
            ? `Failed to process document: ${err.message}`
            : 'Failed to process uploaded document.',
      });
    }
  }
);

router.get('/documents', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  const user = req.user!;
  const materials = db.studyMaterials.filter((m) => {
    if (user.role === 'admin') return true;
    if (m.uploadedBy === user.id) return true;
    return m.isShared;
  });

  res.json({
    materials: materials.map((m) => ({
      ...m,
      extractedTextPreview: m.extractedText.slice(0, 500),
    })),
  });
});

router.delete('/documents/:id', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  const idx = db.studyMaterials.findIndex((m) => m.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Document not found.' });
    return;
  }
  const mat = db.studyMaterials[idx];
  if (mat.uploadedBy !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'You do not have permission to delete this document.' });
    return;
  }
  db.studyMaterials.splice(idx, 1);
  addActivityLog(req.user!.id, req.user!.fullName, req.user!.role, 'DOCUMENT_DELETED', `Deleted "${mat.title}"`);
  await saveDatabase();
  res.json({ message: 'Document deleted.' });
});

// ==================== QUIZZES & AI GENERATION ====================

router.post('/quizzes/generate', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const {
      topic,
      title,
      sourceType = 'topic',
      sourceText = '',
      materialId,
      numQuestions = 5,
      difficulty = 'Medium',
      questionType = 'mcq',
      timeLimitMinutes = 10,
      language = 'English',
      isPublished,
    } = req.body ?? {};

    const allowedCounts = [5, 10, 15, 20, 30];
    const qCount = allowedCounts.includes(Number(numQuestions)) ? Number(numQuestions) : 5;
    const validDiff: DifficultyLevel =
      difficulty === 'Easy' || difficulty === 'Medium' || difficulty === 'Hard' || difficulty === 'Adaptive'
        ? difficulty
        : 'Medium';
    const validType: QuestionType =
      questionType === 'mcq' ||
      questionType === 'true_false' ||
      questionType === 'fill_blank' ||
      questionType === 'mixed'
        ? questionType
        : 'mcq';

    let finalSourceText = typeof sourceText === 'string' ? sourceText.trim() : '';
    let resolvedTopic = typeof topic === 'string' ? topic.trim() : '';

    if (materialId) {
      const mat = findMaterialById(String(materialId));
      if (!mat) {
        res.status(404).json({ error: 'Selected study material was not found.' });
        return;
      }
      if (mat.uploadedBy !== req.user!.id && !mat.isShared && req.user!.role !== 'admin') {
        res.status(403).json({ error: 'Access denied to this study material.' });
        return;
      }
      finalSourceText = mat.extractedText;
      if (!resolvedTopic) {
        resolvedTopic = mat.title;
      }
    }

    if (!resolvedTopic && !finalSourceText) {
      res.status(400).json({ error: 'Please provide a quiz topic, pasted text, or uploaded document.' });
      return;
    }

    if (!resolvedTopic) {
      resolvedTopic = 'Uploaded Study Material';
    }

    const db = getDb();
    // Smart Question Generator: gather previous question stems on the same topic to prevent duplicates
    const existingTopicQuizIds = new Set(
      db.quizzes
        .filter((q) => q.topic.toLowerCase() === resolvedTopic.toLowerCase())
        .map((q) => q.id)
    );
    const avoidStems = db.questions
      .filter((q) => existingTopicQuizIds.has(q.quizId))
      .map((q) => q.prompt)
      .slice(-25);

    const generated = await generateQuizWithGemini({
      topic: resolvedTopic,
      sourceText: finalSourceText || undefined,
      numQuestions: qCount,
      difficulty: validDiff,
      questionType: validType,
      language: typeof language === 'string' && language.trim() ? language.trim() : 'English',
      avoidStems,
    });

    const quizId = generateId('quiz');
    const shouldPublish =
      typeof isPublished === 'boolean'
        ? isPublished
        : req.user!.role === 'teacher' || req.user!.role === 'admin';

    const newQuiz: Quiz = {
      id: quizId,
      title: (typeof title === 'string' && title.trim() ? title.trim() : generated.title).slice(0, 140),
      description: generated.description.slice(0, 300),
      topic: resolvedTopic.slice(0, 100),
      difficulty: validDiff,
      questionType: validType,
      numQuestions: generated.questions.length,
      timeLimitMinutes: Math.max(0, Math.min(120, Number(timeLimitMinutes) || 10)),
      language: typeof language === 'string' && language.trim() ? language.trim() : 'English',
      sourceType:
        sourceType === 'text' || sourceType === 'document' || sourceType === 'practice'
          ? sourceType
          : 'topic',
      materialId: materialId ? String(materialId) : undefined,
      createdBy: req.user!.id,
      creatorName: req.user!.fullName,
      creatorRole: req.user!.role,
      isPublished: shouldPublish,
      shareCode: generateShareCode(),
      isAdaptive: validDiff === 'Adaptive',
      createdAt: new Date().toISOString(),
    };

    const newQuestions: Question[] = generated.questions.map((gq, index) => ({
      id: generateId('qst'),
      quizId,
      orderIndex: index,
      type: gq.type,
      difficulty: gq.difficulty,
      prompt: gq.prompt,
      options: gq.options,
      correctAnswer: gq.correctAnswer,
      explanation: gq.explanation,
      conceptTag: gq.conceptTag,
    }));

    db.quizzes.unshift(newQuiz);
    db.questions.push(...newQuestions);
    addActivityLog(
      req.user!.id,
      req.user!.fullName,
      req.user!.role,
      'QUIZ_GENERATED',
      `Generated "${newQuiz.title}" (${newQuiz.numQuestions} questions, ${newQuiz.difficulty})`
    );
    await saveDatabase();

    res.status(201).json({ quiz: newQuiz, questions: newQuestions.map(sanitizeQuestion) });
  } catch (err) {
    console.error('Quiz generation error:', err);
    res.status(500).json({
      error:
        err instanceof Error
          ? err.message
          : 'Failed to generate quiz with Gemini AI.',
    });
  }
});

router.get('/quizzes', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  const user = req.user!;
  const visible = db.quizzes.filter((q) => {
    if (user.role === 'admin') return true;
    if (q.createdBy === user.id) return true;
    return q.isPublished;
  });
  res.json({ quizzes: visible });
});

router.get('/quizzes/shared/:shareCode', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const code = String(req.params.shareCode || '').trim().toUpperCase();
  const db = getDb();
  const quiz = db.quizzes.find((q) => q.shareCode === code);
  if (!quiz) {
    res.status(404).json({ error: `No quiz found with share code "${code}".` });
    return;
  }
  if (!quiz.isPublished && quiz.createdBy !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'This quiz is private and not shared yet.' });
    return;
  }
  res.json({ quiz });
});

router.get('/quizzes/:id', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const quiz = findQuizById(String(req.params.id));
  if (!quiz) {
    res.status(404).json({ error: 'Quiz not found.' });
    return;
  }
  if (!quiz.isPublished && quiz.createdBy !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Access denied to this quiz.' });
    return;
  }
  const questions = getQuestionsForQuiz(quiz.id);
  const canSeeAnswers = quiz.createdBy === req.user!.id || req.user!.role === 'admin';
  res.json({
    quiz,
    questions: canSeeAnswers ? questions : questions.map(sanitizeQuestion),
  });
});

router.patch('/quizzes/:id', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  const quiz = findQuizById(String(req.params.id));
  if (!quiz) {
    res.status(404).json({ error: 'Quiz not found.' });
    return;
  }
  if (quiz.createdBy !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'You do not have permission to edit this quiz.' });
    return;
  }
  const { isPublished, title, description } = req.body ?? {};
  if (typeof isPublished === 'boolean') quiz.isPublished = isPublished;
  if (typeof title === 'string' && title.trim()) quiz.title = title.trim().slice(0, 140);
  if (typeof description === 'string') quiz.description = description.trim().slice(0, 300);

  addActivityLog(req.user!.id, req.user!.fullName, req.user!.role, 'QUIZ_UPDATED', `Updated "${quiz.title}"`);
  await saveDatabase();
  res.json({ quiz });
});

router.delete('/quizzes/:id', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  const idx = db.quizzes.findIndex((q) => q.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Quiz not found.' });
    return;
  }
  const quiz = db.quizzes[idx];
  if (quiz.createdBy !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'You do not have permission to delete this quiz.' });
    return;
  }
  db.quizzes.splice(idx, 1);
  db.questions = db.questions.filter((q) => q.quizId !== quiz.id);
  addActivityLog(req.user!.id, req.user!.fullName, req.user!.role, 'QUIZ_DELETED', `Deleted quiz "${quiz.title}"`);
  await saveDatabase();
  res.json({ message: 'Quiz deleted.' });
});

// ==================== QUIZ ATTEMPTS & AUTOMATIC GRADING ====================

router.post('/attempts/start', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { quizId, adaptiveOverride } = req.body ?? {};
    const quiz = findQuizById(String(quizId));
    if (!quiz) {
      res.status(404).json({ error: 'Quiz not found.' });
      return;
    }
    if (!quiz.isPublished && quiz.createdBy !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'This quiz is not available for attempts.' });
      return;
    }

    const questions = getQuestionsForQuiz(quiz.id);
    if (questions.length === 0) {
      res.status(400).json({ error: 'Quiz has no questions.' });
      return;
    }

    const isAdaptive = typeof adaptiveOverride === 'boolean' ? adaptiveOverride : quiz.isAdaptive;
    const db = getDb();
    const attempt: QuizAttempt = {
      id: generateId('att'),
      quizId: quiz.id,
      quizTitle: quiz.title,
      topic: quiz.topic,
      userId: req.user!.id,
      userName: req.user!.fullName,
      status: 'in_progress',
      isAdaptive,
      questionIds: questions.map((q) => q.id),
      answers: {},
      markedForReview: [],
      startedAt: new Date().toISOString(),
      timeSpentSeconds: 0,
    };

    db.quizAttempts.unshift(attempt);
    await saveDatabase();

    res.status(201).json({
      attempt,
      quiz,
      questions: questions.map(sanitizeQuestion),
    });
  } catch (err) {
    console.error('Start attempt error:', err);
    res.status(500).json({ error: 'Failed to start quiz attempt.' });
  }
});

router.post(
  '/attempts/:attemptId/adaptive-next',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const attempt = findAttemptById(String(req.params.attemptId));
      if (!attempt || attempt.userId !== req.user!.id) {
        res.status(404).json({ error: 'Quiz attempt not found.' });
        return;
      }
      if (attempt.status === 'completed') {
        res.status(400).json({ error: 'Attempt is already completed.' });
        return;
      }

      const quiz = findQuizById(attempt.quizId);
      if (!quiz) {
        res.status(404).json({ error: 'Quiz not found.' });
        return;
      }

      const { currentAnswers = {} } = req.body ?? {};
      const db = getDb();
      const attemptQuestions = db.questions.filter((q) => attempt.questionIds.includes(q.id));

      // Compute running accuracy to pick next difficulty dynamically
      let answeredCount = 0;
      let correctCount = 0;
      for (const q of attemptQuestions) {
        const ans = currentAnswers[q.id];
        if (typeof ans === 'string' && ans.trim().length > 0) {
          answeredCount += 1;
          if (normalizeAnswerText(ans) === normalizeAnswerText(q.correctAnswer)) {
            correctCount += 1;
          }
        }
      }

      const accuracy = answeredCount > 0 ? correctCount / answeredCount : 0.5;
      let targetDifficulty: 'Easy' | 'Medium' | 'Hard' = 'Medium';
      if (accuracy >= 0.75) {
        targetDifficulty = 'Hard';
      } else if (accuracy < 0.45) {
        targetDifficulty = 'Easy';
      }

      const generated = await generateAdaptiveNextQuestion({
        topic: quiz.topic,
        targetDifficulty,
        questionType: quiz.questionType,
        language: quiz.language,
        existingStems: attemptQuestions.map((q) => q.prompt),
      });

      const newQ: Question = {
        id: generateId('qst'),
        quizId: quiz.id,
        orderIndex: attemptQuestions.length,
        type: generated.type,
        difficulty: generated.difficulty,
        prompt: generated.prompt,
        options: generated.options,
        correctAnswer: generated.correctAnswer,
        explanation: generated.explanation,
        conceptTag: generated.conceptTag,
      };

      db.questions.push(newQ);
      attempt.questionIds.push(newQ.id);
      await saveDatabase();

      res.json({
        question: sanitizeQuestion(newQ),
        adaptedToDifficulty: targetDifficulty,
        runningAccuracy: Math.round(accuracy * 100),
      });
    } catch (err) {
      console.error('Adaptive next error:', err);
      res.status(500).json({ error: 'Failed to generate adaptive follow-up question.' });
    }
  }
);

router.post(
  '/attempts/:attemptId/submit',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const attempt = findAttemptById(String(req.params.attemptId));
      if (!attempt) {
        res.status(404).json({ error: 'Quiz attempt not found.' });
        return;
      }
      if (attempt.userId !== req.user!.id && req.user!.role !== 'admin') {
        res.status(403).json({ error: 'You cannot submit another user’s attempt.' });
        return;
      }

      const existingResult = findResultByAttemptId(attempt.id);
      if (existingResult) {
        res.json({ result: existingResult });
        return;
      }

      const { answers = {}, markedForReview = [], timeSpentSeconds = 0 } = req.body ?? {};
      const db = getDb();
      const questions = attempt.questionIds
        .map((id) => db.questions.find((q) => q.id === id))
        .filter((q): q is Question => Boolean(q));

      let correctCount = 0;
      let incorrectCount = 0;
      let unansweredCount = 0;
      const weakConceptCounts: Record<string, number> = {};

      const evaluations: QuestionEvaluation[] = questions.map((q) => {
        const rawUserAns = typeof answers[q.id] === 'string' ? answers[q.id].trim() : '';
        const isUnanswered = rawUserAns.length === 0;
        const isCorrect =
          !isUnanswered &&
          normalizeAnswerText(rawUserAns) === normalizeAnswerText(q.correctAnswer);

        if (isUnanswered) {
          unansweredCount += 1;
          weakConceptCounts[q.conceptTag] = (weakConceptCounts[q.conceptTag] || 0) + 1;
        } else if (isCorrect) {
          correctCount += 1;
        } else {
          incorrectCount += 1;
          weakConceptCounts[q.conceptTag] = (weakConceptCounts[q.conceptTag] || 0) + 1;
        }

        return {
          questionId: q.id,
          prompt: q.prompt,
          type: q.type,
          difficulty: q.difficulty,
          options: q.options,
          userAnswer: rawUserAns,
          correctAnswer: q.correctAnswer,
          isCorrect,
          explanation: q.explanation,
          conceptTag: q.conceptTag,
        };
      });

      const totalQuestions = questions.length;
      const percentage =
        totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

      const weakConcepts = Object.entries(weakConceptCounts)
        .sort((a, b) => b[1] - a[1])
        .map(([tag]) => tag)
        .slice(0, 5);

      const now = new Date().toISOString();
      attempt.status = 'completed';
      attempt.answers = typeof answers === 'object' && answers !== null ? answers : {};
      attempt.markedForReview = Array.isArray(markedForReview) ? markedForReview : [];
      attempt.timeSpentSeconds = Math.max(0, Number(timeSpentSeconds) || 0);
      attempt.completedAt = now;

      const result: QuizResult = {
        id: generateId('res'),
        attemptId: attempt.id,
        quizId: attempt.quizId,
        quizTitle: attempt.quizTitle,
        topic: attempt.topic,
        userId: attempt.userId,
        userName: attempt.userName,
        totalQuestions,
        correctCount,
        incorrectCount,
        unansweredCount,
        percentage,
        timeSpentSeconds: attempt.timeSpentSeconds,
        feedbackSummary: getFeedbackSummary(percentage),
        weakConcepts,
        evaluations,
        createdAt: now,
      };

      db.quizResults.unshift(result);
      updateUserPerformanceFromResult(result);
      addActivityLog(
        req.user!.id,
        req.user!.fullName,
        req.user!.role,
        'QUIZ_SUBMITTED',
        `Completed "${attempt.quizTitle}" with ${percentage}% (${correctCount}/${totalQuestions})`
      );
      await saveDatabase();

      res.json({ result });
    } catch (err) {
      console.error('Submit attempt error:', err);
      res.status(500).json({ error: 'Failed to evaluate and save quiz result.' });
    }
  }
);

router.get('/attempts', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  const results = db.quizResults.filter((r) => r.userId === req.user!.id);
  res.json({ results });
});

router.get('/results/:attemptId', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const result = findResultByAttemptId(String(req.params.attemptId));
  if (!result) {
    res.status(404).json({ error: 'Quiz result not found.' });
    return;
  }
  const quiz = findQuizById(result.quizId);
  const isOwner = result.userId === req.user!.id;
  const isQuizTeacher = quiz && quiz.createdBy === req.user!.id;
  if (!isOwner && !isQuizTeacher && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Access denied to this quiz result.' });
    return;
  }
  res.json({ result });
});

router.post(
  '/results/:attemptId/practice-mistakes',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const result = findResultByAttemptId(String(req.params.attemptId));
      if (!result || result.userId !== req.user!.id) {
        res.status(404).json({ error: 'Quiz result not found.' });
        return;
      }

      const missed = result.evaluations.filter((e) => !e.isCorrect);
      const targetConcepts =
        missed.length > 0
          ? Array.from(new Set(missed.map((m) => m.conceptTag)))
          : [result.topic];
      const avoidStems = result.evaluations.map((e) => e.prompt);

      const generated = await generateQuizWithGemini({
        topic: `${result.topic} (Targeted Practice)`,
        numQuestions: Math.min(10, Math.max(5, missed.length)),
        difficulty: 'Medium',
        questionType: 'mcq',
        language: req.user!.preferredLanguage || 'English',
        avoidStems,
        weakConcepts: targetConcepts,
      });

      const db = getDb();
      const quizId = generateId('quiz');
      const newQuiz: Quiz = {
        id: quizId,
        title: `Practice Drill: ${result.topic}`,
        description: `Targeted practice generated from missed concepts (${targetConcepts.join(', ')}).`,
        topic: result.topic,
        difficulty: 'Medium',
        questionType: 'mcq',
        numQuestions: generated.questions.length,
        timeLimitMinutes: 10,
        language: req.user!.preferredLanguage || 'English',
        sourceType: 'practice',
        createdBy: req.user!.id,
        creatorName: req.user!.fullName,
        creatorRole: req.user!.role,
        isPublished: false,
        shareCode: generateShareCode(),
        isAdaptive: false,
        createdAt: new Date().toISOString(),
      };

      const newQuestions: Question[] = generated.questions.map((gq, index) => ({
        id: generateId('qst'),
        quizId,
        orderIndex: index,
        type: gq.type,
        difficulty: gq.difficulty,
        prompt: gq.prompt,
        options: gq.options,
        correctAnswer: gq.correctAnswer,
        explanation: gq.explanation,
        conceptTag: gq.conceptTag,
      }));

      db.quizzes.unshift(newQuiz);
      db.questions.push(...newQuestions);
      addActivityLog(
        req.user!.id,
        req.user!.fullName,
        req.user!.role,
        'PRACTICE_QUIZ_GENERATED',
        `Created Practice Mode quiz for "${result.topic}"`
      );
      await saveDatabase();

      res.status(201).json({ quiz: newQuiz });
    } catch (err) {
      console.error('Practice mistakes error:', err);
      res.status(500).json({ error: 'Failed to generate targeted practice quiz.' });
    }
  }
);

// ==================== AI FEATURES ====================

router.post('/ai/explain', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { attemptId, questionId } = req.body ?? {};
    const result = findResultByAttemptId(String(attemptId));
    if (!result) {
      res.status(404).json({ error: 'Quiz result not found.' });
      return;
    }
    const quiz = findQuizById(result.quizId);
    if (
      result.userId !== req.user!.id &&
      quiz?.createdBy !== req.user!.id &&
      req.user!.role !== 'admin'
    ) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }

    const evalItem = result.evaluations.find((e) => e.questionId === questionId);
    if (!evalItem) {
      res.status(404).json({ error: 'Question evaluation not found.' });
      return;
    }

    if (evalItem.aiDetailedExplanation) {
      res.json({ explanation: evalItem.aiDetailedExplanation });
      return;
    }

    const explanation = await explainAnswerWithGemini({
      topic: result.topic,
      questionPrompt: evalItem.prompt,
      options: evalItem.options,
      userAnswer: evalItem.userAnswer,
      correctAnswer: evalItem.correctAnswer,
      isCorrect: evalItem.isCorrect,
      language: quiz?.language || req.user!.preferredLanguage || 'English',
    });

    evalItem.aiDetailedExplanation = explanation;
    await saveDatabase();

    res.json({ explanation });
  } catch (err) {
    console.error('Explain answer error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to generate AI explanation.',
    });
  }
});

router.post('/ai/recommendations', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const db = getDb();
    const userPerfs = db.userPerformance.filter((p) => p.userId === req.user!.id);
    const userResults = db.quizResults.filter((r) => r.userId === req.user!.id);
    const recentWeakConcepts = Array.from(
      new Set(userResults.slice(0, 8).flatMap((r) => r.weakConcepts))
    ).slice(0, 10);

    if (userPerfs.length === 0) {
      res.json({
        recommendations: {
          overallAssessment:
            'Complete your first quiz to unlock personalized weak-topic diagnostics and adaptive topic recommendations.',
          weakTopicsAnalysis: [],
          improvementSuggestions: [
            'Generate a 5-question Medium quiz on a subject you are currently studying.',
            'Upload lecture notes or PDF slides to test your recall directly from course material.',
            'Try Adaptive Mode to calibrate your starting mastery baseline.',
          ],
          recommendedTopics: [
            {
              topic: 'Foundational Critical Thinking',
              difficulty: 'Easy',
              rationale: 'Establish a baseline score for your learning analytics.',
            },
          ],
        },
      });
      return;
    }

    const recommendations = await generateRecommendationsWithGemini({
      userName: req.user!.fullName,
      performanceSummary: userPerfs.map((p) => ({
        topic: p.topic,
        averageScore: p.averageScore,
        attemptsCount: p.attemptsCount,
      })),
      recentWeakConcepts,
    });

    res.json({ recommendations });
  } catch (err) {
    console.error('Recommendations error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to generate recommendations.',
    });
  }
});

router.post('/ai/assistant', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { topic, question, history = [], activeQuizContext } = req.body ?? {};
    if (typeof question !== 'string' || question.trim().length < 2) {
      res.status(400).json({ error: 'Please enter a study question.' });
      return;
    }

    const answer = await askStudyAssistantWithGemini({
      topic: typeof topic === 'string' && topic.trim() ? topic.trim() : 'General Studies',
      question: question.trim().slice(0, 1500),
      history: Array.isArray(history) ? history.slice(-8) : [],
      activeQuizContext:
        typeof activeQuizContext === 'string' ? activeQuizContext.slice(0, 600) : undefined,
    });

    res.json({ reply: answer });
  } catch (err) {
    console.error('Study assistant error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'AI Study Assistant could not respond.',
    });
  }
});

// ==================== ROLE DASHBOARDS & ADMIN ====================

router.get('/dashboard/student', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  const uid = req.user!.id;
  const results = db.quizResults.filter((r) => r.userId === uid);
  const performances = db.userPerformance.filter((p) => p.userId === uid);
  const sharedQuizzes = db.quizzes.filter((q) => q.isPublished);
  const myQuizzes = db.quizzes.filter((q) => q.createdBy === uid);

  const avgScore =
    results.length > 0
      ? Math.round(results.reduce((sum, r) => sum + r.percentage, 0) / results.length)
      : 0;

  const weakTopics = performances
    .filter((p) => p.averageScore < 75)
    .sort((a, b) => a.averageScore - b.averageScore);

  const recentMistakesCount = results
    .slice(0, 5)
    .reduce((sum, r) => sum + r.incorrectCount, 0);

  res.json({
    stats: {
      quizzesCompleted: results.length,
      averageScore: avgScore,
      topicsStudied: performances.length,
      weakTopicsCount: weakTopics.length,
      recentMistakesCount,
    },
    performances,
    weakTopics,
    recentResults: results.slice(0, 6),
    myQuizzes: myQuizzes.slice(0, 6),
    sharedQuizzes: sharedQuizzes.slice(0, 8),
  });
});

router.get(
  '/dashboard/teacher',
  authenticate,
  requireRole('teacher', 'admin'),
  (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const uid = req.user!.id;
    const myQuizzes = db.quizzes.filter((q) =>
      req.user!.role === 'admin' ? true : q.createdBy === uid
    );
    const myQuizIds = new Set(myQuizzes.map((q) => q.id));
    const studentResults = db.quizResults.filter((r) => myQuizIds.has(r.quizId));
    const myMaterials = db.studyMaterials.filter((m) =>
      req.user!.role === 'admin' ? true : m.uploadedBy === uid
    );

    const classAverage =
      studentResults.length > 0
        ? Math.round(
            studentResults.reduce((sum, r) => sum + r.percentage, 0) / studentResults.length
          )
        : 0;

    res.json({
      stats: {
        createdQuizzes: myQuizzes.length,
        publishedQuizzes: myQuizzes.filter((q) => q.isPublished).length,
        studyMaterials: myMaterials.length,
        studentAttempts: studentResults.length,
        classAverage,
      },
      quizzes: myQuizzes,
      materials: myMaterials.map((m) => ({
        ...m,
        extractedTextPreview: m.extractedText.slice(0, 260),
      })),
      studentResults: studentResults.slice(0, 30),
    });
  }
);

router.get(
  '/admin/overview',
  authenticate,
  requireRole('admin'),
  (_req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const users = db.users.map(sanitizeUser);
    const avgPlatformScore =
      db.quizResults.length > 0
        ? Math.round(
            db.quizResults.reduce((sum, r) => sum + r.percentage, 0) / db.quizResults.length
          )
        : 0;

    res.json({
      stats: {
        totalUsers: users.length,
        studentsCount: users.filter((u) => u.role === 'student').length,
        teachersCount: users.filter((u) => u.role === 'teacher').length,
        adminsCount: users.filter((u) => u.role === 'admin').length,
        totalQuizzes: db.quizzes.length,
        totalAttempts: db.quizResults.length,
        totalMaterials: db.studyMaterials.length,
        avgPlatformScore,
      },
      users,
      quizzes: db.quizzes,
      activityLogs: db.activityLogs.slice(0, 50),
    });
  }
);

router.patch(
  '/admin/users/:id',
  authenticate,
  requireRole('admin'),
  async (req: AuthenticatedRequest, res: Response) => {
    const target = findUserById(String(req.params.id));
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const { role, isActive } = req.body ?? {};
    if (role === 'student' || role === 'teacher' || role === 'admin') {
      if (target.id === req.user!.id && role !== 'admin') {
        res.status(400).json({ error: 'You cannot demote your own admin role.' });
        return;
      }
      target.role = role;
    }
    if (typeof isActive === 'boolean') {
      if (target.id === req.user!.id && !isActive) {
        res.status(400).json({ error: 'You cannot deactivate your own account.' });
        return;
      }
      target.isActive = isActive;
    }
    target.updatedAt = new Date().toISOString();

    addActivityLog(
      req.user!.id,
      req.user!.fullName,
      'admin',
      'ADMIN_USER_UPDATED',
      `Updated user ${target.email} (role: ${target.role}, active: ${target.isActive})`
    );
    await saveDatabase();
    res.json({ user: sanitizeUser(target) });
  }
);

router.delete(
  '/admin/users/:id',
  authenticate,
  requireRole('admin'),
  async (req: AuthenticatedRequest, res: Response) => {
    if (req.params.id === req.user!.id) {
      res.status(400).json({ error: 'You cannot delete your own account.' });
      return;
    }
    const db = getDb();
    const idx = db.users.findIndex((u) => u.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const removed = db.users[idx];
    db.users.splice(idx, 1);
    addActivityLog(
      req.user!.id,
      req.user!.fullName,
      'admin',
      'ADMIN_USER_DELETED',
      `Removed user ${removed.email}`
    );
    await saveDatabase();
    res.json({ message: 'User removed.' });
  }
);

export default router;
