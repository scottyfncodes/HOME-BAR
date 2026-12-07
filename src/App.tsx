import { Navigate, Route, Routes } from 'react-router-dom';
import { About } from './screens/About.tsx';
import { Bar } from './screens/Bar.tsx';
import { Bartender } from './screens/Bartender.tsx';
import { Expand } from './screens/Expand.tsx';
import { Collection, Explore } from './screens/Explore.tsx';
import { Favorites } from './screens/Favorites.tsx';
import { Ingredient } from './screens/Ingredient.tsx';
import { Make } from './screens/Make.tsx';
import { NotFound } from './screens/NotFound.tsx';
import { Recipe } from './screens/Recipe.tsx';
import { Shopping } from './screens/Shopping.tsx';
import { Welcome } from './screens/Welcome.tsx';
import { useAppState } from './store/app.ts';
import { Layout } from './ui/Layout.tsx';

export function App() {
  const onboarded = useAppState().onboarded;
  return (
    <Routes>
      <Route path="/drinks/:id/make" element={<Bartender />} />
      <Route element={<Layout />}>
        <Route index element={onboarded ? <Make /> : <Welcome />} />
        <Route path="/index.html" element={<Navigate to="/" replace />} />
        <Route path="/bar" element={<Bar />} />
        <Route path="/bar/expand" element={<Expand />} />
        <Route path="/bar/shopping" element={<Shopping />} />
        <Route path="/bar/ingredient/:id" element={<Ingredient />} />
        <Route path="/explore" element={<Explore />} />
        <Route path="/explore/collection/:id" element={<Collection />} />
        <Route path="/drinks/:id" element={<Recipe />} />
        <Route path="/favorites" element={<Favorites />} />
        <Route path="/about" element={<About />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
