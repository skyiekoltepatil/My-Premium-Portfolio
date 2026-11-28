import { lazy, Suspense, useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { Analytics } from '@vercel/analytics/react';
import ErrorBoundary from './components/effects/ErrorBoundary';
import { Layout as DesktopLayout } from './components/layout/Layout';
import { RouteFallback, SitePreloader } from './components/layout/SitePreloader';

const pageLoaders = {
  home: () => import('./pages/Home'),
  about: () => import('./pages/About'),
  experience: () => import('./pages/Experience'),
  hobbies: () => import('./pages/Hobbies'),
  funGames: () => import('./pages/FunGames'),
  contact: () => import('./pages/Contact'),
  quote: () => import('./pages/Quote'),
  project: () => import('./pages/Project'),
  admin: () => import('./pages/AdminMessages'),
  contactSection: () => import('./components/sections/ContactSection'),
  quoteSection: () => import('./components/sections/QuoteSection'),
  aboutSection: () => import('./components/sections/AboutSection'),
  photoGallery: () => import('./components/sections/PhotoGallery'),
  aiAssistant: () => import('./components/assistant/AIAssistant'),
};

const ALL_PRELOADERS = Object.values(pageLoaders);

const HomeDesktop = lazy(() => pageLoaders.home().then((m) => ({ default: m.Home })));
const AboutDesktop = lazy(() => pageLoaders.about().then((m) => ({ default: m.About })));
const ExperienceDesktop = lazy(() => pageLoaders.experience().then((m) => ({ default: m.Experience })));
const HobbiesDesktop = lazy(() => pageLoaders.hobbies().then((m) => ({ default: m.Hobbies })));
const FunGamesDesktop = lazy(() => pageLoaders.funGames().then((m) => ({ default: m.FunGames })));
const ContactDesktop = lazy(() => pageLoaders.contact().then((m) => ({ default: m.Contact })));
const QuoteDesktop = lazy(() => pageLoaders.quote().then((m) => ({ default: m.Quote })));
const ProjectDesktop = lazy(() => pageLoaders.project().then((m) => ({ default: m.Project })));
const AdminMessages = lazy(() => pageLoaders.admin().then((m) => ({ default: m.AdminMessages })));

const ContactSection = lazy(() => pageLoaders.contactSection().then((m) => ({ default: m.ContactSection })));
const QuoteSection = lazy(() => pageLoaders.quoteSection().then((m) => ({ default: m.QuoteSection })));
const AboutSection = lazy(() => pageLoaders.aboutSection().then((m) => ({ default: m.AboutSection })));
const PhotoGallery = lazy(() => pageLoaders.photoGallery().then((m) => ({ default: m.PhotoGallery })));

const FullHomePageDesktop = () => (
  <Suspense fallback={<RouteFallback />}>
    <HomeDesktop />
    <PhotoGallery />
    <QuoteSection />
    <AboutSection />
    <ExperienceDesktop />
    <ContactSection />
  </Suspense>
);

export default function App() {
  const [isPreloaded, setIsPreloaded] = useState(false);

  return (
    <ErrorBoundary>
      {!isPreloaded && (
        <SitePreloader
          loaders={ALL_PRELOADERS}
          onComplete={() => setIsPreloaded(true)}
        />
      )}
      <BrowserRouter>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<DesktopLayout />}>
              <Route index element={<FullHomePageDesktop />} />
              <Route path="about" element={<AboutDesktop />} />
              <Route path="experience" element={<ExperienceDesktop />} />
              <Route path="hobbies" element={<HobbiesDesktop />} />
              <Route path="fun-games" element={<FunGamesDesktop />} />
              <Route path="contact" element={<ContactDesktop />} />
              <Route path="quote" element={<QuoteDesktop />} />
              <Route path="project" element={<ProjectDesktop />} />
              <Route path="admin" element={<AdminMessages />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
      <SpeedInsights />
      <Analytics />
    </ErrorBoundary>
  );
}