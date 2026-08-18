import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Page from './pages/Page.jsx';
import ContactPage from './pages/ContactPage.jsx';
import manifest from './generated/manifest.json';
import notFoundMeta from './generated/notFoundMeta.json';

// Each generated page's markup is large (it's the full converted Framer
// section tree), so every route is code-split and only fetched on demand.
const contentModules = import.meta.glob('./generated/pages/*Content.jsx');

const routes = manifest.map((entry) => ({
  ...entry,
  // The contact page needs its form wired up with real submit behaviour
  // (see ContactPage.jsx), every other route just renders its static content.
  Content: entry.name === 'Contact' ? ContactPage : lazy(contentModules[entry.file]),
}));

const NotFoundContent = lazy(() => import('./generated/pages/NotFoundContent.jsx'));

export default function App() {
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route element={<Layout />}>
          {routes.map((r) => (
            <Route
              key={r.route}
              path={r.route}
              element={<Page title={r.title} description={r.description} rootClass={r.rootClass} Content={r.Content} />}
            />
          ))}
          <Route
            path="*"
            element={(
              <Page
                title="404 Not found"
                description={manifest[0].description}
                rootClass={notFoundMeta.rootClass}
                Content={NotFoundContent}
              />
            )}
          />
        </Route>
      </Routes>
    </Suspense>
  );
}
