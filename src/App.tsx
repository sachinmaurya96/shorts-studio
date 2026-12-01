import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster as Sonner } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { FactsProvider } from '@/features/shorts/state/FactsProvider';
import ShortsStudio from '@/features/shorts/ShortsStudio';

export default function App() {
  return <TooltipProvider><FactsProvider><Sonner /><BrowserRouter><Routes>
    <Route path="/shorts" element={<ShortsStudio />} />
    <Route path="*" element={<Navigate to="/shorts" replace />} />
  </Routes></BrowserRouter></FactsProvider></TooltipProvider>;
}
