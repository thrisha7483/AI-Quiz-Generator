import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AdminDashboard } from './pages/AdminDashboard';
import { DocumentUploadPage } from './pages/DocumentUploadPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { PerformanceAnalyticsPage } from './pages/PerformanceAnalyticsPage';
import { ProfilePage } from './pages/ProfilePage';
import { QuizAttemptPage } from './pages/QuizAttemptPage';
import { QuizGeneratorPage } from './pages/QuizGeneratorPage';
import { QuizHistoryPage } from './pages/QuizHistoryPage';
import { QuizInstructionsPage } from './pages/QuizInstructionsPage';
import { QuizResultPage } from './pages/QuizResultPage';
import { RegisterPage } from './pages/RegisterPage';
import { StudentDashboard } from './pages/StudentDashboard';
import { TeacherDashboard } from './pages/TeacherDashboard';
import type { AppRoute } from './types';

function AppRouter() {
  const { user } = useAuth();
  const [route, setRoute] = useState<AppRoute>({ name: 'landing' });

  function navigate(next: AppRoute) {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Public routes
  if (route.name === 'landing') {
    return <LandingPage navigate={navigate} />;
  }
  if (route.name === 'register') {
    return <RegisterPage navigate={navigate} />;
  }
  if (route.name === 'login') {
    return <LoginPage navigate={navigate} />;
  }

  // Auth gate for protected routes
  if (!user) {
    return <LoginPage navigate={navigate} />;
  }

  switch (route.name) {
    case 'student-dashboard':
      return <StudentDashboard route={route} navigate={navigate} />;
    case 'teacher-dashboard':
      if (user.role === 'student') {
        return <StudentDashboard route={{ name: 'student-dashboard' }} navigate={navigate} />;
      }
      return <TeacherDashboard route={route} navigate={navigate} />;
    case 'admin-dashboard':
      if (user.role !== 'admin') {
        return user.role === 'teacher' ? (
          <TeacherDashboard route={{ name: 'teacher-dashboard' }} navigate={navigate} />
        ) : (
          <StudentDashboard route={{ name: 'student-dashboard' }} navigate={navigate} />
        );
      }
      return <AdminDashboard route={route} navigate={navigate} />;
    case 'generate':
      return (
        <QuizGeneratorPage
          route={route}
          navigate={navigate}
          initialTopic={route.initialTopic}
          initialMaterialId={route.materialId}
        />
      );
    case 'upload':
      return <DocumentUploadPage route={route} navigate={navigate} />;
    case 'instructions':
      return (
        <QuizInstructionsPage
          route={route}
          navigate={navigate}
          quizId={route.quizId}
        />
      );
    case 'attempt':
      return (
        <QuizAttemptPage
          navigate={navigate}
          quizId={route.quizId}
          adaptiveOverride={route.adaptiveOverride}
        />
      );
    case 'result':
      return (
        <QuizResultPage
          route={route}
          navigate={navigate}
          attemptId={route.attemptId}
        />
      );
    case 'analytics':
      return <PerformanceAnalyticsPage route={route} navigate={navigate} />;
    case 'history':
      return <QuizHistoryPage route={route} navigate={navigate} />;
    case 'profile':
      return <ProfilePage route={route} navigate={navigate} />;
    default:
      return <LandingPage navigate={navigate} />;
  }
}

export default function App() {
  return (
    <AuthProvider>
      <AppRouter />
    </AuthProvider>
  );
}
