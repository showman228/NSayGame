import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Header } from '../components/Header';
import { Bracket } from '../features/bracket/Bracket';
import { CreateTemplate } from '../features/templates/CreateTemplate';
import { TierList } from '../features/tierlist/TierList';
import { Wordle } from '../features/wordle/Wordle';
import { WordleSetup } from '../features/wordle/WordleSetup';
import { WordListEditor } from '../features/words/WordListEditor';
import { Home } from '../pages/Home';
import { PickTemplate } from '../pages/PickTemplate';

const THEME_KEY = 'nsaygame_theme';

export function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'light' ? 'light' : 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  return (
    <BrowserRouter>
      <Header theme={theme} onToggleTheme={toggleTheme} />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/wordle" element={<WordleSetup />} />
        <Route path="/words/new" element={<WordListEditor />} />
        <Route path="/words/:wordListId" element={<WordListEditor />} />
        <Route path="/play/wordle/:wordListId" element={<Wordle />} />
        <Route path="/create" element={<CreateTemplate />} />
        <Route path="/edit/:templateId" element={<CreateTemplate />} />
        <Route path="/pick/wordle" element={<Navigate to="/wordle" replace />} />
        <Route path="/pick/:game" element={<PickTemplate />} />
        <Route path="/play/tierlist/:templateId" element={<TierList />} />
        <Route path="/play/bracket/:templateId" element={<Bracket />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
