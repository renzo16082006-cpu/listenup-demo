import { Navigate, Route, Routes } from 'react-router-dom';
import RequireAuth from './components/RequireAuth';
import Admin from './pages/Admin';
import Auth from './pages/Auth';
import Catalog from './pages/Catalog';
import Dictation from './pages/Dictation';
import Exam from './pages/Exam';
import Flashcards from './pages/Flashcards';
import Grammar from './pages/Grammar';
import GrammarRound from './pages/GrammarRound';
import GrammarTopic from './pages/GrammarTopic';
import Home from './pages/Home';
import Mistakes from './pages/Mistakes';
import MockExams from './pages/MockExams';
import MistakesReview from './pages/MistakesReview';
import MockPaperPage from './pages/MockPaper';
import NotFound from './pages/NotFound';
import Progress from './pages/Progress';
import Review from './pages/Review';
import Sounds from './pages/Sounds';
import Vocabulary from './pages/Vocabulary';
import Welcome from './pages/Welcome';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/clips" element={<Catalog />} />
      <Route path="/practice/:clipId" element={<Dictation />} />
      {/* Gramática y sonidos, solo con cuenta; sin ella se puede probar con las demos de Clips. */}
      <Route
        path="/grammar"
        element={
          <RequireAuth>
            <Grammar />
          </RequireAuth>
        }
      />
      <Route
        path="/grammar/:slug"
        element={
          <RequireAuth>
            <GrammarTopic />
          </RequireAuth>
        }
      />
      <Route
        path="/grammar/practice/:mode"
        element={
          <RequireAuth>
            <GrammarRound />
          </RequireAuth>
        }
      />
      <Route
        path="/mistakes"
        element={
          <RequireAuth>
            <Mistakes />
          </RequireAuth>
        }
      />
      <Route
        path="/sounds"
        element={
          <RequireAuth>
            <Sounds />
          </RequireAuth>
        }
      />
      <Route path="/welcome" element={<Welcome />} />
      <Route path="/login" element={<Auth />} />
      {/* La demo no tiene registro: se entra como invitado. */}
      <Route path="/register" element={<Navigate to="/login" replace />} />
      <Route
        path="/progress"
        element={
          <RequireAuth>
            <Progress />
          </RequireAuth>
        }
      />
      <Route
        path="/review"
        element={
          <RequireAuth>
            <Review />
          </RequireAuth>
        }
      />
      <Route
        path="/vocabulary"
        element={
          <RequireAuth>
            <Vocabulary />
          </RequireAuth>
        }
      />
      <Route
        path="/cards"
        element={
          <RequireAuth>
            <Flashcards />
          </RequireAuth>
        }
      />
      {/* La dirección antigua de las tarjetas. */}
      <Route path="/vocabulary/practice" element={<Navigate to="/cards" replace />} />
      <Route
        path="/exam"
        element={
          <RequireAuth>
            <Exam />
          </RequireAuth>
        }
      />
      <Route
        path="/exams"
        element={
          <RequireAuth>
            <MockExams />
          </RequireAuth>
        }
      />
      <Route
        path="/exams/review"
        element={
          <RequireAuth>
            <MistakesReview />
          </RequireAuth>
        }
      />
      <Route
        path="/exams/:exam/:paper"
        element={
          <RequireAuth>
            <MockPaperPage />
          </RequireAuth>
        }
      />
      <Route
        path="/admin"
        element={
          <RequireAuth role="ADMIN">
            <Admin />
          </RequireAuth>
        }
      />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
