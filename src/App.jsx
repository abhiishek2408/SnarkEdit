import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import InfoPage from './pages/InfoPage';
import ImageReducerPage from './pages/ImageReducerPage';
import ImageEnhancerPage from './pages/ImageEnhancerPage';
import ImageToPdfPage from './pages/ImageToPdfPage';
import DocumentMergerPage from './pages/DocumentMergerPage';
import PdfMergerPage from './pages/PdfMergerPage';
import PdfPageStackerPage from './pages/PdfPageStackerPage';
import PdfWhitespaceCropPage from './pages/PdfWhitespaceCropPage';
import PdfPageSplitterPage from './pages/PdfPageSplitterPage';
import PdfRemovePagesPage from './pages/PdfRemovePagesPage';
import EditPdfPage from './pages/EditPdfPage';
import PdfOrganizePage from './pages/PdfOrganizePage';
import CloudVideoPlayerPage from './pages/CloudVideoPlayerPage';
import AppToolRail from './components/AppToolRail';

function App() {
  const [theme, setTheme] = useState('light');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  return (
    <BrowserRouter>
      <>
        <Routes>
          <Route path="/" element={<Dashboard theme={theme} toggleTheme={toggleTheme} />} />
          <Route path="/photo-editor" element={<Dashboard theme={theme} toggleTheme={toggleTheme} initialStudioMode />} />
          <Route path="/blank-canvas" element={<Dashboard theme={theme} toggleTheme={toggleTheme} initialBlankCanvas />} />
          <Route path="/reduce-image-size" element={<ImageReducerPage theme={theme} toggleTheme={toggleTheme} />} />
          <Route path="/enhance-image" element={<ImageEnhancerPage theme={theme} toggleTheme={toggleTheme} />} />
          <Route path="/image-to-pdf" element={<ImageToPdfPage theme={theme} toggleTheme={toggleTheme} />} />
          <Route path="/create-pdf-from-image" element={<ImageToPdfPage theme={theme} toggleTheme={toggleTheme} />} />
          <Route path="/merge-pdf" element={<PdfMergerPage theme={theme} toggleTheme={toggleTheme} />} />
          <Route path="/merge-pdf-files" element={<PdfMergerPage theme={theme} toggleTheme={toggleTheme} />} />
          <Route path="/combine-pdf" element={<PdfMergerPage theme={theme} toggleTheme={toggleTheme} />} />
          <Route path="/merge-documents" element={<PdfMergerPage theme={theme} toggleTheme={toggleTheme} />} />
          <Route path="/stack-pdf-pages" element={<PdfPageStackerPage theme={theme} toggleTheme={toggleTheme} />} />
          <Route path="/crop-pdf-whitespace" element={<PdfWhitespaceCropPage theme={theme} toggleTheme={toggleTheme} />} />
          <Route path="/crop-pdf" element={<PdfWhitespaceCropPage theme={theme} toggleTheme={toggleTheme} />} />
          <Route path="/crop-pdf-pages" element={<PdfWhitespaceCropPage theme={theme} toggleTheme={toggleTheme} />} />
          <Route path="/remove-pdf-pages" element={<PdfRemovePagesPage theme={theme} toggleTheme={toggleTheme} />} />
          <Route path="/delete-pdf-pages" element={<PdfRemovePagesPage theme={theme} toggleTheme={toggleTheme} />} />
          <Route path="/split-pdf-page" element={<PdfPageSplitterPage theme={theme} toggleTheme={toggleTheme} />} />
          <Route path="/divide-pdf-page" element={<PdfPageSplitterPage theme={theme} toggleTheme={toggleTheme} />} />
          <Route path="/info/:pageId" element={<InfoPage theme={theme} toggleTheme={toggleTheme} />} />
          <Route path="/edit-pdf" element={<EditPdfPage theme={theme} toggleTheme={toggleTheme} />} />
          <Route path="/organize-pdf" element={<PdfOrganizePage theme={theme} toggleTheme={toggleTheme} />} />
          <Route path="/organize-pdf-pages" element={<PdfOrganizePage theme={theme} toggleTheme={toggleTheme} />} />
          <Route path="/arrange-pdf-pages" element={<PdfOrganizePage theme={theme} toggleTheme={toggleTheme} />} />
          <Route path="/video-player" element={<CloudVideoPlayerPage theme={theme} toggleTheme={toggleTheme} />} />
          <Route path="/cloud-video-player" element={<CloudVideoPlayerPage theme={theme} toggleTheme={toggleTheme} />} />
          <Route path="/open-video" element={<CloudVideoPlayerPage theme={theme} toggleTheme={toggleTheme} />} />
          <Route path="/terabox-player" element={<CloudVideoPlayerPage theme={theme} toggleTheme={toggleTheme} />} />
        </Routes>
        <AppToolRail />
      </>
    </BrowserRouter>
  );
}

export default App;
