import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { ADMIN_PRIMARY_EMAIL, auth, db } from '../lib/firebase';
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
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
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
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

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

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      const isSingleAdmin = Boolean(
        nextUser &&
          nextUser.emailVerified &&
          nextUser.email?.toLowerCase() === ADMIN_PRIMARY_EMAIL.toLowerCase()
      );
      setIsAdmin(isSingleAdmin);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const refreshPublicData = useCallback(async () => {
    try {
      const [settingsSnap, logoSnap, qrSnap, newsSnap, projectsSnap, gallerySnap, pageSnap] =
        await Promise.allSettled([
          getDoc(doc(db, 'settings', 'site')),
          getDoc(doc(db, 'mediaAssets', 'logo')),
          getDoc(doc(db, 'mediaAssets', 'upi_qr')),
          getDocs(query(collection(db, 'news'), where('isPublished', '==', true), limit(25))),
          getDocs(query(collection(db, 'projects'), orderBy('order', 'asc'), limit(25))),
          getDocs(query(collection(db, 'gallery'), limit(40))),
          getDocs(query(collection(db, 'pageContent'), limit(10))),
        ]);

      if (settingsSnap.status === 'fulfilled' && settingsSnap.value.exists()) {
        const d = settingsSnap.value.data();
        setSettings({
          livesTouched: String(d.livesTouched || '[ADD NUMBER]'),
          familiesSupported: String(d.familiesSupported || '[ADD NUMBER]'),
          volunteersConnected: String(d.volunteersConnected || '[ADD NUMBER]'),
          socialInitiatives: String(d.socialInitiatives || '[ADD NUMBER]'),
          youtubeVideoId: String(d.youtubeVideoId || ''),
        });
      }

      if (logoSnap.status === 'fulfilled' && logoSnap.value.exists()) {
        const d = logoSnap.value.data();
        if (typeof d.dataUrl === 'string' && d.dataUrl.startsWith('data:image/')) {
          setLogoDataUrl(d.dataUrl);
        }
      }

      if (qrSnap.status === 'fulfilled' && qrSnap.value.exists()) {
        const d = qrSnap.value.data();
        if (typeof d.dataUrl === 'string' && d.dataUrl.startsWith('data:image/')) {
          setUpiQrDataUrl(d.dataUrl);
        }
      }

      if (newsSnap.status === 'fulfilled' && !newsSnap.value.empty) {
        const loaded: NewsItemData[] = newsSnap.value.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            title: String(d.title || ''),
            date: String(d.date || ''),
            category: d.category === 'event' || d.category === 'update' ? d.category : 'news',
            summary: typeof d.summary === 'string' ? d.summary : '',
            isPublished: Boolean(d.isPublished),
          };
        });
        if (loaded.length > 0) setNews(loaded);
      }

      if (projectsSnap.status === 'fulfilled' && !projectsSnap.value.empty) {
        const loaded: ProjectItemData[] = projectsSnap.value.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            slug: String(d.slug || docSnap.id),
            title: String(d.title || ''),
            summary: String(d.summary || ''),
            description: typeof d.description === 'string' ? d.description : '',
            location: typeof d.location === 'string' ? d.location : '',
            launchYear: typeof d.launchYear === 'string' ? d.launchYear : '',
            featured: Boolean(d.featured),
            order: typeof d.order === 'number' ? d.order : 10,
            imageUrl: typeof d.imageUrl === 'string' ? d.imageUrl : '',
          };
        });
        if (loaded.length > 0) setProjects(loaded);
      }

      if (gallerySnap.status === 'fulfilled' && !gallerySnap.value.empty) {
        const loaded: GalleryItemData[] = gallerySnap.value.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            title: String(d.title || ''),
            mediaType: d.mediaType === 'video' ? 'video' : 'photo',
            category: String(d.category || 'Community'),
            mediaUrl: String(d.mediaUrl || ''),
            caption: typeof d.caption === 'string' ? d.caption : '',
          };
        });
        if (loaded.length > 0) setGallery(loaded);
      }

      if (pageSnap.status === 'fulfilled' && !pageSnap.value.empty) {
        const nextMap: Record<string, PageContentData> = {};
        pageSnap.value.docs.forEach((docSnap) => {
          const d = docSnap.data();
          nextMap[docSnap.id] = {
            slug: String(d.slug || docSnap.id),
            heading: String(d.heading || ''),
            subheading: typeof d.subheading === 'string' ? d.subheading : '',
            body: typeof d.body === 'string' ? d.body : '',
          };
        });
        setPageContent(nextMap);
      }
    } finally {
      setPublicLoaded(true);
    }
  }, []);

  useEffect(() => {
    refreshPublicData();
  }, [refreshPublicData]);

  return (
    <SiteContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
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
