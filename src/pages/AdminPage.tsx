import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from 'react';
import {
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  Download,
  Eye,
  EyeOff,
  FileImage,
  Globe,
  HandHeart,
  ImagePlus,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Newspaper,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { PageShell } from '../components/PageShell';
import { GhhfLogo, UpiQrDisplay } from '../components/BrandMark';
import { useSite } from '../context/SiteContext';
import {
  ADMIN_PRIMARY_EMAIL,
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { downloadSampleCertificatePdf, downloadSampleReceiptPdf } from '../lib/pdf';
import {
  DEFAULT_NEWS,
  DEFAULT_PROJECTS,
  GHHF_INFO,
  extractYouTubeId,
  formatINR,
} from '../lib/siteData';

type AdminTab =
  | 'overview'
  | 'enquiries'
  | 'volunteers'
  | 'donations'
  | 'news'
  | 'gallery'
  | 'projects'
  | 'pages'
  | 'settings';

interface EnquiryRow {
  id: string;
  name: string;
  mobile: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'contacted' | 'resolved';
  dateLabel: string;
}

interface VolunteerRow {
  id: string;
  name: string;
  mobile: string;
  email: string;
  city: string;
  profession: string;
  interest: string;
  status: 'new' | 'contacted' | 'active' | 'archived';
  dateLabel: string;
}

interface DonationRow {
  id: string;
  receiptNo: string;
  donorName: string;
  mobile: string;
  email: string;
  amount: number;
  purpose: string;
  paymentMethod: string;
  utrReference: string;
  status: 'pending_verification' | 'verified' | 'rejected';
  isSample: boolean;
  dateLabel: string;
}

function formatFirestoreDate(val: unknown): string {
  const ts = val as { toDate?: () => Date } | undefined;
  if (ts && typeof ts.toDate === 'function') {
    return ts.toDate().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  return 'Recent';
}

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (v: string | number) => {
    const s = String(v ?? '');
    return `"${s.replace(/"/g, '""')}"`;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

async function compressImageToDataUrl(
  file: File,
  maxDim = 420
): Promise<{ dataUrl: string; mimeType: 'image/png' | 'image/jpeg' | 'image/webp' }> {
  const bitmap = await new Promise<HTMLImageElement>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.drawImage(bitmap, 0, 0, width, height);

  // Prefer PNG for logo/QR sharpness; fallback to JPEG/WebP if exceeding Firestore budget
  const pngUrl = canvas.toDataURL('image/png');
  if (pngUrl.length <= 240000) {
    return { dataUrl: pngUrl, mimeType: 'image/png' };
  }
  const webpUrl = canvas.toDataURL('image/webp', 0.85);
  if (webpUrl.length <= 240000) {
    return { dataUrl: webpUrl, mimeType: 'image/webp' };
  }
  const jpgUrl = canvas.toDataURL('image/jpeg', 0.8);
  if (jpgUrl.length <= 240000) {
    return { dataUrl: jpgUrl, mimeType: 'image/jpeg' };
  }
  throw new Error('Image is still too large after compression. Please choose a smaller PNG/JPG.');
}

function AdminWorkspace() {
  const {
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
    refreshPublicData,
    showToast,
  } = useSite();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [signingIn, setSigningIn] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [sendingVerification, setSendingVerification] = useState(false);
  const [loadingAdminData, setLoadingAdminData] = useState(false);

  const [enquiries, setEnquiries] = useState<EnquiryRow[]>([]);
  const [volunteers, setVolunteers] = useState<VolunteerRow[]>([]);
  const [donations, setDonations] = useState<DonationRow[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  // News form
  const [newsTitle, setNewsTitle] = useState('');
  const [newsDate, setNewsDate] = useState('');
  const [newsCategory, setNewsCategory] = useState<'news' | 'event' | 'update'>('news');
  const [newsSummary, setNewsSummary] = useState('');

  // Gallery form
  const [galTitle, setGalTitle] = useState('');
  const [galType, setGalType] = useState<'photo' | 'video'>('photo');
  const [galCategory, setGalCategory] = useState('Community');
  const [galUrl, setGalUrl] = useState('');
  const [galCaption, setGalCaption] = useState('');

  // Project form
  const [projSlug, setProjSlug] = useState('');
  const [projTitle, setProjTitle] = useState('');
  const [projSummary, setProjSummary] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projLocation, setProjLocation] = useState('');
  const [projYear, setProjYear] = useState('');
  const [projOrder, setProjOrder] = useState(1);
  const [projImageUrl, setProjImageUrl] = useState('');
  const [projFeatured, setProjFeatured] = useState(true);

  // Page Content form
  const [pageSlug, setPageSlug] = useState<'about' | 'causes' | 'transparency' | 'contact' | 'home'>('about');
  const [pageHeading, setPageHeading] = useState('');
  const [pageSubheading, setPageSubheading] = useState('');
  const [pageBody, setPageBody] = useState('');

  // Settings / Counters form
  const [counterLives, setCounterLives] = useState(settings.livesTouched);
  const [counterFamilies, setCounterFamilies] = useState(settings.familiesSupported);
  const [counterVols, setCounterVols] = useState(settings.volunteersConnected);
  const [counterInit, setCounterInit] = useState(settings.socialInitiatives);
  const [ytVideoInput, setYtVideoInput] = useState(settings.youtubeVideoId);

  useEffect(() => {
    setCounterLives(settings.livesTouched);
    setCounterFamilies(settings.familiesSupported);
    setCounterVols(settings.volunteersConnected);
    setCounterInit(settings.socialInitiatives);
    setYtVideoInput(settings.youtubeVideoId);
  }, [settings]);

  useEffect(() => {
    const existingPage = pageContent[pageSlug];
    setPageHeading(existingPage?.heading || '');
    setPageSubheading(existingPage?.subheading || '');
    setPageBody(existingPage?.body || '');
  }, [pageSlug, pageContent]);

  const loadAdminRecords = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingAdminData(true);
    try {
      const [enqSnap, volSnap, donSnap] = await Promise.all([
        getDocs(query(collection(db, 'enquiries'), orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(collection(db, 'volunteers'), orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(collection(db, 'donations'), orderBy('createdAt', 'desc'), limit(100))),
      ]);

      setEnquiries(
        enqSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name || ''),
            mobile: String(data.mobile || ''),
            email: String(data.email || ''),
            subject: String(data.subject || ''),
            message: String(data.message || ''),
            status:
              data.status === 'contacted' || data.status === 'resolved' ? data.status : 'new',
            dateLabel: formatFirestoreDate(data.createdAt),
          };
        })
      );

      setVolunteers(
        volSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name || ''),
            mobile: String(data.mobile || ''),
            email: String(data.email || ''),
            city: String(data.city || ''),
            profession: String(data.profession || ''),
            interest: String(data.interest || ''),
            status:
              data.status === 'contacted' || data.status === 'active' || data.status === 'archived'
                ? data.status
                : 'new',
            dateLabel: formatFirestoreDate(data.createdAt),
          };
        })
      );

      setDonations(
        donSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            receiptNo: String(data.receiptNo || d.id),
            donorName: String(data.donorName || ''),
            mobile: String(data.mobile || ''),
            email: String(data.email || ''),
            amount: Number(data.amount || 0),
            purpose: String(data.purpose || ''),
            paymentMethod: String(data.paymentMethod || ''),
            utrReference: String(data.utrReference || ''),
            status:
              data.status === 'verified' || data.status === 'rejected'
                ? data.status
                : 'pending_verification',
            isSample: Boolean(data.isSample),
            dateLabel: formatFirestoreDate(data.createdAt),
          };
        })
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'admin-records');
    } finally {
      setLoadingAdminData(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (authReady && isAdmin) {
      loadAdminRecords();
    }
  }, [authReady, isAdmin, loadAdminRecords]);

  const handleSignIn = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const normalizedEmail = loginEmail.trim().toLowerCase();

    if (normalizedEmail !== ADMIN_PRIMARY_EMAIL.toLowerCase()) {
      setLoginError(
        `Access denied. This Admin Panel is currently locked to ${ADMIN_PRIMARY_EMAIL}.`
      );
      return;
    }
    if (!loginPassword) {
      setLoginError('Please enter your admin password.');
      return;
    }

    setSigningIn(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, normalizedEmail, loginPassword);
      setLoginPassword('');
      await cred.user.reload();
      if (!cred.user.emailVerified) {
        setLoginError(
          'Password accepted, but your admin email is not verified yet in Firebase. Click "Send Verification Email" below, open the link in your inbox (check Spam too), then click "I Have Verified — Refresh".'
        );
      } else {
        await cred.user.getIdToken(true);
      }
    } catch (err) {
      const code = (err as { code?: string })?.code || 'unknown';
      if (code === 'auth/operation-not-allowed') {
        setLoginError(
          'Email/Password sign-in is still disabled in Firebase Console (auth/operation-not-allowed). Open Firebase Console → Authentication → Sign-in method → Email/Password → Enable & Save.'
        );
      } else if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setLoginError(
          `Invalid admin ID or password (${code}). Confirm the user ${ADMIN_PRIMARY_EMAIL} exists under Firebase Console → Authentication → Users and re-enter the exact password.`
        );
      } else if (code === 'auth/too-many-requests') {
        setLoginError(`Too many attempts (${code}). Please wait a minute and try again.`);
      } else {
        setLoginError(`Sign-in failed (${code}). Please check your Firebase Auth settings.`);
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSendVerification = async () => {
    if (!auth.currentUser) return;
    setSendingVerification(true);
    setLoginError('');
    try {
      await sendEmailVerification(auth.currentUser);
      showToast('Verification email sent. Check your inbox and spam folder.');
    } catch (err) {
      const code = (err as { code?: string })?.code || 'unknown';
      setLoginError(`Could not send verification email (${code}).`);
      showToast('Could not send verification email right now.', 'error');
    } finally {
      setSendingVerification(false);
    }
  };

  const handleRefreshVerification = async () => {
    if (!auth.currentUser) return;
    setLoginError('');
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      if (auth.currentUser.emailVerified) {
        window.location.reload();
      } else {
        setLoginError('Email is still marked unverified in Firebase. Please click the verification link in your inbox (or spam folder) first.');
      }
    } catch (err) {
      const code = (err as { code?: string })?.code || 'unknown';
      setLoginError(`Could not refresh verification status (${code}).`);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setEnquiries([]);
    setVolunteers([]);
    setDonations([]);
    showToast('Signed out of Admin Portal.');
  };

  const updateEnquiryStatus = async (id: string, status: EnquiryRow['status']) => {
    try {
      await updateDoc(doc(db, 'enquiries', id), { status });
      setEnquiries((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
      showToast('Enquiry status updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `enquiries/${id}`);
    }
  };

  const deleteEnquiry = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'enquiries', id));
      setEnquiries((prev) => prev.filter((r) => r.id !== id));
      showToast('Enquiry deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `enquiries/${id}`);
    }
  };

  const updateVolunteerStatus = async (id: string, status: VolunteerRow['status']) => {
    try {
      await updateDoc(doc(db, 'volunteers', id), { status });
      setVolunteers((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
      showToast('Volunteer status updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `volunteers/${id}`);
    }
  };

  const deleteVolunteer = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'volunteers', id));
      setVolunteers((prev) => prev.filter((r) => r.id !== id));
      showToast('Volunteer record deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `volunteers/${id}`);
    }
  };

  const updateDonationStatus = async (row: DonationRow, status: DonationRow['status']) => {
    try {
      const batch = writeBatch(db);
      const isSample = status !== 'verified';
      batch.update(doc(db, 'donations', row.id), { status, isSample });
      batch.update(doc(db, 'receiptLookups', row.receiptNo), { status, isSample });
      await batch.commit();
      setDonations((prev) =>
        prev.map((d) => (d.id === row.id ? { ...d, status, isSample } : d))
      );
      showToast(`Donation marked ${status.replace('_', ' ')}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `donations/${row.id}`);
    }
  };

  const deleteDonation = async (row: DonationRow) => {
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'donations', row.id));
      batch.delete(doc(db, 'receiptLookups', row.receiptNo));
      await batch.commit();
      setDonations((prev) => prev.filter((d) => d.id !== row.id));
      showToast('Donation record removed.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `donations/${row.id}`);
    }
  };

  const handleAddNews = async (e: FormEvent) => {
    e.preventDefault();
    const id = `news-${Date.now()}`;
    try {
      await setDoc(doc(db, 'news', id), {
        title: newsTitle.trim().slice(0, 180),
        date: (newsDate.trim() || 'Update').slice(0, 32),
        category: newsCategory,
        summary: newsSummary.trim().slice(0, 600),
        isPublished: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNewsTitle('');
      setNewsDate('');
      setNewsSummary('');
      await refreshPublicData();
      showToast('News item published to ticker and Gallery.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `news/${id}`);
    }
  };

  const handleDeleteNews = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'news', id));
      await refreshPublicData();
      showToast('News item deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `news/${id}`);
    }
  };

  const handleSeedDefaultNews = async () => {
    try {
      const batch = writeBatch(db);
      DEFAULT_NEWS.forEach((n) => {
        batch.set(doc(db, 'news', n.id), {
          title: n.title,
          date: n.date,
          category: n.category,
          summary: n.summary || '',
          isPublished: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
      await refreshPublicData();
      showToast('Default news items saved to Firestore.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'news');
    }
  };

  const handleAddGallery = async (e: FormEvent) => {
    e.preventDefault();
    const id = `gal-${Date.now()}`;
    try {
      await setDoc(doc(db, 'gallery', id), {
        title: galTitle.trim().slice(0, 140),
        mediaType: galType,
        category: galCategory.trim().slice(0, 60) || 'Community',
        mediaUrl: galUrl.trim().slice(0, 2000),
        caption: galCaption.trim().slice(0, 500),
        createdAt: serverTimestamp(),
      });
      setGalTitle('');
      setGalUrl('');
      setGalCaption('');
      await refreshPublicData();
      showToast('Gallery item added.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `gallery/${id}`);
    }
  };

  const handleDeleteGallery = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'gallery', id));
      await refreshPublicData();
      showToast('Gallery item removed.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `gallery/${id}`);
    }
  };

  const handleSaveProject = async (e: FormEvent) => {
    e.preventDefault();
    const cleanSlug = projSlug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '');
    if (!cleanSlug) {
      showToast('Please enter a valid slug (letters, numbers, hyphens).', 'error');
      return;
    }
    try {
      await setDoc(doc(db, 'projects', cleanSlug), {
        slug: cleanSlug,
        title: projTitle.trim().slice(0, 140),
        summary: projSummary.trim().slice(0, 400),
        description: projDesc.trim().slice(0, 2500),
        location: projLocation.trim().slice(0, 160),
        launchYear: projYear.trim().slice(0, 20),
        featured: projFeatured,
        order: Number(projOrder) || 1,
        imageUrl: projImageUrl.trim().slice(0, 2000),
        updatedAt: serverTimestamp(),
      });
      await refreshPublicData();
      showToast('Project saved and updated across site.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `projects/${cleanSlug}`);
    }
  };

  const handleSeedProjects = async () => {
    try {
      const batch = writeBatch(db);
      DEFAULT_PROJECTS.forEach((p) => {
        batch.set(doc(db, 'projects', p.slug), {
          slug: p.slug,
          title: p.title,
          summary: p.summary,
          description: p.description || '',
          location: p.location || '',
          launchYear: p.launchYear || '',
          featured: p.featured,
          order: p.order,
          imageUrl: p.imageUrl || '',
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
      await refreshPublicData();
      showToast('Default GHHF projects loaded into Firestore for editing.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'projects');
    }
  };

  const handleSavePageContent = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await setDoc(doc(db, 'pageContent', pageSlug), {
        slug: pageSlug,
        heading: pageHeading.trim().slice(0, 160),
        subheading: pageSubheading.trim().slice(0, 400),
        body: pageBody.trim().slice(0, 3000),
        updatedAt: serverTimestamp(),
      });
      await refreshPublicData();
      showToast(`Saved editable content for ${pageSlug} page.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `pageContent/${pageSlug}`);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    const ytId = ytVideoInput.trim() ? extractYouTubeId(ytVideoInput) || '' : '';
    try {
      await setDoc(doc(db, 'settings', 'site'), {
        livesTouched: counterLives.trim().slice(0, 40) || '[ADD NUMBER]',
        familiesSupported: counterFamilies.trim().slice(0, 40) || '[ADD NUMBER]',
        volunteersConnected: counterVols.trim().slice(0, 40) || '[ADD NUMBER]',
        socialInitiatives: counterInit.trim().slice(0, 40) || '[ADD NUMBER]',
        youtubeVideoId: ytId,
        updatedAt: serverTimestamp(),
      });
      await refreshPublicData();
      showToast('Counters & site settings updated across devices.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/site');
    }
  };

  const handleAssetUpload = async (
    key: 'logo' | 'upi_qr',
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { dataUrl, mimeType } = await compressImageToDataUrl(file, key === 'logo' ? 320 : 480);
      await setDoc(doc(db, 'mediaAssets', key), {
        key,
        mimeType,
        dataUrl,
        updatedAt: serverTimestamp(),
      });
      await refreshPublicData();
      showToast(key === 'logo' ? 'GHHF Logo uploaded!' : 'Official UPI QR updated!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed.';
      showToast(msg, 'error');
    } finally {
      e.target.value = '';
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-[60vh] pt-[130px] pb-20 flex items-center justify-center bg-[#f3f5f7]">
        <div className="text-[14px] text-[#666666]">Loading Admin Portal...</div>
      </div>
    );
  }

  // Only sign-in screen in the entire website (strictly single-admin Email & Password)
  if (!user || !isAdmin) {
    const isUnverifiedOwner =
      user &&
      !user.emailVerified &&
      user.email?.toLowerCase() === ADMIN_PRIMARY_EMAIL.toLowerCase();

    return (
      <section className="min-h-[75vh] pt-[140px] pb-24 bg-[#f3f5f7] flex items-center justify-center px-5">
        <div className="max-w-md w-full bg-white border border-[#dfe6ee] rounded-[4px] p-9 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-[#ecfdf3] flex items-center justify-center mx-auto mb-5">
            <ShieldCheck className="w-8 h-8 text-[#16a34a]" aria-hidden="true" />
          </div>
          <h1 className="text-[28px] font-bold text-black text-center mb-2">GHHF Admin Login</h1>
          <p className="text-[13.5px] leading-[22px] text-[#666666] text-center mb-6">
            Restricted access. Only the single authorized administrator ID and password can sign in.
          </p>

          {isUnverifiedOwner ? (
            <div className="space-y-3">
              <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-[4px] text-[13px] text-amber-900">
                Signed in as <strong>{user.email}</strong>, awaiting email verification for database security.
              </div>
              {loginError && (
                <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-[4px] text-[12.5px] text-red-700">
                  {loginError}
                </div>
              )}
              <button
                type="button"
                onClick={handleSendVerification}
                disabled={sendingVerification}
                className="btn-success w-full text-[14px] py-3.5"
              >
                {sendingVerification ? 'Sending...' : 'Send Verification Email'}
              </button>
              <button
                type="button"
                onClick={handleRefreshVerification}
                className="btn-primary w-full text-[14px] py-3.5"
              >
                I Have Verified — Refresh
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full text-[13px] text-[#666666] hover:text-black py-1.5 cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          ) : user && !isAdmin ? (
            <div className="space-y-4">
              <div className="p-3.5 bg-red-50 border border-red-200 rounded-[4px] text-[13px] text-red-700">
                Signed in as <strong>{user.email}</strong>, which is not permitted. Only the single authorized admin ID can access this panel.
              </div>
              <button type="button" onClick={handleSignOut} className="btn-primary w-full">
                Sign Out
              </button>
            </div>
          ) : (
            <form onSubmit={handleSignIn} className="space-y-4" autoComplete="off">
              <div>
                <label htmlFor="admin-email" className="block text-[13px] font-medium text-black mb-1.5">
                  Admin Email ID
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="Authorized admin email"
                  autoComplete="username"
                  className="w-full h-11 px-3.5 border border-[#dfe6ee] rounded-[4px] text-[14px] text-black focus:outline-none focus:border-[#16a34a]"
                />
              </div>
              <div>
                <label htmlFor="admin-password" className="block text-[13px] font-medium text-black mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter admin password"
                    autoComplete="current-password"
                    className="w-full h-11 pl-3.5 pr-11 border border-[#dfe6ee] rounded-[4px] text-[14px] text-black focus:outline-none focus:border-[#16a34a]"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#949494] hover:text-black cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {loginError && (
                <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-[4px] text-[12.5px] text-red-700 leading-[19px]">
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                disabled={signingIn}
                className="btn-success w-full"
              >
                {signingIn ? 'Signing In...' : 'Sign In to Admin Panel'}
              </button>
            </form>
          )}

          <div className="mt-6 text-center">
            <a href="/index.html" className="text-[13px] text-[#949494] hover:text-[#16a34a]">
              ← Return to Public Website
            </a>
          </div>
        </div>
      </section>
    );
  }

  const totalPledged = donations.reduce((acc, d) => acc + d.amount, 0);
  const queryLower = searchTerm.trim().toLowerCase();

  const filteredEnquiries = enquiries.filter(
    (r) =>
      !queryLower ||
      r.name.toLowerCase().includes(queryLower) ||
      r.email.toLowerCase().includes(queryLower) ||
      r.subject.toLowerCase().includes(queryLower)
  );
  const filteredVolunteers = volunteers.filter(
    (r) =>
      !queryLower ||
      r.name.toLowerCase().includes(queryLower) ||
      r.city.toLowerCase().includes(queryLower) ||
      r.interest.toLowerCase().includes(queryLower)
  );
  const filteredDonations = donations.filter(
    (r) =>
      !queryLower ||
      r.receiptNo.toLowerCase().includes(queryLower) ||
      r.donorName.toLowerCase().includes(queryLower) ||
      r.purpose.toLowerCase().includes(queryLower)
  );

  const navItems: { key: AdminTab; label: string; icon: typeof LayoutDashboard; count?: number }[] = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'enquiries', label: 'Enquiries', icon: MessageSquare, count: enquiries.length },
    { key: 'volunteers', label: 'Volunteers', icon: Users, count: volunteers.length },
    { key: 'donations', label: 'Donations', icon: HandHeart, count: donations.length },
    { key: 'news', label: 'News Ticker', icon: Newspaper },
    { key: 'gallery', label: 'Gallery', icon: ImagePlus },
    { key: 'projects', label: 'Projects & Causes', icon: Globe },
    { key: 'pages', label: 'Edit Pages', icon: FileImage },
    { key: 'settings', label: 'Counters & Logo/QR', icon: ShieldCheck },
  ];

  return (
    <section className="pt-[115px] pb-20 bg-[#f3f5f7] min-h-screen">
      <div className="ghhf-container">
        {/* Top Bar */}
        <div className="bg-white border border-[#dfe6ee] rounded-[4px] p-5 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <GhhfLogo logoDataUrl={logoDataUrl} size={44} />
            <div>
              <h1 className="text-[22px] font-bold text-black leading-tight">GHHF Admin Portal</h1>
              <div className="text-[12px] text-[#666666]">Signed in as {user.email}</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                loadAdminRecords();
                refreshPublicData();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#dfe6ee] rounded-[4px] text-[13px] font-medium text-black hover:border-[#16a34a] cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loadingAdminData ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-black text-white rounded-[4px] text-[13px] font-semibold hover:bg-[#16a34a] transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          {navItems.map(({ key, label, icon: Icon, count }) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setTab(key);
                setSearchTerm('');
              }}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-[4px] text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                tab === key
                  ? 'bg-[#16a34a] text-white'
                  : 'bg-white border border-[#dfe6ee] text-black hover:border-[#16a34a]'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              {label}
              {typeof count === 'number' && (
                <span className={`text-[11px] tabular-nums ${tab === key ? 'text-white/90' : 'text-[#949494]'}`}>
                  ({count})
                </span>
              )}
            </button>
          ))}
        </div>

        {/* OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                { label: 'Contact Enquiries', value: String(enquiries.length), action: () => setTab('enquiries') },
                { label: 'Volunteer Leads', value: String(volunteers.length), action: () => setTab('volunteers') },
                { label: 'Donation Records', value: String(donations.length), action: () => setTab('donations') },
                { label: 'Recorded Pledges (₹)', value: formatINR(totalPledged), action: () => setTab('donations') },
              ].map((tile) => (
                <button
                  key={tile.label}
                  type="button"
                  onClick={tile.action}
                  className="bg-white border border-[#dfe6ee] rounded-[4px] p-6 text-left hover:border-[#16a34a] transition-colors cursor-pointer"
                >
                  <div className="text-[12px] font-medium text-[#949494] uppercase tracking-[0.04em]">
                    {tile.label}
                  </div>
                  <div className="text-[32px] font-bold text-[#16a34a] tabular-nums mt-2 leading-none">
                    {tile.value}
                  </div>
                </button>
              ))}
            </div>

            <div className="bg-white border border-[#dfe6ee] rounded-[4px] p-6">
              <h2 className="text-[18px] font-bold text-black mb-2">Quick Setup Checklist</h2>
              <ul className="text-[14px] text-[#555555] space-y-2 list-disc list-inside">
                <li>
                  Upload your official <strong>GHHF circular logo</strong> and <strong>HDFC UPI QR code</strong> in{' '}
                  <button type="button" onClick={() => setTab('settings')} className="text-[#16a34a] font-semibold hover:underline cursor-pointer">
                    Counters & Logo/QR
                  </button>
                  .
                </li>
                <li>
                  Replace the four <strong>[ADD NUMBER]</strong> Home impact counters when your official numbers are ready.
                </li>
                <li>
                  Publish live daily updates inside <strong>News Ticker</strong> to feed both the Home slider and Gallery page.
                </li>
                <li>
                  Verify bank/UPI transfers inside <strong>Donations</strong> to sync status with public Receipt Lookup.
                </li>
              </ul>
            </div>
          </div>
        )}

        {/* ENQUIRIES */}
        {tab === 'enquiries' && (
          <div className="bg-white border border-[#dfe6ee] rounded-[4px] overflow-hidden">
            <div className="p-5 border-b border-[#dfe6ee] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-[19px] font-bold text-black">Contact Enquiries & Leads</h2>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search enquiries..."
                  className="h-9 px-3 border border-[#dfe6ee] rounded-[4px] text-[13px] text-black focus:outline-none focus:border-[#16a34a]"
                />
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      'ghhf-enquiries.csv',
                      ['Date', 'Name', 'Mobile', 'Email', 'Subject', 'Message', 'Status'],
                      filteredEnquiries.map((r) => [r.dateLabel, r.name, r.mobile, r.email, r.subject, r.message, r.status])
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 h-9 border border-[#dfe6ee] rounded-[4px] text-[12.5px] font-semibold text-black hover:border-[#16a34a] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead className="bg-[#f3f5f7] border-b border-[#dfe6ee] text-[11.5px] uppercase text-[#555555]">
                  <tr>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Name & Contact</th>
                    <th className="py-3 px-4">Subject & Message</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dfe6ee]">
                  {filteredEnquiries.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-[#949494]">
                        No contact enquiries recorded yet.
                      </td>
                    </tr>
                  ) : (
                    filteredEnquiries.map((r) => (
                      <tr key={r.id}>
                        <td className="py-3.5 px-4 text-[#666666] whitespace-nowrap tabular-nums">{r.dateLabel}</td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-black">{r.name}</div>
                          <div className="text-[#666666] tabular-nums">{r.mobile}</div>
                          <div className="text-[#949494] break-all">{r.email}</div>
                        </td>
                        <td className="py-3.5 px-4 max-w-md">
                          <div className="font-semibold text-black">{r.subject}</div>
                          <p className="text-[#666666] mt-0.5 whitespace-pre-wrap">{r.message}</p>
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            value={r.status}
                            onChange={(e) => updateEnquiryStatus(r.id, e.target.value as EnquiryRow['status'])}
                            className="h-8 px-2 border border-[#dfe6ee] rounded-[4px] bg-white text-[12.5px] text-black"
                          >
                            <option value="new">New</option>
                            <option value="contacted">Contacted</option>
                            <option value="resolved">Resolved</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            aria-label="Delete enquiry"
                            onClick={() => deleteEnquiry(r.id)}
                            className="p-2 text-[#949494] hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* VOLUNTEERS */}
        {tab === 'volunteers' && (
          <div className="bg-white border border-[#dfe6ee] rounded-[4px] overflow-hidden">
            <div className="p-5 border-b border-[#dfe6ee] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-[19px] font-bold text-black">Volunteer Registrations</h2>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search volunteers..."
                  className="h-9 px-3 border border-[#dfe6ee] rounded-[4px] text-[13px] text-black focus:outline-none focus:border-[#16a34a]"
                />
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      'ghhf-volunteers.csv',
                      ['Date', 'Name', 'Mobile', 'Email', 'City', 'Profession', 'Interest', 'Status'],
                      filteredVolunteers.map((r) => [r.dateLabel, r.name, r.mobile, r.email, r.city, r.profession, r.interest, r.status])
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 h-9 border border-[#dfe6ee] rounded-[4px] text-[12.5px] font-semibold text-black hover:border-[#16a34a] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead className="bg-[#f3f5f7] border-b border-[#dfe6ee] text-[11.5px] uppercase text-[#555555]">
                  <tr>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Volunteer</th>
                    <th className="py-3 px-4">City / Profession</th>
                    <th className="py-3 px-4">Interest</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dfe6ee]">
                  {filteredVolunteers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-[#949494]">
                        No volunteer registrations yet.
                      </td>
                    </tr>
                  ) : (
                    filteredVolunteers.map((r) => (
                      <tr key={r.id}>
                        <td className="py-3.5 px-4 text-[#666666] whitespace-nowrap tabular-nums">{r.dateLabel}</td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-black">{r.name}</div>
                          <div className="text-[#666666] tabular-nums">{r.mobile}</div>
                          <div className="text-[#949494] break-all">{r.email}</div>
                        </td>
                        <td className="py-3.5 px-4 text-[#555555]">
                          <div className="font-medium text-black">{r.city}</div>
                          <div>{r.profession || '—'}</div>
                        </td>
                        <td className="py-3.5 px-4 text-[#15803d] font-medium">{r.interest}</td>
                        <td className="py-3.5 px-4">
                          <select
                            value={r.status}
                            onChange={(e) => updateVolunteerStatus(r.id, e.target.value as VolunteerRow['status'])}
                            className="h-8 px-2 border border-[#dfe6ee] rounded-[4px] bg-white text-[12.5px] text-black"
                          >
                            <option value="new">New</option>
                            <option value="contacted">Contacted</option>
                            <option value="active">Active</option>
                            <option value="archived">Archived</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            aria-label="Delete volunteer"
                            onClick={() => deleteVolunteer(r.id)}
                            className="p-2 text-[#949494] hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* DONATIONS */}
        {tab === 'donations' && (
          <div className="bg-white border border-[#dfe6ee] rounded-[4px] overflow-hidden">
            <div className="p-5 border-b border-[#dfe6ee] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-[19px] font-bold text-black">Donations & Receipt Records</h2>
                <p className="text-[12px] text-[#949494]">
                  Changing status updates the donor’s public Receipt Lookup instantly.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search receipt/donor..."
                  className="h-9 px-3 border border-[#dfe6ee] rounded-[4px] text-[13px] text-black focus:outline-none focus:border-[#16a34a]"
                />
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      'ghhf-donations.csv',
                      ['Date', 'Receipt No.', 'Donor', 'Mobile', 'Email', 'Amount', 'Purpose', 'Method', 'UTR', 'Status'],
                      filteredDonations.map((r) => [
                        r.dateLabel,
                        r.receiptNo,
                        r.donorName,
                        r.mobile,
                        r.email,
                        r.amount,
                        r.purpose,
                        r.paymentMethod,
                        r.utrReference,
                        r.status,
                      ])
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 h-9 border border-[#dfe6ee] rounded-[4px] text-[12.5px] font-semibold text-black hover:border-[#16a34a] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead className="bg-[#f3f5f7] border-b border-[#dfe6ee] text-[11.5px] uppercase text-[#555555]">
                  <tr>
                    <th className="py-3 px-4">Date & Receipt</th>
                    <th className="py-3 px-4">Donor</th>
                    <th className="py-3 px-4">Amount & Purpose</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">PDF / Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dfe6ee]">
                  {filteredDonations.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-[#949494]">
                        No donation records yet.
                      </td>
                    </tr>
                  ) : (
                    filteredDonations.map((r) => (
                      <tr key={r.id}>
                        <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                          <div className="font-bold text-black">{r.receiptNo}</div>
                          <div className="text-[#949494]">{r.dateLabel}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-black">{r.donorName}</div>
                          <div className="text-[#666666] tabular-nums">{r.mobile}</div>
                          <div className="text-[#949494] break-all">{r.email}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-[#16a34a] tabular-nums">{formatINR(r.amount)}</div>
                          <div className="text-black">{r.purpose}</div>
                          <div className="text-[11.5px] text-[#949494]">
                            {r.paymentMethod.replace('_', ' ')} {r.utrReference ? `· UTR: ${r.utrReference}` : ''}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            value={r.status}
                            onChange={(e) => updateDonationStatus(r, e.target.value as DonationRow['status'])}
                            className="h-8 px-2 border border-[#dfe6ee] rounded-[4px] bg-white text-[12.5px] text-black"
                          >
                            <option value="pending_verification">Pending Verification</option>
                            <option value="verified">Verified</option>
                            <option value="rejected">Rejected</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-1">
                          <button
                            type="button"
                            onClick={() =>
                              downloadSampleReceiptPdf({
                                receiptNo: r.receiptNo,
                                donorName: r.donorName,
                                purpose: r.purpose,
                                amount: r.amount,
                                dateLabel: r.dateLabel,
                                status: r.status,
                                logoDataUrl,
                              })
                            }
                            className="px-2.5 py-1.5 border border-[#dfe6ee] rounded-[4px] text-[11.5px] font-semibold text-black hover:border-[#16a34a] cursor-pointer"
                          >
                            Receipt
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              downloadSampleCertificatePdf({
                                receiptNo: r.receiptNo,
                                donorName: r.donorName,
                                purpose: r.purpose,
                                amount: r.amount,
                                dateLabel: r.dateLabel,
                                status: r.status,
                                logoDataUrl,
                              })
                            }
                            className="px-2.5 py-1.5 border border-[#dfe6ee] rounded-[4px] text-[11.5px] font-semibold text-black hover:border-[#16a34a] cursor-pointer"
                          >
                            Cert
                          </button>
                          <button
                            type="button"
                            aria-label="Delete donation"
                            onClick={() => deleteDonation(r)}
                            className="p-1.5 text-[#949494] hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4 inline" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* NEWS TICKER */}
        {tab === 'news' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleAddNews}
              className="lg:col-span-5 bg-white border border-[#dfe6ee] rounded-[4px] p-6 space-y-4 h-fit"
            >
              <h2 className="text-[19px] font-bold text-black flex items-center gap-2">
                <Plus className="w-5 h-5 text-[#16a34a]" />
                Add News / Ticker Item
              </h2>
              <input
                type="text"
                required
                maxLength={180}
                value={newsTitle}
                onChange={(e) => setNewsTitle(e.target.value)}
                placeholder="Headline (e.g., Health Camp this Sunday)"
                className="w-full h-11 px-3.5 border border-[#dfe6ee] rounded-[4px] text-[13.5px] text-black"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  maxLength={32}
                  value={newsDate}
                  onChange={(e) => setNewsDate(e.target.value)}
                  placeholder="Date label (e.g., Jan 2027)"
                  className="h-11 px-3.5 border border-[#dfe6ee] rounded-[4px] text-[13.5px] text-black"
                />
                <select
                  value={newsCategory}
                  onChange={(e) => setNewsCategory(e.target.value as 'news' | 'event' | 'update')}
                  className="h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[13.5px] text-black bg-white"
                >
                  <option value="news">News</option>
                  <option value="event">Event</option>
                  <option value="update">Update</option>
                </select>
              </div>
              <textarea
                rows={3}
                maxLength={600}
                value={newsSummary}
                onChange={(e) => setNewsSummary(e.target.value)}
                placeholder="Optional short summary..."
                className="w-full p-3.5 border border-[#dfe6ee] rounded-[4px] text-[13.5px] text-black"
              />
              <button type="submit" className="btn-success text-[14px] py-3 px-6 w-full">
                Publish Update
              </button>
              <button
                type="button"
                onClick={handleSeedDefaultNews}
                className="text-[12.5px] text-[#16a34a] font-medium hover:underline w-full text-center cursor-pointer"
              >
                Save default starter updates into Firestore
              </button>
            </form>

            <div className="lg:col-span-7 bg-white border border-[#dfe6ee] rounded-[4px] divide-y divide-[#dfe6ee]">
              {news.map((item) => (
                <div key={item.id} className="p-5 flex items-start justify-between gap-4">
                  <div>
                    <div className="text-[12px] font-medium text-[#15803d] mb-1">
                      {item.date} · {item.category.toUpperCase()}
                    </div>
                    <div className="text-[15px] font-bold text-black">{item.title}</div>
                    {item.summary && <p className="text-[13px] text-[#666666] mt-1">{item.summary}</p>}
                  </div>
                  <button
                    type="button"
                    aria-label="Delete news item"
                    onClick={() => handleDeleteNews(item.id)}
                    className="p-2 text-[#949494] hover:text-red-600 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* GALLERY */}
        {tab === 'gallery' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleAddGallery}
              className="lg:col-span-5 bg-white border border-[#dfe6ee] rounded-[4px] p-6 space-y-4 h-fit"
            >
              <h2 className="text-[19px] font-bold text-black">Add Gallery Photo / Video</h2>
              <input
                type="text"
                required
                maxLength={140}
                value={galTitle}
                onChange={(e) => setGalTitle(e.target.value)}
                placeholder="Item Title"
                className="w-full h-11 px-3.5 border border-[#dfe6ee] rounded-[4px] text-[13.5px] text-black"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={galType}
                  onChange={(e) => setGalType(e.target.value as 'photo' | 'video')}
                  className="h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[13.5px] text-black bg-white"
                >
                  <option value="photo">Photo URL</option>
                  <option value="video">YouTube Video</option>
                </select>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={galCategory}
                  onChange={(e) => setGalCategory(e.target.value)}
                  placeholder="Category"
                  className="h-11 px-3.5 border border-[#dfe6ee] rounded-[4px] text-[13.5px] text-black"
                />
              </div>
              <input
                type="text"
                required
                maxLength={2000}
                value={galUrl}
                onChange={(e) => setGalUrl(e.target.value)}
                placeholder={galType === 'photo' ? 'https://... or /assets/photo.jpg' : 'YouTube URL or 11-char ID'}
                className="w-full h-11 px-3.5 border border-[#dfe6ee] rounded-[4px] text-[13.5px] text-black"
              />
              <textarea
                rows={2}
                maxLength={500}
                value={galCaption}
                onChange={(e) => setGalCaption(e.target.value)}
                placeholder="Optional caption..."
                className="w-full p-3 border border-[#dfe6ee] rounded-[4px] text-[13.5px] text-black"
              />
              <button type="submit" className="btn-success text-[14px] py-3 px-6 w-full">
                Add to Gallery
              </button>
            </form>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 h-fit">
              {gallery.map((g) => (
                <div key={g.id} className="bg-white border border-[#dfe6ee] rounded-[4px] p-4 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11.5px] text-[#15803d] font-medium">
                      {g.mediaType.toUpperCase()} · {g.category}
                    </div>
                    <div className="text-[14px] font-bold text-black truncate">{g.title}</div>
                    {g.caption && <p className="text-[12px] text-[#666666] mt-1 line-clamp-2">{g.caption}</p>}
                  </div>
                  <button
                    type="button"
                    aria-label="Delete gallery item"
                    onClick={() => handleDeleteGallery(g.id)}
                    className="p-1.5 text-[#949494] hover:text-red-600 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PROJECTS */}
        {tab === 'projects' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleSaveProject}
              className="lg:col-span-5 bg-white border border-[#dfe6ee] rounded-[4px] p-6 space-y-3.5 h-fit"
            >
              <h2 className="text-[19px] font-bold text-black">Create / Update Project</h2>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={projSlug}
                  onChange={(e) => setProjSlug(e.target.value)}
                  placeholder="slug (e.g., education)"
                  className="h-10 px-3 border border-[#dfe6ee] rounded-[4px] text-[13px] text-black"
                />
                <input
                  type="number"
                  min={0}
                  max={999}
                  value={projOrder}
                  onChange={(e) => setProjOrder(Number(e.target.value))}
                  placeholder="Order"
                  className="h-10 px-3 border border-[#dfe6ee] rounded-[4px] text-[13px] text-black tabular-nums"
                />
              </div>
              <input
                type="text"
                required
                value={projTitle}
                onChange={(e) => setProjTitle(e.target.value)}
                placeholder="Project Title"
                className="w-full h-10 px-3 border border-[#dfe6ee] rounded-[4px] text-[13px] text-black"
              />
              <textarea
                required
                rows={2}
                value={projSummary}
                onChange={(e) => setProjSummary(e.target.value)}
                placeholder="Short summary..."
                className="w-full p-3 border border-[#dfe6ee] rounded-[4px] text-[13px] text-black"
              />
              <textarea
                rows={3}
                value={projDesc}
                onChange={(e) => setProjDesc(e.target.value)}
                placeholder="Full description for Causes page..."
                className="w-full p-3 border border-[#dfe6ee] rounded-[4px] text-[13px] text-black"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={projLocation}
                  onChange={(e) => setProjLocation(e.target.value)}
                  placeholder="Location"
                  className="h-10 px-3 border border-[#dfe6ee] rounded-[4px] text-[13px] text-black"
                />
                <input
                  type="text"
                  value={projYear}
                  onChange={(e) => setProjYear(e.target.value)}
                  placeholder="Launch / Status"
                  className="h-10 px-3 border border-[#dfe6ee] rounded-[4px] text-[13px] text-black"
                />
              </div>
              <input
                type="text"
                value={projImageUrl}
                onChange={(e) => setProjImageUrl(e.target.value)}
                placeholder="Image URL (optional)"
                className="w-full h-10 px-3 border border-[#dfe6ee] rounded-[4px] text-[13px] text-black"
              />
              <label className="flex items-center gap-2 text-[13px] text-black">
                <input
                  type="checkbox"
                  checked={projFeatured}
                  onChange={(e) => setProjFeatured(e.target.checked)}
                />
                Mark as featured project
              </label>
              <button type="submit" className="btn-success text-[14px] py-3 px-6 w-full">
                Save Project
              </button>
              <button
                type="button"
                onClick={handleSeedProjects}
                className="text-[12.5px] text-[#16a34a] font-medium hover:underline w-full text-center cursor-pointer"
              >
                Load all 5 default causes into Firestore
              </button>
            </form>

            <div className="lg:col-span-7 bg-white border border-[#dfe6ee] rounded-[4px] divide-y divide-[#dfe6ee]">
              {projects.map((p) => (
                <div key={p.id} className="p-5 flex items-start justify-between gap-4">
                  <div>
                    <div className="text-[12px] text-[#15803d] font-medium">
                      #{p.slug} · Order {p.order} {p.launchYear ? `· ${p.launchYear}` : ''}
                    </div>
                    <div className="text-[16px] font-bold text-black">{p.title}</div>
                    <p className="text-[13px] text-[#666666] mt-1">{p.summary}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProjSlug(p.slug);
                      setProjTitle(p.title);
                      setProjSummary(p.summary);
                      setProjDesc(p.description || '');
                      setProjLocation(p.location || '');
                      setProjYear(p.launchYear || '');
                      setProjOrder(p.order);
                      setProjImageUrl(p.imageUrl || '');
                      setProjFeatured(p.featured);
                    }}
                    className="px-3 py-1.5 border border-[#dfe6ee] rounded-[4px] text-[12px] font-semibold text-black hover:border-[#16a34a] shrink-0 cursor-pointer"
                  >
                    Edit
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* EDIT PAGES */}
        {tab === 'pages' && (
          <form
            onSubmit={handleSavePageContent}
            className="bg-white border border-[#dfe6ee] rounded-[4px] p-6 sm:p-8 max-w-2xl space-y-4"
          >
            <h2 className="text-[20px] font-bold text-black">Edit Public Page Headings & Intro</h2>
            <div>
              <label className="block text-[13px] font-medium text-black mb-1">Choose Page</label>
              <select
                value={pageSlug}
                onChange={(e) => setPageSlug(e.target.value as typeof pageSlug)}
                className="w-full h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[14px] text-black bg-white"
              >
                <option value="about">About Us (about.html)</option>
                <option value="causes">Causes (causes.html)</option>
                <option value="home">Home (index.html)</option>
                <option value="transparency">Transparency (transparency.html)</option>
                <option value="contact">Contact (contact.html)</option>
              </select>
            </div>
            <div>
              <label className="block text-[13px] font-medium text-black mb-1">Banner Heading *</label>
              <input
                type="text"
                required
                maxLength={160}
                value={pageHeading}
                onChange={(e) => setPageHeading(e.target.value)}
                placeholder="Page H1 Heading"
                className="w-full h-11 px-3.5 border border-[#dfe6ee] rounded-[4px] text-[14px] text-black"
              />
            </div>
            <div>
              <label className="block text-[13px] font-medium text-black mb-1">Subtitle</label>
              <input
                type="text"
                maxLength={400}
                value={pageSubheading}
                onChange={(e) => setPageSubheading(e.target.value)}
                placeholder="Banner subtitle text"
                className="w-full h-11 px-3.5 border border-[#dfe6ee] rounded-[4px] text-[14px] text-black"
              />
            </div>
            <div>
              <label className="block text-[13px] font-medium text-black mb-1">Introductory Body Copy</label>
              <textarea
                rows={5}
                maxLength={3000}
                value={pageBody}
                onChange={(e) => setPageBody(e.target.value)}
                placeholder="Optional custom story/introductory text..."
                className="w-full p-3.5 border border-[#dfe6ee] rounded-[4px] text-[14px] text-black"
              />
            </div>
            <button type="submit" className="btn-success text-[14px] py-3.5 px-7">
              Save Page Content
            </button>
          </form>
        )}

        {/* SETTINGS: COUNTERS, VIDEO & UPLOADABLE LOGO / QR */}
        {tab === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleSaveSettings}
              className="lg:col-span-6 bg-white border border-[#dfe6ee] rounded-[4px] p-6 sm:p-8 space-y-4"
            >
              <h2 className="text-[20px] font-bold text-black">Home Impact Counters & Video</h2>
              <p className="text-[13px] text-[#949494]">
                Enter plain numbers (e.g., 2500) to animate a 1000ms count-up on scroll, or leave as <strong>[ADD NUMBER]</strong>.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12.5px] font-medium text-black mb-1">Lives Touched</label>
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={counterLives}
                    onChange={(e) => setCounterLives(e.target.value)}
                    className="w-full h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[14px] text-black tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-medium text-black mb-1">Families Supported</label>
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={counterFamilies}
                    onChange={(e) => setCounterFamilies(e.target.value)}
                    className="w-full h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[14px] text-black tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-medium text-black mb-1">Volunteers Connected</label>
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={counterVols}
                    onChange={(e) => setCounterVols(e.target.value)}
                    className="w-full h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[14px] text-black tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-medium text-black mb-1">Social Initiatives</label>
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={counterInit}
                    onChange={(e) => setCounterInit(e.target.value)}
                    className="w-full h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[14px] text-black tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[12.5px] font-medium text-black mb-1">
                  Official YouTube Video ID or URL (for Home play banner)
                </label>
                <input
                  type="text"
                  value={ytVideoInput}
                  onChange={(e) => setYtVideoInput(e.target.value)}
                  placeholder="Optional YouTube URL or 11-character ID"
                  className="w-full h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[14px] text-black"
                />
              </div>
              <button type="submit" className="btn-success text-[14px] py-3.5 px-7">
                Save Counters & Settings
              </button>
            </form>

            {/* Uploadable Logo & Official UPI QR */}
            <div className="lg:col-span-6 space-y-6">
              <div className="bg-white border border-[#dfe6ee] rounded-[4px] p-6 flex flex-col sm:flex-row items-center gap-6">
                <GhhfLogo logoDataUrl={logoDataUrl} size={84} />
                <div className="flex-1 text-center sm:text-left">
                  <h3 className="text-[17px] font-bold text-black">GHHF Circular Logo</h3>
                  <p className="text-[12.5px] text-[#949494] mt-1 mb-3">
                    Automatically synced across the header, footer, and downloadable PDF receipts.
                  </p>
                  <label className="inline-flex items-center gap-2 px-4 py-2 bg-[#16a34a] hover:bg-[#15803d] text-white text-[13px] font-semibold rounded-[4px] cursor-pointer transition-colors">
                    <Upload className="w-4 h-4" />
                    Upload Logo (PNG/JPG)
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => handleAssetUpload('logo', e)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="bg-white border border-[#dfe6ee] rounded-[4px] p-6 flex flex-col sm:flex-row items-center gap-6">
                <UpiQrDisplay upiQrDataUrl={upiQrDataUrl} sizeClass="w-36 h-36" />
                <div className="flex-1 text-center sm:text-left">
                  <h3 className="text-[17px] font-bold text-black">Official HDFC UPI QR Code</h3>
                  <p className="text-[12.5px] text-[#949494] mt-1 mb-3">
                    UPI: <strong className="text-black">{GHHF_INFO.bank.upiId}</strong>. Upload your official bank QR image here to show it on Home and Donate.
                  </p>
                  <label className="inline-flex items-center gap-2 px-4 py-2 bg-[#16a34a] hover:bg-[#15803d] text-white text-[13px] font-semibold rounded-[4px] cursor-pointer transition-colors">
                    <Upload className="w-4 h-4" />
                    Upload Official QR
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => handleAssetUpload('upi_qr', e)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function AdminPage() {
  return (
    <PageShell currentPage="admin">
      <AdminWorkspace />
    </PageShell>
  );
}
