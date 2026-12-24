import { Route, Routes } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout.jsx';
import { Home } from '../pages/Home.jsx';
import { Forbidden } from '../pages/Forbidden.jsx';
import { NotFound } from '../pages/NotFound.jsx';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="forbidden" element={<Forbidden />} />
        <Route path="not-found" element={<NotFound />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
