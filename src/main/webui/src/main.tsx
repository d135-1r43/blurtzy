import '@fontsource/lilita-one/400.css';
import '@fontsource-variable/nunito/wght.css';
import './styles.css';
import './desk.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Assistants from './pages/Assistants';
import Editor from './pages/Editor';
import Home from './pages/Home';
import Host from './pages/Host';
import Join from './pages/Join';
import Play from './pages/Play';
import Quizzes from './pages/Quizzes';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/host/:code" element={<Host />} />
        <Route path="/play/:code" element={<Play />} />
        <Route path="/join" element={<Join />} />
        <Route path="/quizzes" element={<Quizzes />} />
        <Route path="/quizzes/:id" element={<Editor />} />
        <Route path="/assistants" element={<Assistants />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
