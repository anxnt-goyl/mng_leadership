import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { RevizoProvider } from './context/RevizoContext';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { BookmarksPage } from './pages/BookmarksPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExamPage } from './pages/ExamPage';
import { ImportPage } from './pages/ImportPage';
import { IncorrectPage } from './pages/IncorrectPage';
import { MockTestsPage } from './pages/MockTestsPage';
import { PracticePage } from './pages/PracticePage';
import { PyqPage } from './pages/PyqPage';
import { SubjectsPage } from './pages/SubjectsPage';
import { TopicsPage } from './pages/TopicsPage';

export function App() {
  return (
    <RevizoProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/subjects" element={<SubjectsPage />} />
            <Route path="/topics" element={<TopicsPage />} />
            <Route path="/practice" element={<PracticePage />} />
            <Route path="/exam" element={<ExamPage />} />
            <Route path="/pyq" element={<PyqPage />} />
            <Route path="/mock-tests" element={<MockTestsPage />} />
            <Route path="/bookmarks" element={<BookmarksPage />} />
            <Route path="/incorrect" element={<IncorrectPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/import" element={<ImportPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </RevizoProvider>
  );
}

export default App;
