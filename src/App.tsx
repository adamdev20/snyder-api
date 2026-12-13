import { Navigate, Route, Routes } from 'react-router-dom';
import { DocsLayout } from './layouts/DocsLayout';
import { OverviewPage } from './pages/OverviewPage';
import { CategoryDocsPage } from './pages/CategoryDocsPage';
import { NotFoundPage } from './pages/NotFoundPage';

export function App() {
  return (
    <Routes>
      <Route element={<DocsLayout />}>
        <Route path="/" element={<OverviewPage />} />
        <Route path="/docs" element={<Navigate to="/docs/stream" replace />} />
        <Route path="/docs/:category" element={<CategoryDocsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default App;
