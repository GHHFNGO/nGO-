import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Mail,
  Users,
  HeartHandshake,
  Newspaper,
  Image as ImageIcon,
  FolderKanban,
  FileEdit,
  Settings,
  LogOut,
  Lock,
  Eye,
  EyeOff,
  Download,
  Trash2,
  Plus,
  RefreshCw,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Database,
  FileText,
  Award,
} from 'lucide-react';
import { InnerPageBanner, PageShell } from '../components/PageShell';
import { useSite } from '../context/SiteContext';
import { ADMIN_PRIMARY_EMAIL, api } from '../lib/api';
import {
  DEFAULT_NEWS,
  DEFAULT_PROJECTS,
  GHHF_INFO,
  PHOTOS,
  extractYouTubeId,
  formatINR,
  safeExternalHref,
} from '../lib/siteData';
import { downloadSampleCertificatePdf, downloadSampleReceiptPdf } from '../lib/pdf';

type TabKey =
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

function escapeCsvCell(val: unknown): string {
  let str = String(val ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

function exportCsv(filename: string, headers: string[], rows: unknown[][]) {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

async function compressImageFile(
  file: File,
  maxDim: number,
  preferredMime: 'image/png' | 'image/webp' | 'image/jpeg' = 'image/webp'
): Promise<{ mimeType: string; dataUrl: string }> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Unsupported image format.'));
    el.src = rawDataUrl;
  });

  let { width, height } = img;
  if (width > maxDim || height > maxDim) {
    const ratio = Math.min(maxDim / width, maxDim / height);
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');
  ctx.drawImage(img, 0, 0, width, height);

  const mimeCandidates: ('image/webp' | 'image/jpeg' | 'image/png')[] =
    preferredMime === 'image/png'
      ? ['image/png', 'image/webp', 'image/jpeg']
      : ['image/webp', 'image/jpeg', 'image/png'];

  for (const mime of mimeCandidates) {
    const quality = mime === 'image/png' ? undefined : 0.86;
    const dataUrl = canvas.toDataURL(mime, quality);
    if (dataUrl.length <= 240000 && dataUrl.startsWith(`data:${mime};base64,`)) {
      return { mimeType: mime, dataUrl };
    }
  }

  const fallback = canvas.toDataURL('image/jpeg', 0.65);
  if (fallback.length > 250000) {
    throw new Error('Image is still too large after compression. Please choose a smaller file.');
  }
  return { mimeType: 'image/jpeg', dataUrl: fallback };
}

const EDITABLE_PAGE_SLUGS = ['home', 'about', 'causes', 'transparency', 'contact'] as const;

export function AdminPage() {
  const {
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
    refreshPublicData,
    showToast,
  } = useSite();

  const effectiveAdminEmail = (adminEmail || ADMIN_PRIMARY_EMAIL).toLowerCase();

  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [loginEmail, setLoginEmail] = useState(effectiveAdminEmail);
  const [loginPassword, setLoginPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  const [recordsLoading, setRecordsLoading] = useState(false);
  const [enquiries, setEnquiries] = useState<EnquiryRow[]>([]);
  const [volunteers, setVolunteers] = useState<VolunteerRow[]>([]);
  const [donations, setDonations] = useState<DonationRow[]>([]);
  const [pendingDelete, setPendingDelete] = useState<{ type: string; id: string } | null>(null);

  // News form
  const [newsTitle, setNewsTitle] = useState('');
  const [newsDate, setNewsDate] = useState('');
  const [newsCategory, setNewsCategory] = useState<'news' | 'event' | 'update'>('update');
  const [newsSummary, setNewsSummary] = useState('');
  const [newsSaving, setNewsSaving] = useState(false);

  // Gallery form
  const [galTitle, setGalTitle] = useState('');
  const [galType, setGalType] = useState<'photo' | 'video'>('photo');
  const [galCategory, setGalCategory] = useState('Community');
  const [galUrl, setGalUrl] = useState('');
  const [galCaption, setGalCaption] = useState('');
  const [galSaving, setGalSaving] = useState(false);

  // Projects editor
  const [projSlug, setProjSlug] = useState('');
  const [projTitle, setProjTitle] = useState('');
  const [projSummary, setProjSummary] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projLocation, setProjLocation] = useState('');
  const [projLaunchYear, setProjLaunchYear] = useState('');
  const [projImageUrl, setProjImageUrl] = useState('');
  const [projOrder, setProjOrder] = useState('1');
  const [projFeatured, setProjFeatured] = useState(false);
  const [projSaving, setProjSaving] = useState(false);

  // Page content editor
  const [pageSlug, setPageSlug] = useState<(typeof EDITABLE_PAGE_SLUGS)[number]>('home');
  const [pageHeading, setPageHeading] = useState('');
  const [pageSubheading, setPageSubheading] = useState('');
  const [pageBody, setPageBody] = useState('');
  const [pageSaving, setPageSaving] = useState(false);

  // Settings / counters
  const [livesTouched, setLivesTouched] = useState(settings.livesTouched);
  const [familiesSupported, setFamiliesSupported] = useState(settings.familiesSupported);
  const [volunteersConnected, setVolunteersConnected] = useState(settings.volunteersConnected);
  const [socialInitiatives, setSocialInitiatives] = useState(settings.socialInitiatives);
  const [youtubeInput, setYoutubeInput] = useState(settings.youtubeVideoId);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<'logo' | 'upi_qr' | null>(null);

  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const qrInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setLoginEmail(effectiveAdminEmail);
  }, [effectiveAdminEmail]);

  useEffect(() => {
    setLivesTouched(settings.livesTouched);
    setFamiliesSupported(settings.familiesSupported);
    setVolunteersConnected(settings.volunteersConnected);
    setSocialInitiatives(settings.socialInitiatives);
    setYoutubeInput(settings.youtubeVideoId);
  }, [settings]);

  useEffect(() => {
    const existing = pageContent[pageSlug];
    setPageHeading(existing?.heading || '');
    setPageSubheading(existing?.subheading || '');
    setPageBody(existing?.body || '');
  }, [pageSlug, pageContent]);

  const loadAdminRecords = useCallback(async () => {
    if (!isAdmin) return;
    setRecordsLoading(true);
    try {
      const data = await api.getAdminRecords();
      setEnquiries(data.enquiries);
      setVolunteers(data.volunteers);
      setDonations(data.donations);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not load records.';
      showToast(message, 'error');
    } finally {
      setRecordsLoading(false);
    }
  }, [isAdmin, showToast]);

  useEffect(() => {
    if (isAdmin) {
      loadAdminRecords();
    }
  }, [isAdmin, loadAdminRecords]);

  const stats = useMemo(() => {
    const verifiedTotal = donations
      .filter((d) => d.status === 'verified')
      .reduce((sum, d) => sum + d.amount, 0);
    const pendingCount = donations.filter((d) => d.status === 'pending_verification').length;
    return { verifiedTotal, pendingCount };
  }, [donations]);

  async function handleRetryConnection() {
    setAuthError('');
    await Promise.all([refreshAdminStatus(), refreshPublicData()]);
  }

  async function handleSetupSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    if (loginPassword.length < 8) {
      setAuthError('Password must be at least 8 characters long.');
      return;
    }
    if (loginPassword !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthBusy(true);
    try {
      await api.setupAdminPassword(effectiveAdminEmail, loginPassword);
      setLoginPassword('');
      setConfirmPassword('');
      await refreshAdminStatus();
      showToast('Admin password configured and signed in.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Setup failed.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    if (loginEmail.trim().toLowerCase() !== effectiveAdminEmail) {
      setAuthError(`Access denied. Only ${effectiveAdminEmail} can sign in.`);
      return;
    }
    if (!loginPassword) {
      setAuthError('Please enter your admin password.');
      return;
    }
    setAuthBusy(true);
    try {
      await api.loginAdmin(loginEmail.trim().toLowerCase(), loginPassword);
      setLoginPassword('');
      await refreshAdminStatus();
      showToast('Signed in to GHHF Admin Panel.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Invalid email or password.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLogout() {
    try {
      await api.logoutAdmin();
      setEnquiries([]);
      setVolunteers([]);
      setDonations([]);
      await refreshAdminStatus();
      showToast('Signed out.');
    } catch {
      showToast('Could not sign out cleanly.', 'error');
    }
  }

  async function handleStatusUpdate(
    kind: 'enquiry' | 'volunteer' | 'donation',
    id: string,
    status: string
  ) {
    try {
      if (kind === 'enquiry') await api.updateEnquiryStatus(id, status);
      if (kind === 'volunteer') await api.updateVolunteerStatus(id, status);
      if (kind === 'donation') await api.updateDonationStatus(id, status);
      showToast('Status updated.');
      await loadAdminRecords();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  }

  async function handleConfirmDelete(kind: string, id: string) {
    try {
      if (kind === 'enquiry') {
        await api.deleteEnquiry(id);
        setEnquiries((prev) => prev.filter((item) => item.id !== id));
      } else if (kind === 'volunteer') {
        await api.deleteVolunteer(id);
        setVolunteers((prev) => prev.filter((item) => item.id !== id));
      } else if (kind === 'donation') {
        await api.deleteDonation(id);
        setDonations((prev) => prev.filter((item) => item.id !== id));
      } else if (kind === 'news') {
        await api.deleteNews(id);
        await refreshPublicData();
      } else if (kind === 'gallery') {
        await api.deleteGallery(id);
        await refreshPublicData();
      }
      setPendingDelete(null);
      showToast('Record deleted.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  }

  async function handleAddNews(e: React.FormEvent) {
    e.preventDefault();
    if (!newsTitle.trim()) return;
    setNewsSaving(true);
    try {
      await api.addNews({
        title: newsTitle.trim(),
        date: newsDate.trim() || 'Update',
        category: newsCategory,
        summary: newsSummary.trim(),
      });
      setNewsTitle('');
      setNewsDate('');
      setNewsSummary('');
      await refreshPublicData();
      showToast('News headline published.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not publish news.', 'error');
    } finally {
      setNewsSaving(false);
    }
  }

  async function handleSeedNews() {
    try {
      await api.seedNews(DEFAULT_NEWS);
      await refreshPublicData();
      showToast('Default news items saved to MySQL.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Seed failed.', 'error');
    }
  }

  async function handleAddGallery(e: React.FormEvent) {
    e.preventDefault();
    const rawUrl = galUrl.trim();
    if (!galTitle.trim() || !rawUrl) {
      showToast('Please provide a title and valid URL or YouTube ID.', 'error');
      return;
    }
    const finalUrl = galType === 'video' ? extractYouTubeId(rawUrl) || rawUrl : rawUrl;
    setGalSaving(true);
    try {
      await api.addGallery({
        title: galTitle.trim(),
        mediaType: galType,
        category: galCategory.trim() || 'Community',
        mediaUrl: finalUrl,
        caption: galCaption.trim(),
      });
      setGalTitle('');
      setGalUrl('');
      setGalCaption('');
      await refreshPublicData();
      showToast('Gallery item added.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not add gallery item.', 'error');
    } finally {
      setGalSaving(false);
    }
  }

  function loadProjectIntoForm(p: (typeof projects)[number]) {
    setProjSlug(p.slug);
    setProjTitle(p.title);
    setProjSummary(p.summary);
    setProjDesc(p.description || '');
    setProjLocation(p.location || '');
    setProjLaunchYear(p.launchYear || '');
    setProjImageUrl(p.imageUrl || '');
    setProjOrder(String(p.order || 1));
    setProjFeatured(Boolean(p.featured));
  }

  async function handleSaveProject(e: React.FormEvent) {
    e.preventDefault();
    const slug = projSlug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-');
    if (!slug || !projTitle.trim() || !projSummary.trim()) {
      showToast('Slug, title, and summary are required.', 'error');
      return;
    }
    setProjSaving(true);
    try {
      await api.saveProject(slug, {
        title: projTitle.trim(),
        summary: projSummary.trim(),
        description: projDesc.trim(),
        location: projLocation.trim(),
        launchYear: projLaunchYear.trim(),
        imageUrl: projImageUrl.trim(),
        order: Number(projOrder) || 1,
        featured: projFeatured,
      });
      await refreshPublicData();
      showToast('Project saved.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save project.', 'error');
    } finally {
      setProjSaving(false);
    }
  }

  async function handleSeedProjects() {
    try {
      await api.seedProjects(DEFAULT_PROJECTS);
      await refreshPublicData();
      showToast('Default projects saved to MySQL.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Seed failed.', 'error');
    }
  }

  async function handleSavePageContent(e: React.FormEvent) {
    e.preventDefault();
    if (!pageHeading.trim()) {
      showToast('Heading is required.', 'error');
      return;
    }
    setPageSaving(true);
    try {
      await api.savePageContent(pageSlug, {
        heading: pageHeading.trim(),
        subheading: pageSubheading.trim(),
        body: pageBody.trim(),
      });
      await refreshPublicData();
      showToast(`Saved "${pageSlug}" page content.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save page content.', 'error');
    } finally {
      setPageSaving(false);
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSettingsSaving(true);
    try {
      const cleanedYt = youtubeInput.trim() ? extractYouTubeId(youtubeInput) || '' : '';
      if (youtubeInput.trim() && !cleanedYt) {
        showToast('Enter a valid 11-character YouTube video ID or YouTube URL.', 'error');
        setSettingsSaving(false);
        return;
      }
      await api.saveSettings({
        livesTouched: livesTouched.trim() || '[ADD NUMBER]',
        familiesSupported: familiesSupported.trim() || '[ADD NUMBER]',
        volunteersConnected: volunteersConnected.trim() || '[ADD NUMBER]',
        socialInitiatives: socialInitiatives.trim() || '[ADD NUMBER]',
        youtubeVideoId: cleanedYt,
      });
      await refreshPublicData();
      showToast('Counters and video settings updated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save settings.', 'error');
    } finally {
      setSettingsSaving(false);
    }
  }

  async function handleMediaUpload(key: 'logo' | 'upi_qr', file: File | undefined) {
    if (!file) return;
    setUploadingKey(key);
    try {
      const maxDim = key === 'logo' ? 320 : 480;
      const mime = key === 'logo' ? 'image/png' : 'image/webp';
      const compressed = await compressImageFile(file, maxDim, mime);
      await api.uploadMedia(key, compressed);
      await refreshPublicData();
      showToast(key === 'logo' ? 'GHHF logo updated.' : 'Official UPI QR updated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploadingKey(null);
      if (key === 'logo' && logoInputRef.current) logoInputRef.current.value = '';
      if (key === 'upi_qr' && qrInputRef.current) qrInputRef.current.value = '';
    }
  }

  const tabs: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'enquiries', label: `Enquiries (${enquiries.length})`, icon: Mail },
    { key: 'volunteers', label: `Volunteers (${volunteers.length})`, icon: Users },
    { key: 'donations', label: `Donations (${donations.length})`, icon: HeartHandshake },
    { key: 'news', label: 'News Ticker', icon: Newspaper },
    { key: 'gallery', label: 'Gallery', icon: ImageIcon },
    { key: 'projects', label: 'Projects & Causes', icon: FolderKanban },
    { key: 'pages', label: 'Edit Pages', icon: FileEdit },
    { key: 'settings', label: 'Counters & Logo/QR', icon: Settings },
  ];

  return (
    <PageShell currentPage="admin.html">
      <InnerPageBanner
        title="Admin Panel"
        breadcrumb="Admin"
        imageUrl={PHOTOS.heroCommunity}
        subtitle="Restricted management portal for Glorious Human Help Foundation."
      />
      <section className="py-[70px] bg-[#f3f5f7] min-h-[65vh]">
        <div className="ghhf-container">
          {!authReady ? (
            <div className="bg-white border border-[#dfe6ee] rounded-[4px] p-12 text-center">
              <RefreshCw className="w-6 h-6 text-[#16a34a] animate-spin mx-auto mb-3" />
              <p className="text-[14px] text-[#949494]">Checking database and admin session...</p>
            </div>
          ) : !dbConnected ? (
            <div className="max-w-[680px] mx-auto bg-white border border-[#dfe6ee] rounded-[4px] p-8 md:p-10 shadow-sm">
              <div className="flex items-start gap-4 mb-5">
                <div className="w-11 h-11 rounded-[4px] bg-[#ecfdf3] flex items-center justify-center shrink-0">
                  <Database className="w-5 h-5 text-[#16a34a]" />
                </div>
                <div>
                  <h2 className="text-[24px] font-bold text-black leading-tight mb-1">
                    {dbConfigured ? 'MySQL Database Connection Pending' : 'Connect Hostinger MySQL Database'}
                  </h2>
                  <p className="text-[14px] text-[#6b7280] leading-[24px]">
                    This portal stores all enquiries, volunteers, donations, news, gallery items, and
                    settings in your Hostinger MySQL database via{' '}
                    <span className="font-semibold text-black">db.js</span> and{' '}
                    <span className="font-semibold text-black">mysql2</span>.
                  </p>
                </div>
              </div>

              <div className="bg-[#f8fafc] border border-[#dfe6ee] rounded-[4px] p-5 mb-6 text-[13px] text-[#374151] space-y-2">
                <p className="font-semibold text-black">Required Hostinger environment variables:</p>
                <ul className="list-disc pl-5 space-y-1 font-mono text-[12px]">
                  <li>DB_HOST</li>
                  <li>DB_PORT=3306</li>
                  <li>DB_USER</li>
                  <li>DB_PASSWORD</li>
                  <li>DB_NAME</li>
                  <li>ADMIN_EMAIL={effectiveAdminEmail}</li>
                  <li>ADMIN_PASSWORD (optional — or set it here on first login)</li>
                </ul>
                <p className="text-[12px] text-[#6b7280] pt-1">
                  All required tables are created automatically on the first successful connection.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleRetryConnection}
                  className="btn-success inline-flex items-center gap-2 !py-3 !px-6 text-[14px]"
                >
                  <RefreshCw className="w-4 h-4" />
                  Retry Connection
                </button>
                <a href="index.html" className="btn-primary !py-3 !px-6 text-[14px]">
                  Back to Website
                </a>
              </div>
            </div>
          ) : !isAdmin ? (
            <div className="max-w-[460px] mx-auto bg-white border border-[#dfe6ee] rounded-[4px] p-8 md:p-10 shadow-sm">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-11 h-11 rounded-[4px] bg-[#ecfdf3] flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5 text-[#16a34a]" />
                </div>
                <div>
                  <h2 className="text-[22px] font-bold text-black leading-tight">
                    {needsAdminSetup ? 'First-Time Admin Setup' : 'Single Admin Sign In'}
                  </h2>
                  <p className="text-[12.5px] text-[#949494]">
                    Authorized ID: <span className="text-black font-medium">{effectiveAdminEmail}</span>
                  </p>
                </div>
              </div>

              {authError && (
                <div className="mb-5 p-3.5 rounded-[4px] bg-red-50 border border-red-200 text-red-700 text-[13px] flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              {needsAdminSetup ? (
                <form onSubmit={handleSetupSubmit} className="space-y-4">
                  <p className="text-[13px] text-[#6b7280] leading-[22px]">
                    No admin password is set yet. Create the single password for{' '}
                    <span className="font-semibold text-black">{effectiveAdminEmail}</span>. Once saved,
                    first-time setup locks permanently.
                  </p>
                  <div>
                    <label className="block text-[12px] font-semibold uppercase tracking-[0.5px] text-black mb-1.5">
                      Admin Email (Locked)
                    </label>
                    <input
                      type="email"
                      value={effectiveAdminEmail}
                      readOnly
                      className="w-full h-11 px-3.5 border border-[#dfe6ee] bg-[#f3f5f7] text-[#4b5563] rounded-[4px] text-[14px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold uppercase tracking-[0.5px] text-black mb-1.5">
                      Create Password (min. 8 characters)
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        required
                        minLength={8}
                        className="w-full h-11 pl-3.5 pr-10 border border-[#dfe6ee] rounded-[4px] text-[14px] focus:outline-none focus:border-[#16a34a]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#949494] hover:text-black"
                        aria-label="Toggle password visibility"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold uppercase tracking-[0.5px] text-black mb-1.5">
                      Confirm Password
                    </label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      minLength={8}
                      className="w-full h-11 px-3.5 border border-[#dfe6ee] rounded-[4px] text-[14px] focus:outline-none focus:border-[#16a34a]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="btn-success w-full !py-3.5 text-[14px] disabled:opacity-60"
                  >
                    {authBusy ? 'Saving...' : 'Set Password & Sign In'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label className="block text-[12px] font-semibold uppercase tracking-[0.5px] text-black mb-1.5">
                      Admin Email
                    </label>
                    <input
                      type="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      required
                      autoComplete="username"
                      className="w-full h-11 px-3.5 border border-[#dfe6ee] rounded-[4px] text-[14px] focus:outline-none focus:border-[#16a34a]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold uppercase tracking-[0.5px] text-black mb-1.5">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        required
                        autoComplete="current-password"
                        className="w-full h-11 pl-3.5 pr-10 border border-[#dfe6ee] rounded-[4px] text-[14px] focus:outline-none focus:border-[#16a34a]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#949494] hover:text-black"
                        aria-label="Toggle password visibility"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="btn-success w-full !py-3.5 text-[14px] disabled:opacity-60"
                  >
                    {authBusy ? 'Signing In...' : 'Sign In to Admin Panel'}
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {/* Top admin bar */}
              <div className="bg-white border border-[#dfe6ee] rounded-[4px] p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#16a34a] shrink-0" />
                  <div>
                    <p className="text-[14px] font-semibold text-black">{effectiveAdminEmail}</p>
                    <p className="text-[12px] text-[#949494]">Connected to Hostinger MySQL Database</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      loadAdminRecords();
                      refreshPublicData();
                    }}
                    className="px-4 py-2 border border-[#dfe6ee] rounded-[4px] text-[13px] font-medium text-black hover:border-[#16a34a] hover:text-[#16a34a] inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${recordsLoading ? 'animate-spin' : ''}`} />
                    Refresh
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="px-4 py-2 bg-black text-white rounded-[4px] text-[13px] font-semibold hover:bg-[#16a34a] inline-flex items-center gap-1.5"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              </div>

              {/* Navigation Tabs */}
              <div className="bg-white border border-[#dfe6ee] rounded-[4px] p-2 flex flex-wrap gap-1.5">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => {
                        setActiveTab(tab.key);
                        setPendingDelete(null);
                      }}
                      className={`px-3.5 py-2.5 rounded-[4px] text-[13px] font-semibold inline-flex items-center gap-2 transition-colors ${
                        active
                          ? 'bg-[#16a34a] text-white'
                          : 'text-[#374151] hover:bg-[#ecfdf3] hover:text-[#16a34a]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* OVERVIEW TAB */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {[
                      { label: 'Contact Enquiries', value: enquiries.length, tab: 'enquiries' as TabKey },
                      { label: 'Volunteer Leads', value: volunteers.length, tab: 'volunteers' as TabKey },
                      { label: 'Donation Pledges', value: donations.length, tab: 'donations' as TabKey },
                      { label: 'Pending Verification', value: stats.pendingCount, tab: 'donations' as TabKey },
                    ].map((card) => (
                      <button
                        key={card.label}
                        type="button"
                        onClick={() => setActiveTab(card.tab)}
                        className="text-left bg-white border border-[#dfe6ee] rounded-[4px] p-6 hover:border-[#16a34a] transition-colors"
                      >
                        <p className="text-[12px] uppercase tracking-[0.6px] text-[#949494] mb-2">
                          {card.label}
                        </p>
                        <p className="text-[36px] font-bold text-[#16a34a] leading-none">
                          {card.value}
                        </p>
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div className="bg-white border border-[#dfe6ee] rounded-[4px] p-6">
                      <p className="text-[12px] uppercase tracking-[0.6px] text-[#949494] mb-1">
                        Verified Donations Recorded
                      </p>
                      <p className="text-[28px] font-bold text-black">{formatINR(stats.verifiedTotal)}</p>
                      <p className="text-[12px] text-[#949494] mt-2">
                        Only records manually marked Verified after HDFC bank check are counted here.
                      </p>
                    </div>
                    <div className="bg-white border border-[#dfe6ee] rounded-[4px] p-6">
                      <p className="text-[12px] uppercase tracking-[0.6px] text-[#949494] mb-1">
                        Published Content
                      </p>
                      <p className="text-[14px] text-black leading-[26px]">
                        {news.length} News Items · {gallery.length} Gallery Items · {projects.length} Projects
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab('settings')}
                        className="mt-3 text-[13px] font-semibold text-[#16a34a] hover:underline"
                      >
                        Edit Counters, Logo &amp; UPI QR →
                      </button>
                    </div>
                    <div className="bg-white border border-[#dfe6ee] rounded-[4px] p-6">
                      <p className="text-[12px] uppercase tracking-[0.6px] text-[#949494] mb-2">
                        Quick Exports
                      </p>
                      <div className="flex flex-col gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            exportCsv(
                              'ghhf-donations.csv',
                              ['Receipt', 'Donor', 'Mobile', 'Email', 'Amount', 'Purpose', 'Method', 'UTR', 'Status', 'Date'],
                              donations.map((d) => [d.receiptNo, d.donorName, d.mobile, d.email, d.amount, d.purpose, d.paymentMethod, d.utrReference, d.status, d.dateLabel])
                            )
                          }
                          className="text-left text-[13px] font-medium text-black hover:text-[#16a34a] inline-flex items-center gap-2"
                        >
                          <Download className="w-4 h-4" /> Export Donations CSV
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            exportCsv(
                              'ghhf-volunteers.csv',
                              ['Name', 'Mobile', 'Email', 'City', 'Profession', 'Interest', 'Status', 'Date'],
                              volunteers.map((v) => [v.name, v.mobile, v.email, v.city, v.profession, v.interest, v.status, v.dateLabel])
                            )
                          }
                          className="text-left text-[13px] font-medium text-black hover:text-[#16a34a] inline-flex items-center gap-2"
                        >
                          <Download className="w-4 h-4" /> Export Volunteers CSV
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            exportCsv(
                              'ghhf-enquiries.csv',
                              ['Name', 'Mobile', 'Email', 'Subject', 'Message', 'Status', 'Date'],
                              enquiries.map((q) => [q.name, q.mobile, q.email, q.subject, q.message, q.status, q.dateLabel])
                            )
                          }
                          className="text-left text-[13px] font-medium text-black hover:text-[#16a34a] inline-flex items-center gap-2"
                        >
                          <Download className="w-4 h-4" /> Export Enquiries CSV
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ENQUIRIES TAB */}
              {activeTab === 'enquiries' && (
                <div className="bg-white border border-[#dfe6ee] rounded-[4px] p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                    <h3 className="text-[20px] font-bold text-black">Contact Enquiries</h3>
                    <button
                      type="button"
                      onClick={() =>
                        exportCsv(
                          'ghhf-enquiries.csv',
                          ['Name', 'Mobile', 'Email', 'Subject', 'Message', 'Status', 'Date'],
                          enquiries.map((q) => [q.name, q.mobile, q.email, q.subject, q.message, q.status, q.dateLabel])
                        )
                      }
                      className="px-4 py-2 border border-[#dfe6ee] rounded-[4px] text-[13px] font-semibold hover:border-[#16a34a] hover:text-[#16a34a] inline-flex items-center gap-1.5"
                    >
                      <Download className="w-4 h-4" /> Export CSV
                    </button>
                  </div>
                  {enquiries.length === 0 ? (
                    <p className="text-[14px] text-[#949494] py-8 text-center">No enquiries recorded yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-[13px]">
                        <thead>
                          <tr className="border-b border-[#dfe6ee] text-[12px] uppercase text-[#6b7280]">
                            <th className="py-3 pr-4">Date</th>
                            <th className="py-3 pr-4">Name &amp; Contact</th>
                            <th className="py-3 pr-4">Subject / Message</th>
                            <th className="py-3 pr-4">Status</th>
                            <th className="py-3 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {enquiries.map((row) => (
                            <tr key={row.id} className="border-b border-[#f0f3f6] align-top">
                              <td className="py-3.5 pr-4 whitespace-nowrap text-[#6b7280]">{row.dateLabel}</td>
                              <td className="py-3.5 pr-4">
                                <div className="font-semibold text-black">{row.name}</div>
                                <div className="text-[#6b7280]">{row.mobile}</div>
                                <div className="text-[#6b7280]">{row.email}</div>
                              </td>
                              <td className="py-3.5 pr-4 max-w-[360px]">
                                <div className="font-semibold text-black mb-0.5">{row.subject}</div>
                                <div className="text-[#6b7280] whitespace-pre-wrap">{row.message}</div>
                              </td>
                              <td className="py-3.5 pr-4">
                                <select
                                  value={row.status}
                                  onChange={(e) => handleStatusUpdate('enquiry', row.id, e.target.value)}
                                  className="border border-[#dfe6ee] rounded-[4px] px-2.5 py-1.5 text-[12px] bg-white"
                                >
                                  <option value="new">New</option>
                                  <option value="contacted">Contacted</option>
                                  <option value="resolved">Resolved</option>
                                </select>
                              </td>
                              <td className="py-3.5 text-right whitespace-nowrap">
                                {pendingDelete?.type === 'enquiry' && pendingDelete.id === row.id ? (
                                  <span className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleConfirmDelete('enquiry', row.id)}
                                      className="px-2.5 py-1 bg-red-600 text-white rounded-[4px] text-[12px] font-semibold"
                                    >
                                      Confirm
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setPendingDelete(null)}
                                      className="px-2 py-1 border border-[#dfe6ee] rounded-[4px] text-[12px]"
                                    >
                                      Cancel
                                    </button>
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setPendingDelete({ type: 'enquiry', id: row.id })}
                                    className="text-red-600 hover:text-red-800 p-1"
                                    aria-label="Delete enquiry"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* VOLUNTEERS TAB */}
              {activeTab === 'volunteers' && (
                <div className="bg-white border border-[#dfe6ee] rounded-[4px] p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                    <h3 className="text-[20px] font-bold text-black">Volunteer Registrations</h3>
                    <button
                      type="button"
                      onClick={() =>
                        exportCsv(
                          'ghhf-volunteers.csv',
                          ['Name', 'Mobile', 'Email', 'City', 'Profession', 'Interest', 'Status', 'Date'],
                          volunteers.map((v) => [v.name, v.mobile, v.email, v.city, v.profession, v.interest, v.status, v.dateLabel])
                        )
                      }
                      className="px-4 py-2 border border-[#dfe6ee] rounded-[4px] text-[13px] font-semibold hover:border-[#16a34a] hover:text-[#16a34a] inline-flex items-center gap-1.5"
                    >
                      <Download className="w-4 h-4" /> Export CSV
                    </button>
                  </div>
                  {volunteers.length === 0 ? (
                    <p className="text-[14px] text-[#949494] py-8 text-center">No volunteer registrations yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-[13px]">
                        <thead>
                          <tr className="border-b border-[#dfe6ee] text-[12px] uppercase text-[#6b7280]">
                            <th className="py-3 pr-4">Date</th>
                            <th className="py-3 pr-4">Volunteer</th>
                            <th className="py-3 pr-4">City / Profession</th>
                            <th className="py-3 pr-4">Interest</th>
                            <th className="py-3 pr-4">Status</th>
                            <th className="py-3 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {volunteers.map((row) => (
                            <tr key={row.id} className="border-b border-[#f0f3f6] align-top">
                              <td className="py-3.5 pr-4 whitespace-nowrap text-[#6b7280]">{row.dateLabel}</td>
                              <td className="py-3.5 pr-4">
                                <div className="font-semibold text-black">{row.name}</div>
                                <div className="text-[#6b7280]">{row.mobile}</div>
                                <div className="text-[#6b7280]">{row.email}</div>
                              </td>
                              <td className="py-3.5 pr-4">
                                <div className="text-black">{row.city}</div>
                                <div className="text-[#6b7280]">{row.profession || '—'}</div>
                              </td>
                              <td className="py-3.5 pr-4 text-black font-medium">{row.interest}</td>
                              <td className="py-3.5 pr-4">
                                <select
                                  value={row.status}
                                  onChange={(e) => handleStatusUpdate('volunteer', row.id, e.target.value)}
                                  className="border border-[#dfe6ee] rounded-[4px] px-2.5 py-1.5 text-[12px] bg-white"
                                >
                                  <option value="new">New</option>
                                  <option value="contacted">Contacted</option>
                                  <option value="active">Active</option>
                                  <option value="archived">Archived</option>
                                </select>
                              </td>
                              <td className="py-3.5 text-right whitespace-nowrap">
                                {pendingDelete?.type === 'volunteer' && pendingDelete.id === row.id ? (
                                  <span className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleConfirmDelete('volunteer', row.id)}
                                      className="px-2.5 py-1 bg-red-600 text-white rounded-[4px] text-[12px] font-semibold"
                                    >
                                      Confirm
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setPendingDelete(null)}
                                      className="px-2 py-1 border border-[#dfe6ee] rounded-[4px] text-[12px]"
                                    >
                                      Cancel
                                    </button>
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setPendingDelete({ type: 'volunteer', id: row.id })}
                                    className="text-red-600 hover:text-red-800 p-1"
                                    aria-label="Delete volunteer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* DONATIONS TAB */}
              {activeTab === 'donations' && (
                <div className="bg-white border border-[#dfe6ee] rounded-[4px] p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                    <div>
                      <h3 className="text-[20px] font-bold text-black">Donation Pledges</h3>
                      <p className="text-[12.5px] text-[#949494]">
                        Verify bank credit against HDFC Account {GHHF_INFO.bank.accountNo} before switching status to Verified.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        exportCsv(
                          'ghhf-donations.csv',
                          ['Receipt', 'Donor', 'Mobile', 'Email', 'Amount', 'Purpose', 'Method', 'UTR', 'Status', 'Date'],
                          donations.map((d) => [d.receiptNo, d.donorName, d.mobile, d.email, d.amount, d.purpose, d.paymentMethod, d.utrReference, d.status, d.dateLabel])
                        )
                      }
                      className="px-4 py-2 border border-[#dfe6ee] rounded-[4px] text-[13px] font-semibold hover:border-[#16a34a] hover:text-[#16a34a] inline-flex items-center gap-1.5"
                    >
                      <Download className="w-4 h-4" /> Export CSV
                    </button>
                  </div>
                  {donations.length === 0 ? (
                    <p className="text-[14px] text-[#949494] py-8 text-center">No donation pledges recorded yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-[13px]">
                        <thead>
                          <tr className="border-b border-[#dfe6ee] text-[12px] uppercase text-[#6b7280]">
                            <th className="py-3 pr-4">Receipt &amp; Date</th>
                            <th className="py-3 pr-4">Donor</th>
                            <th className="py-3 pr-4">Amount &amp; Purpose</th>
                            <th className="py-3 pr-4">UTR / Method</th>
                            <th className="py-3 pr-4">Status</th>
                            <th className="py-3 text-right">PDFs / Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {donations.map((row) => (
                            <tr key={row.id} className="border-b border-[#f0f3f6] align-top">
                              <td className="py-3.5 pr-4 whitespace-nowrap">
                                <div className="font-mono font-semibold text-black">{row.receiptNo}</div>
                                <div className="text-[#6b7280] text-[12px]">{row.dateLabel}</div>
                              </td>
                              <td className="py-3.5 pr-4">
                                <div className="font-semibold text-black">{row.donorName}</div>
                                <div className="text-[#6b7280]">{row.mobile}</div>
                                <div className="text-[#6b7280]">{row.email}</div>
                              </td>
                              <td className="py-3.5 pr-4">
                                <div className="font-bold text-[#16a34a]">{formatINR(row.amount)}</div>
                                <div className="text-[#6b7280]">{row.purpose}</div>
                              </td>
                              <td className="py-3.5 pr-4">
                                <div className="text-black uppercase text-[12px]">{row.paymentMethod}</div>
                                <div className="font-mono text-[12px] text-[#6b7280]">
                                  {row.utrReference || '—'}
                                </div>
                              </td>
                              <td className="py-3.5 pr-4">
                                <select
                                  value={row.status}
                                  onChange={(e) => handleStatusUpdate('donation', row.id, e.target.value)}
                                  className="border border-[#dfe6ee] rounded-[4px] px-2.5 py-1.5 text-[12px] bg-white"
                                >
                                  <option value="pending_verification">Pending Verification</option>
                                  <option value="verified">Verified</option>
                                  <option value="rejected">Rejected</option>
                                </select>
                                <div className="text-[11px] text-[#949494] mt-1">
                                  {row.isSample ? 'Unverified / Sample' : 'Verified record'}
                                </div>
                              </td>
                              <td className="py-3.5 text-right whitespace-nowrap space-x-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    downloadSampleReceiptPdf({
                                      receiptNo: row.receiptNo,
                                      donorName: row.donorName,
                                      purpose: row.purpose,
                                      amount: row.amount,
                                      dateLabel: row.dateLabel,
                                      status: row.status,
                                      logoDataUrl,
                                    })
                                  }
                                  title="Download watermarked sample receipt"
                                  className="p-1.5 border border-[#dfe6ee] rounded-[4px] hover:border-[#16a34a] hover:text-[#16a34a] inline-flex"
                                >
                                  <FileText className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    downloadSampleCertificatePdf({
                                      receiptNo: row.receiptNo,
                                      donorName: row.donorName,
                                      purpose: row.purpose,
                                      amount: row.amount,
                                      dateLabel: row.dateLabel,
                                      status: row.status,
                                      logoDataUrl,
                                    })
                                  }
                                  title="Download watermarked sample certificate"
                                  className="p-1.5 border border-[#dfe6ee] rounded-[4px] hover:border-[#16a34a] hover:text-[#16a34a] inline-flex"
                                >
                                  <Award className="w-3.5 h-3.5" />
                                </button>
                                {pendingDelete?.type === 'donation' && pendingDelete.id === row.id ? (
                                  <span className="inline-flex items-center gap-1 ml-1">
                                    <button
                                      type="button"
                                      onClick={() => handleConfirmDelete('donation', row.id)}
                                      className="px-2 py-1 bg-red-600 text-white rounded-[4px] text-[11px] font-semibold"
                                    >
                                      Confirm
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setPendingDelete(null)}
                                      className="px-2 py-1 border border-[#dfe6ee] rounded-[4px] text-[11px]"
                                    >
                                      Cancel
                                    </button>
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setPendingDelete({ type: 'donation', id: row.id })}
                                    className="text-red-600 hover:text-red-800 p-1 inline-flex"
                                    aria-label="Delete donation"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* NEWS TAB */}
              {activeTab === 'news' && (
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                  <form
                    onSubmit={handleAddNews}
                    className="lg:col-span-2 bg-white border border-[#dfe6ee] rounded-[4px] p-6 space-y-4 h-fit"
                  >
                    <h3 className="text-[18px] font-bold text-black">Publish News / Event</h3>
                    <div>
                      <label className="block text-[12px] font-semibold uppercase mb-1">Headline</label>
                      <input
                        type="text"
                        value={newsTitle}
                        onChange={(e) => setNewsTitle(e.target.value)}
                        required
                        className="w-full h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[14px]"
                        placeholder="e.g. Health awareness camp announced"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[12px] font-semibold uppercase mb-1">Date / Label</label>
                        <input
                          type="text"
                          value={newsDate}
                          onChange={(e) => setNewsDate(e.target.value)}
                          className="w-full h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[14px]"
                          placeholder="Upcoming 2027"
                        />
                      </div>
                      <div>
                        <label className="block text-[12px] font-semibold uppercase mb-1">Category</label>
                        <select
                          value={newsCategory}
                          onChange={(e) => setNewsCategory(e.target.value as 'news' | 'event' | 'update')}
                          className="w-full h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[14px] bg-white"
                        >
                          <option value="update">Update</option>
                          <option value="news">News</option>
                          <option value="event">Event</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold uppercase mb-1">Summary</label>
                      <textarea
                        rows={3}
                        value={newsSummary}
                        onChange={(e) => setNewsSummary(e.target.value)}
                        className="w-full p-3 border border-[#dfe6ee] rounded-[4px] text-[14px]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={newsSaving}
                      className="btn-success w-full !py-3 text-[14px] inline-flex items-center justify-center gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      {newsSaving ? 'Publishing...' : 'Add Headline'}
                    </button>
                    <button
                      type="button"
                      onClick={handleSeedNews}
                      className="w-full py-2.5 border border-[#dfe6ee] rounded-[4px] text-[13px] font-medium hover:border-[#16a34a] hover:text-[#16a34a]"
                    >
                      Load Default GHHF News Items
                    </button>
                  </form>

                  <div className="lg:col-span-3 bg-white border border-[#dfe6ee] rounded-[4px] p-6 space-y-3">
                    <h3 className="text-[18px] font-bold text-black mb-2">Current Ticker Items</h3>
                    {news.map((item) => (
                      <div
                        key={item.id}
                        className="border border-[#dfe6ee] rounded-[4px] p-4 flex items-start justify-between gap-4"
                      >
                        <div>
                          <div className="text-[11px] font-semibold uppercase text-[#16a34a] mb-1">
                            {item.category} · {item.date}
                          </div>
                          <div className="text-[14px] font-semibold text-black">{item.title}</div>
                          {item.summary && (
                            <p className="text-[13px] text-[#6b7280] mt-1">{item.summary}</p>
                          )}
                        </div>
                        {pendingDelete?.type === 'news' && pendingDelete.id === item.id ? (
                          <div className="flex flex-col gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleConfirmDelete('news', item.id)}
                              className="px-2.5 py-1 bg-red-600 text-white rounded-[4px] text-[12px]"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDelete(null)}
                              className="px-2.5 py-1 border border-[#dfe6ee] rounded-[4px] text-[12px]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPendingDelete({ type: 'news', id: item.id })}
                            className="text-red-600 hover:text-red-800 p-1 shrink-0"
                            aria-label="Delete news item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* GALLERY TAB */}
              {activeTab === 'gallery' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleAddGallery}
                    className="bg-white border border-[#dfe6ee] rounded-[4px] p-6 grid grid-cols-1 md:grid-cols-2 gap-4"
                  >
                    <h3 className="md:col-span-2 text-[18px] font-bold text-black">Add Gallery Photo or Video</h3>
                    <div>
                      <label className="block text-[12px] font-semibold uppercase mb-1">Title</label>
                      <input
                        type="text"
                        value={galTitle}
                        onChange={(e) => setGalTitle(e.target.value)}
                        required
                        className="w-full h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[14px]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[12px] font-semibold uppercase mb-1">Type</label>
                        <select
                          value={galType}
                          onChange={(e) => setGalType(e.target.value as 'photo' | 'video')}
                          className="w-full h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[14px] bg-white"
                        >
                          <option value="photo">Photo</option>
                          <option value="video">Video (YouTube)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[12px] font-semibold uppercase mb-1">Category</label>
                        <input
                          type="text"
                          value={galCategory}
                          onChange={(e) => setGalCategory(e.target.value)}
                          className="w-full h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[14px]"
                          placeholder="Education"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold uppercase mb-1">
                        {galType === 'video' ? 'YouTube URL or Video ID' : 'Image URL (https://...)'}
                      </label>
                      <input
                        type="text"
                        value={galUrl}
                        onChange={(e) => setGalUrl(e.target.value)}
                        required
                        className="w-full h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[14px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold uppercase mb-1">Caption</label>
                      <input
                        type="text"
                        value={galCaption}
                        onChange={(e) => setGalCaption(e.target.value)}
                        className="w-full h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[14px]"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <button
                        type="submit"
                        disabled={galSaving}
                        className="btn-success !py-3 !px-6 text-[14px] inline-flex items-center gap-2"
                      >
                        <Plus className="w-4 h-4" />
                        {galSaving ? 'Saving...' : 'Add to Gallery'}
                      </button>
                    </div>
                  </form>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {gallery.map((item) => (
                      <div key={item.id} className="bg-white border border-[#dfe6ee] rounded-[4px] overflow-hidden">
                        {item.mediaType === 'photo' && item.mediaUrl ? (
                          <img
                            src={safeExternalHref(item.mediaUrl)}
                            alt={item.title}
                            className="w-full h-44 object-cover bg-[#f3f5f7]"
                          />
                        ) : (
                          <div className="w-full h-44 bg-[#ecfdf3] flex items-center justify-center text-[13px] font-semibold text-[#15803d]">
                            VIDEO: {item.mediaUrl || 'No YouTube ID set'}
                          </div>
                        )}
                        <div className="p-4 flex items-start justify-between gap-3">
                          <div>
                            <div className="text-[11px] uppercase font-semibold text-[#16a34a] mb-0.5">
                              {item.category}
                            </div>
                            <div className="text-[14px] font-bold text-black">{item.title}</div>
                            {item.caption && <p className="text-[12px] text-[#6b7280] mt-1">{item.caption}</p>}
                          </div>
                          {pendingDelete?.type === 'gallery' && pendingDelete.id === item.id ? (
                            <div className="flex flex-col gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleConfirmDelete('gallery', item.id)}
                                className="px-2 py-1 bg-red-600 text-white rounded-[4px] text-[11px]"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDelete(null)}
                                className="px-2 py-1 border border-[#dfe6ee] rounded-[4px] text-[11px]"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setPendingDelete({ type: 'gallery', id: item.id })}
                              className="text-red-600 hover:text-red-800 p-1 shrink-0"
                              aria-label="Delete gallery item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* PROJECTS TAB */}
              {activeTab === 'projects' && (
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                  <div className="lg:col-span-2 bg-white border border-[#dfe6ee] rounded-[4px] p-6 space-y-3 h-fit">
                    <div className="flex items-center justify-between">
                      <h3 className="text-[18px] font-bold text-black">Select Project</h3>
                      <button
                        type="button"
                        onClick={handleSeedProjects}
                        className="text-[12px] font-semibold text-[#16a34a] hover:underline"
                      >
                        Seed Defaults
                      </button>
                    </div>
                    {projects.map((p) => (
                      <button
                        key={p.slug}
                        type="button"
                        onClick={() => loadProjectIntoForm(p)}
                        className="w-full text-left border border-[#dfe6ee] rounded-[4px] p-3.5 hover:border-[#16a34a] transition-colors"
                      >
                        <div className="text-[14px] font-bold text-black">{p.title}</div>
                        <div className="text-[12px] text-[#949494]">
                          {p.slug} · {p.launchYear || 'Ongoing'}
                        </div>
                      </button>
                    ))}
                  </div>

                  <form
                    onSubmit={handleSaveProject}
                    className="lg:col-span-3 bg-white border border-[#dfe6ee] rounded-[4px] p-6 space-y-4"
                  >
                    <h3 className="text-[18px] font-bold text-black">Add / Edit Project</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[12px] font-semibold uppercase mb-1">Slug</label>
                        <input
                          type="text"
                          value={projSlug}
                          onChange={(e) => setProjSlug(e.target.value)}
                          required
                          placeholder="vriddhashram"
                          className="w-full h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[14px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[12px] font-semibold uppercase mb-1">Title</label>
                        <input
                          type="text"
                          value={projTitle}
                          onChange={(e) => setProjTitle(e.target.value)}
                          required
                          className="w-full h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[14px]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold uppercase mb-1">Short Summary</label>
                      <input
                        type="text"
                        value={projSummary}
                        onChange={(e) => setProjSummary(e.target.value)}
                        required
                        className="w-full h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[14px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold uppercase mb-1">Full Description</label>
                      <textarea
                        rows={4}
                        value={projDesc}
                        onChange={(e) => setProjDesc(e.target.value)}
                        className="w-full p-3 border border-[#dfe6ee] rounded-[4px] text-[14px]"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-[12px] font-semibold uppercase mb-1">Location</label>
                        <input
                          type="text"
                          value={projLocation}
                          onChange={(e) => setProjLocation(e.target.value)}
                          className="w-full h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[14px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[12px] font-semibold uppercase mb-1">Launch / Status</label>
                        <input
                          type="text"
                          value={projLaunchYear}
                          onChange={(e) => setProjLaunchYear(e.target.value)}
                          className="w-full h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[14px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[12px] font-semibold uppercase mb-1">Sort Order</label>
                        <input
                          type="number"
                          min={0}
                          value={projOrder}
                          onChange={(e) => setProjOrder(e.target.value)}
                          className="w-full h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[14px]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold uppercase mb-1">Image URL</label>
                      <input
                        type="text"
                        value={projImageUrl}
                        onChange={(e) => setProjImageUrl(e.target.value)}
                        className="w-full h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[14px]"
                      />
                    </div>
                    <label className="inline-flex items-center gap-2 text-[13px] font-medium text-black">
                      <input
                        type="checkbox"
                        checked={projFeatured}
                        onChange={(e) => setProjFeatured(e.target.checked)}
                      />
                      Featured project
                    </label>
                    <div>
                      <button
                        type="submit"
                        disabled={projSaving}
                        className="btn-success !py-3 !px-6 text-[14px]"
                      >
                        {projSaving ? 'Saving...' : 'Save Project'}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* EDIT PAGES TAB */}
              {activeTab === 'pages' && (
                <form
                  onSubmit={handleSavePageContent}
                  className="bg-white border border-[#dfe6ee] rounded-[4px] p-6 max-w-[780px] space-y-4"
                >
                  <h3 className="text-[18px] font-bold text-black">Edit Page Headings &amp; Intro Copy</h3>
                  <div>
                    <label className="block text-[12px] font-semibold uppercase mb-1">Page</label>
                    <select
                      value={pageSlug}
                      onChange={(e) => setPageSlug(e.target.value as (typeof EDITABLE_PAGE_SLUGS)[number])}
                      className="w-full h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[14px] bg-white"
                    >
                      {EDITABLE_PAGE_SLUGS.map((slug) => (
                        <option key={slug} value={slug}>
                          {slug.toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold uppercase mb-1">Heading</label>
                    <input
                      type="text"
                      value={pageHeading}
                      onChange={(e) => setPageHeading(e.target.value)}
                      required
                      className="w-full h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[14px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold uppercase mb-1">Subheading</label>
                    <input
                      type="text"
                      value={pageSubheading}
                      onChange={(e) => setPageSubheading(e.target.value)}
                      className="w-full h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[14px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold uppercase mb-1">Intro Body</label>
                    <textarea
                      rows={5}
                      value={pageBody}
                      onChange={(e) => setPageBody(e.target.value)}
                      className="w-full p-3 border border-[#dfe6ee] rounded-[4px] text-[14px]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={pageSaving}
                    className="btn-success !py-3 !px-6 text-[14px]"
                  >
                    {pageSaving ? 'Saving...' : 'Save Page Copy'}
                  </button>
                </form>
              )}

              {/* SETTINGS / COUNTERS / LOGO & QR TAB */}
              {activeTab === 'settings' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <form
                    onSubmit={handleSaveSettings}
                    className="bg-white border border-[#dfe6ee] rounded-[4px] p-6 space-y-4"
                  >
                    <h3 className="text-[18px] font-bold text-black">Home Impact Counters &amp; Video</h3>
                    <p className="text-[13px] text-[#949494]">
                      Replace <span className="font-mono">[ADD NUMBER]</span> only when verified foundation figures are ready.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[12px] font-semibold uppercase mb-1">Lives Touched</label>
                        <input
                          type="text"
                          value={livesTouched}
                          onChange={(e) => setLivesTouched(e.target.value)}
                          className="w-full h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[14px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[12px] font-semibold uppercase mb-1">Families Supported</label>
                        <input
                          type="text"
                          value={familiesSupported}
                          onChange={(e) => setFamiliesSupported(e.target.value)}
                          className="w-full h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[14px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[12px] font-semibold uppercase mb-1">Volunteers Connected</label>
                        <input
                          type="text"
                          value={volunteersConnected}
                          onChange={(e) => setVolunteersConnected(e.target.value)}
                          className="w-full h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[14px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[12px] font-semibold uppercase mb-1">Social Initiatives</label>
                        <input
                          type="text"
                          value={socialInitiatives}
                          onChange={(e) => setSocialInitiatives(e.target.value)}
                          className="w-full h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[14px]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold uppercase mb-1">
                        Official YouTube Video ID or URL (optional)
                      </label>
                      <input
                        type="text"
                        value={youtubeInput}
                        onChange={(e) => setYoutubeInput(e.target.value)}
                        placeholder="e.g. dQw4w9WgXcQ or https://youtu.be/..."
                        className="w-full h-11 px-3 border border-[#dfe6ee] rounded-[4px] text-[14px]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={settingsSaving}
                      className="btn-success !py-3 !px-6 text-[14px]"
                    >
                      {settingsSaving ? 'Saving...' : 'Save Counters & Video'}
                    </button>
                  </form>

                  <div className="bg-white border border-[#dfe6ee] rounded-[4px] p-6 space-y-6">
                    <h3 className="text-[18px] font-bold text-black">Logo &amp; Official HDFC UPI QR</h3>

                    <div className="border border-[#dfe6ee] rounded-[4px] p-4 flex items-center gap-4">
                      <div className="w-20 h-20 rounded-full bg-[#f3f5f7] border border-[#dfe6ee] overflow-hidden flex items-center justify-center shrink-0">
                        {logoDataUrl ? (
                          <img src={logoDataUrl} alt="GHHF Logo" className="w-full h-full object-contain" />
                        ) : (
                          <span className="text-[11px] font-bold text-[#16a34a]">GHHF</span>
                        )}
                      </div>
                      <div className="space-y-2">
                        <div className="text-[14px] font-bold text-black">Circular Foundation Logo</div>
                        <p className="text-[12px] text-[#949494]">
                          Auto-compressed to PNG/WebP (max 320px). Displayed across all pages and PDFs.
                        </p>
                        <input
                          ref={logoInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={(e) => handleMediaUpload('logo', e.target.files?.[0])}
                        />
                        <button
                          type="button"
                          onClick={() => logoInputRef.current?.click()}
                          disabled={uploadingKey === 'logo'}
                          className="px-4 py-2 border border-[#16a34a] text-[#16a34a] rounded-[4px] text-[13px] font-semibold hover:bg-[#16a34a] hover:text-white inline-flex items-center gap-1.5"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          {uploadingKey === 'logo' ? 'Uploading...' : 'Upload Logo'}
                        </button>
                      </div>
                    </div>

                    <div className="border border-[#dfe6ee] rounded-[4px] p-4 flex items-center gap-4">
                      <div className="w-20 h-20 rounded-[4px] bg-[#f3f5f7] border border-[#dfe6ee] overflow-hidden flex items-center justify-center shrink-0">
                        {upiQrDataUrl ? (
                          <img src={upiQrDataUrl} alt="Official UPI QR" className="w-full h-full object-contain" />
                        ) : (
                          <span className="text-[10px] font-bold text-[#6b7280] text-center px-1">NO QR YET</span>
                        )}
                      </div>
                      <div className="space-y-2">
                        <div className="text-[14px] font-bold text-black">
                          Official HDFC UPI QR ({GHHF_INFO.bank.upiId})
                        </div>
                        <p className="text-[12px] text-[#949494]">
                          Auto-compressed (max 480px). Shown directly on the Donate page.
                        </p>
                        <input
                          ref={qrInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={(e) => handleMediaUpload('upi_qr', e.target.files?.[0])}
                        />
                        <button
                          type="button"
                          onClick={() => qrInputRef.current?.click()}
                          disabled={uploadingKey === 'upi_qr'}
                          className="px-4 py-2 border border-[#16a34a] text-[#16a34a] rounded-[4px] text-[13px] font-semibold hover:bg-[#16a34a] hover:text-white inline-flex items-center gap-1.5"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          {uploadingKey === 'upi_qr' ? 'Uploading...' : 'Upload UPI QR'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </PageShell>
  );
}
