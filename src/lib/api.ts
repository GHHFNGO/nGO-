// Typed client wrapper for the Express + MySQL (/api/*) backend

export const ADMIN_PRIMARY_EMAIL = 'ghhffoundation@gmail.com';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'GHHF-Admin',
    ...(init?.headers as Record<string, string> | undefined),
  };
  if (init?.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(url, {
    credentials: 'same-origin',
    ...init,
    headers,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof data?.error === 'string'
        ? data.error
        : res.status === 404
        ? 'Backend API not reachable (404). Make sure Hostinger is running this project as a Node.js/Express app with entry file server.js.'
        : `Request failed (${res.status})`;
    const err = new Error(message) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return data as T;
}

export const api = {
  getPublicBootstrap: () => requestJson<{
    configured?: boolean;
    dbConnected?: boolean;
    settings?: {
      livesTouched: string;
      familiesSupported: string;
      volunteersConnected: string;
      socialInitiatives: string;
      youtubeVideoId: string;
    } | null;
    logoDataUrl?: string | null;
    upiQrDataUrl?: string | null;
    news?: Array<{
      id: string;
      title: string;
      date: string;
      category: 'news' | 'event' | 'update';
      summary?: string;
      isPublished: boolean;
    }>;
    projects?: Array<{
      id: string;
      slug: string;
      title: string;
      summary: string;
      description?: string;
      location?: string;
      launchYear?: string;
      featured: boolean;
      order: number;
      imageUrl?: string;
    }>;
    gallery?: Array<{
      id: string;
      title: string;
      mediaType: 'photo' | 'video';
      category: string;
      mediaUrl: string;
      caption?: string;
    }>;
    pageContent?: Record<string, { slug: string; heading: string; subheading?: string; body?: string }>;
  }>('/api/public/bootstrap'),

  submitEnquiry: (payload: { name: string; mobile: string; email: string; subject: string; message: string }) =>
    requestJson<{ id: string; status: string }>('/api/enquiries', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  submitVolunteer: (payload: {
    name: string;
    mobile: string;
    email: string;
    city: string;
    profession?: string;
    interest: string;
  }) =>
    requestJson<{ id: string; status: string }>('/api/volunteers', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  submitDonation: (payload: {
    donorName: string;
    mobile: string;
    email: string;
    amount: number;
    purpose: string;
    paymentMethod: string;
    utrReference?: string;
  }) =>
    requestJson<{
      receiptNo: string;
      donorName: string;
      purpose: string;
      amount: number;
      status: string;
      paymentMethod: string;
      dateLabel: string;
    }>('/api/donations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  lookupReceipt: (receiptNo: string) =>
    requestJson<{
      receiptNo: string;
      donorFirstName: string;
      purpose: string;
      amount: number;
      status: string;
      dateLabel: string;
    }>(`/api/receipts/${encodeURIComponent(receiptNo)}`),

  getAdminStatus: () =>
    requestJson<{
      configured: boolean;
      dbConnected: boolean;
      needsSetup: boolean;
      authenticated: boolean;
      adminEmail: string;
    }>('/api/admin/status'),

  setupAdminPassword: (email: string, password: string) =>
    requestJson<{ authenticated: boolean; adminEmail: string }>('/api/admin/setup', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  loginAdmin: (email: string, password: string) =>
    requestJson<{ authenticated: boolean; adminEmail: string }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  logoutAdmin: () =>
    requestJson<{ ok: boolean }>('/api/admin/logout', { method: 'POST' }),

  getAdminRecords: () =>
    requestJson<{
      enquiries: Array<{
        id: string;
        name: string;
        mobile: string;
        email: string;
        subject: string;
        message: string;
        status: 'new' | 'contacted' | 'resolved';
        dateLabel: string;
      }>;
      volunteers: Array<{
        id: string;
        name: string;
        mobile: string;
        email: string;
        city: string;
        profession: string;
        interest: string;
        status: 'new' | 'contacted' | 'active' | 'archived';
        dateLabel: string;
      }>;
      donations: Array<{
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
      }>;
    }>('/api/admin/records'),

  updateEnquiryStatus: (id: string, status: string) =>
    requestJson<{ ok: boolean }>(`/api/admin/enquiries/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  deleteEnquiry: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/admin/enquiries/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  updateVolunteerStatus: (id: string, status: string) =>
    requestJson<{ ok: boolean }>(`/api/admin/volunteers/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  deleteVolunteer: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/admin/volunteers/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  updateDonationStatus: (id: string, status: string) =>
    requestJson<{ ok: boolean; isSample: boolean }>(`/api/admin/donations/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  deleteDonation: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/admin/donations/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  addNews: (payload: { title: string; date: string; category: string; summary: string }) =>
    requestJson<{ id: string }>('/api/admin/news', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  seedNews: (items: unknown[]) =>
    requestJson<{ ok: boolean }>('/api/admin/news/seed', {
      method: 'POST',
      body: JSON.stringify({ items }),
    }),

  deleteNews: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/admin/news/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  addGallery: (payload: {
    title: string;
    mediaType: 'photo' | 'video';
    category: string;
    mediaUrl: string;
    caption: string;
  }) =>
    requestJson<{ id: string }>('/api/admin/gallery', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteGallery: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/admin/gallery/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  saveProject: (slug: string, payload: Record<string, unknown>) =>
    requestJson<{ ok: boolean }>(`/api/admin/projects/${encodeURIComponent(slug)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  seedProjects: (items: unknown[]) =>
    requestJson<{ ok: boolean }>('/api/admin/projects/seed', {
      method: 'POST',
      body: JSON.stringify({ items }),
    }),

  savePageContent: (slug: string, payload: { heading: string; subheading: string; body: string }) =>
    requestJson<{ ok: boolean }>(`/api/admin/pages/${encodeURIComponent(slug)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  saveSettings: (payload: {
    livesTouched: string;
    familiesSupported: string;
    volunteersConnected: string;
    socialInitiatives: string;
    youtubeVideoId: string;
  }) =>
    requestJson<{ ok: boolean }>('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  uploadMedia: (key: 'logo' | 'upi_qr', payload: { mimeType: string; dataUrl: string }) =>
    requestJson<{ ok: boolean }>(`/api/admin/media/${encodeURIComponent(key)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
};
