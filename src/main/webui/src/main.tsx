import '@fontsource/lilita-one/400.css';
import '@fontsource-variable/nunito/wght.css';
import './styles.css';
import './desk.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Account from './pages/Account';
import Assistants from './pages/Assistants';
import Contract from './pages/Contract';
import Editor from './pages/Editor';
import Home from './pages/Home';
import Host from './pages/Host';
import Join from './pages/Join';
import Legal from './pages/Legal';
import Play from './pages/Play';
import Quizzes from './pages/Quizzes';
import Report from './pages/Report';
import Results from './pages/Results';
import { SHOW_LEGAL } from './legal';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/host/:code" element={<Host />} />
        <Route path="/play/:code" element={<Play />} />
        <Route path="/join" element={<Join />} />
        <Route path="/quizzes" element={<Quizzes />} />
        <Route path="/quizzes/:id" element={<Editor />} />
        <Route path="/results" element={<Results />} />
        <Route path="/results/:id" element={<Report />} />
        <Route path="/account" element={<Account />} />
        <Route path="/assistants" element={<Assistants />} />
        {SHOW_LEGAL && <Route path="/impressum" element={<Legal page="imprint" />} />}
        {SHOW_LEGAL && <Route path="/avv" element={<Contract />} />}
        {SHOW_LEGAL && <Route path="/datenschutz" element={<Legal page="privacy" />} />}
        <Route path="*" element={<Home />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
