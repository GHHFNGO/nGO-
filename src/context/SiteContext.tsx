import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api';
import {
  DEFAULT_COUNTERS,
  DEFAULT_GALLERY,
  DEFAULT_NEWS,
  DEFAULT_PROJECTS,
  GalleryItemData,
  NewsItemData,
  ProjectItemData,
} from '../lib/siteData';

export interface SiteSettingsState {
  livesTouched: string;
  familiesSupported: string;
  volunteersConnected: string;
  socialInitiatives: string;
  youtubeVideoId: string;
}

export interface PageContentData {
  slug: string;
  heading: string;
  subheading?: string;
  body?: string;
}

interface SiteContextValue {
  dbConfigured: boolean;
  dbConnected: boolean;
  authReady: boolean;
  isAdmin: boolean;
  adminEmail: string;
  needsAdminSetup: boolean;
  refreshAdminStatus: () => Promise<void>;
  settings: SiteSettingsState;
  logoDataUrl: string | null;
  upiQrDataUrl: string | null;
  news: NewsItemData[];
  projects: ProjectItemData[];
  gallery: GalleryItemData[];
  pageContent: Record<string, PageContentData>;
  publicLoaded: boolean;
  refreshPublicData: () => Promise<void>;
  toast: { message: string; type: 'success' | 'error' } | null;
  showToast: (message: string, type?: 'success' | 'error') => void;
}

const SiteContext = createContext<SiteContextValue | null>(null);

export function SiteProvider({ children }: { children: React.ReactNode }) {
  const [dbConfigured, setDbConfigured] = useState(false);
  const [dbConnected, setDbConnected] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminEmail, setAdminEmail] = useState('ghhffoundation@gmail.com');
  const [needsAdminSetup, setNeedsAdminSetup] = useState(false);

  const [settings, setSettings] = useState<SiteSettingsState>(DEFAULT_COUNTERS);
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
  const [upiQrDataUrl, setUpiQrDataUrl] = useState<string | null>(null);
  const [news, setNews] = useState<NewsItemData[]>(DEFAULT_NEWS);
  const [projects, setProjects] = useState<ProjectItemData[]>(DEFAULT_PROJECTS);
  const [gallery, setGallery] = useState<GalleryItemData[]>(DEFAULT_GALLERY);
  const [pageContent, setPageContent] = useState<Record<string, PageContentData>>({});
  const [publicLoaded, setPublicLoaded] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3800);
  }, []);

  const refreshAdminStatus = useCallback(async () => {
    try {
      const status = await api.getAdminStatus();
      setDbConfigured(Boolean(status.configured));
      setDbConnected(Boolean(status.dbConnected));
      setNeedsAdminSetup(Boolean(status.needsSetup));
      setIsAdmin(Boolean(status.authenticated));
      if (status.adminEmail) setAdminEmail(status.adminEmail);
    } catch {
      setIsAdmin(false);
    } finally {
      setAuthReady(true);
    }
  }, []);

  const refreshPublicData = useCallback(async () => {
    try {
      const data = await api.getPublicBootstrap();
      setDbConfigured(Boolean(data.configured));
      setDbConnected(Boolean(data.dbConnected));

      if (data.settings) setSettings(data.settings);
      if (data.logoDataUrl) setLogoDataUrl(data.logoDataUrl);
      if (data.upiQrDataUrl) setUpiQrDataUrl(data.upiQrDataUrl);
      if (Array.isArray(data.news) && data.news.length > 0) setNews(data.news);
      if (Array.isArray(data.projects) && data.projects.length > 0) setProjects(data.projects);
      if (Array.isArray(data.gallery) && data.gallery.length > 0) setGallery(data.gallery);
      if (data.pageContent) setPageContent(data.pageContent);
    } catch {
      // Keep built-in defaults gracefully when MySQL isn't connected yet
    } finally {
      setPublicLoaded(true);
    }
  }, []);

  useEffect(() => {
    refreshPublicData();
    refreshAdminStatus();
  }, [refreshPublicData, refreshAdminStatus]);

  return (
    <SiteContext.Provider
      value={{
        dbConfigured,
        dbConnected,
        authReady,
        isAdmin,
        adminEmail,
        needsAdminSetup,
        refreshAdminStatus,
        settings,
        logoDataUrl,
        upiQrDataUrl,
        news,
        projects,
        gallery,
        pageContent,
        publicLoaded,
        refreshPublicData,
        toast,
        showToast,
      }}
    >
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[120] px-5 py-3 rounded-[4px] text-[13px] font-medium text-white shadow-lg transition-all ${
            toast.type === 'error' ? 'bg-red-600' : 'bg-[#15803d]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </SiteContext.Provider>
  );
}

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite must be used within SiteProvider');
  return ctx;
}
