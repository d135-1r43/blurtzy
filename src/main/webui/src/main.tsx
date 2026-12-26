import '@fontsource/lilita-one/400.css';
import '@fontsource-variable/nunito/wght.css';
import './styles.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Editor from './pages/Editor';
import Home from './pages/Home';
import Host from './pages/Host';
import Play from './pages/Play';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/host/:code" element={<Host />} />
        <Route path="/play/:code" element={<Play />} />
        <Route path="/make" element={<Editor />} />
        <Route path="/make/:id" element={<Editor />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
