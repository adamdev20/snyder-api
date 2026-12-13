import { Navigate, Route, Routes } from 'react-router-dom';
import { DocsLayout } from './layouts/DocsLayout';
import { OverviewPage } from './pages/OverviewPage';
import { CategoryDocsPage } from './pages/CategoryDocsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { API_CATEGORIES } from './data/apiRegistry';

export function App() {
  const defaultDocsTarget =
    API_CATEGORIES.length > 0 ? `/docs/${API_CATEGORIES[0].slug}` : '/';

  return (
    <Routes>
      <Route element={<DocsLayout />}>
        <Route path="/" element={<OverviewPage />} />
        <Route path="/docs" element={<Navigate to={defaultDocsTarget} replace />} />
        <Route path="/docs/:category" element={<CategoryDocsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default App;
