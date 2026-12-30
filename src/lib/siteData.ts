// Single source of truth for GHHF facts, generated photography assets, and curated defaults

export const PHOTOS = {
  heroEducation: '/src/assets/images/hero_education_children_1798656864997.jpg',
  heroCommunity: '/src/assets/images/hero_community_support_1798656863387.jpg',
  heroHealthcare: '/src/assets/images/hero_healthcare_camp_1798656865177.jpg',
  videoBannerJoy: '/src/assets/images/video_banner_joy_1798656867455.jpg',
  vriddhashram: '/src/assets/images/project_vriddhashram_1798656864528.jpg',
  computerLab: '/src/assets/images/project_computer_lab_1798656867044.jpg',
} as const;

export const GHHF_INFO = {
  name: 'Glorious Human Help Foundation',
  shortName: 'GHHF',
  tagline: 'Serving Humanity, Spreading Hope',
  licenceNo: '164014',
  headOffice:
    'WZ-182, KH No.-177/1, Second Floor, Near Palam Gol Chakkar, Palam Dabri Road, New Delhi - 110045',
  registeredAddress:
    'I-13, FF, Old Som Bazar Road, Mahavir Enclave Part-1, Dwarka Sec-1A, South West Delhi, Delhi - 110045',
  phones: ['+91-9818782880', '7529993681'],
  primaryPhone: '+91-9818782880',
  landline: '011-44128343',
  emails: ['info@glorioushumanhelp.com', 'ghhffoundation@gmail.com'],
  website: 'www.glorioushelp.org',
  bank: {
    accountHolder: 'Glorious Human Help Foundation',
    accountNo: '50200104818390',
    ifsc: 'HDFC0000249',
    branch: 'Dwarka Sector-5, New Delhi',
    upiId: '7053341733.1@hdfc',
    verifyNote: 'Before payment, verify the account name shows Glorious Human Help Foundation.',
  },
  leadership: [
    {
      name: 'Mr. Bhupendra Pathak',
      role: 'Leadership & Foundation Guidance',
      bio: 'Dedicated to guiding grassroots welfare programs, community education initiatives, and dignified elder care planning across Delhi and Sultanpur.',
    },
    {
      name: 'Shweta Shingh',
      role: 'Key Operations & Community Outreach',
      bio: 'Focused on coordinating volunteer participation, family support outreach, health awareness camps, and transparent foundation reporting.',
    },
  ],
} as const;

export const DONATION_PURPOSES = [
  'General Fund',
  'Education & Computer Lab',
  'Healthcare',
  'Food Distribution',
  'Vriddhashram',
  'Skill Development',
] as const;

export type DonationPurpose = (typeof DONATION_PURPOSES)[number];

export const VOLUNTEER_INTERESTS = [
  'Education',
  'Healthcare',
  'Food Distribution',
  'Vriddhashram',
  'Community Events',
  'Fundraising',
] as const;

export type VolunteerInterest = (typeof VOLUNTEER_INTERESTS)[number];

export interface NewsItemData {
  id: string;
  title: string;
  date: string;
  category: 'news' | 'event' | 'update';
  summary?: string;
  isPublished: boolean;
}

export const DEFAULT_NEWS: NewsItemData[] = [
  {
    id: 'news-1',
    title: 'Vriddhashram (Old-Age Home) planning underway in Sultanpur district near Ayodhya for 2027',
    date: 'Upcoming 2027',
    category: 'update',
    summary: 'A home of love, respect and dignified support for senior citizens in Sultanpur district near Ayodhya.',
    isPublished: true,
  },
  {
    id: 'news-2',
    title: 'Free Skill Development Centre & Computer Lab launching in Sultanpur near Ayodhya in 2027',
    date: 'Upcoming 2027',
    category: 'event',
    summary: 'Free computer literacy and practical skill training for children and youth who cannot afford fees.',
    isPublished: true,
  },
  {
    id: 'news-3',
    title: 'Volunteers welcome across Education, Healthcare, Food Distribution & Community Events',
    date: 'Ongoing',
    category: 'news',
    summary: 'Join GHHF on the ground by completing the simple Volunteer registration form — no account login required.',
    isPublished: true,
  },
  {
    id: 'news-4',
    title: 'Verify official bank name shows Glorious Human Help Foundation before any UPI contribution',
    date: 'Donor Notice',
    category: 'update',
    summary: 'Official UPI ID: 7053341733.1@hdfc · HDFC Bank, Dwarka Sector-5, New Delhi.',
    isPublished: true,
  },
];

export interface ProjectItemData {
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
}

export const DEFAULT_PROJECTS: ProjectItemData[] = [
  {
    id: 'education',
    slug: 'education',
    title: 'Education Support',
    summary: 'Learning resources, student assistance, and a free computer lab for children who cannot afford fees.',
    description:
      'Education lays the foundation for dignity and long-term self-reliance. GHHF supports learners with essential study resources, academic guidance, and a planned Skill Development Centre & Computer Lab in Sultanpur near Ayodhya (starting 2027) so children from underserved households can build practical digital confidence without financial barriers.',
    location: 'New Delhi & Sultanpur near Ayodhya',
    launchYear: 'Ongoing · Lab 2027',
    featured: true,
    order: 1,
    imageUrl: PHOTOS.computerLab,
  },
  {
    id: 'healthcare',
    slug: 'healthcare',
    title: 'Healthcare Support',
    summary: 'Medical assistance initiatives and community health awareness camps focused on preventive care.',
    description:
      'Timely awareness and basic medical guidance help families stay healthy and resilient. Our Healthcare Support initiative brings together compassionate outreach volunteers and awareness camps focused on preventive health, hygiene education, and connecting families with essential medical resources.',
    location: 'Delhi NCR & Outreach Areas',
    launchYear: 'Ongoing',
    featured: false,
    order: 2,
    imageUrl: PHOTOS.heroHealthcare,
  },
  {
    id: 'food',
    slug: 'food',
    title: 'Food Distribution',
    summary: 'Nutritious food assistance and emergency relief support reaching families during times of need.',
    description:
      'Access to regular, dignified meals is a basic human necessity. Through coordinated food assistance drives and emergency relief distribution, GHHF stands beside vulnerable households and daily-wage families facing sudden hardship.',
    location: 'Delhi & Partner Communities',
    launchYear: 'Ongoing',
    featured: false,
    order: 3,
    imageUrl: PHOTOS.heroCommunity,
  },
  {
    id: 'vriddhashram',
    slug: 'vriddhashram',
    title: 'Vriddhashram (Old-Age Home)',
    summary: 'A home of love, respect and support for senior citizens in Sultanpur district near Ayodhya, starting 2027.',
    description:
      'Senior citizens deserve warmth, companionship, and respectful care in their golden years. GHHF is establishing a dedicated Vriddhashram in Sultanpur district near Ayodhya, scheduled to begin in 2027, designed as a serene, welcoming home rooted in affection and dignity.',
    location: 'Sultanpur district near Ayodhya',
    launchYear: 'Starting 2027',
    featured: true,
    order: 4,
    imageUrl: PHOTOS.vriddhashram,
  },
  {
    id: 'community',
    slug: 'community',
    title: 'Community Development & Skill Centre',
    summary: 'Social awareness programs, youth skill development, and future sustainable welfare projects.',
    description:
      'Lasting change happens when communities grow stronger together. Alongside our upcoming Skill Development Centre & Computer Lab in Sultanpur near Ayodhya (starting 2027), GHHF runs awareness sessions and collaborative community initiatives empowering youth and families to build brighter futures.',
    location: 'New Delhi & Sultanpur near Ayodhya',
    launchYear: 'Ongoing · Centre 2027',
    featured: true,
    order: 5,
    imageUrl: PHOTOS.heroEducation,
  },
];

export interface GalleryItemData {
  id: string;
  title: string;
  mediaType: 'photo' | 'video';
  category: string;
  mediaUrl: string;
  caption?: string;
}

export const DEFAULT_GALLERY: GalleryItemData[] = [
  {
    id: 'gal-1',
    title: 'Community Classroom & Student Learning',
    mediaType: 'photo',
    category: 'Education',
    mediaUrl: PHOTOS.heroEducation,
    caption: 'Children studying together with notebooks and guided community learning support.',
  },
  {
    id: 'gal-2',
    title: 'Food & Ration Assistance Drive',
    mediaType: 'photo',
    category: 'Food Distribution',
    mediaUrl: PHOTOS.heroCommunity,
    caption: 'Volunteers sharing nutritious food grain packs with local families with warmth and dignity.',
  },
  {
    id: 'gal-3',
    title: 'Health Awareness & Elderly Care Camp',
    mediaType: 'photo',
    category: 'Healthcare',
    mediaUrl: PHOTOS.heroHealthcare,
    caption: 'Preventive check-ups and health awareness conversations inside a community courtyard.',
  },
  {
    id: 'gal-4',
    title: 'Planned Vriddhashram Vision (2027)',
    mediaType: 'photo',
    category: 'Vriddhashram',
    mediaUrl: PHOTOS.vriddhashram,
    caption: 'A serene, respectful courtyard setting reflecting our 2027 Sultanpur senior citizens home.',
  },
  {
    id: 'gal-5',
    title: 'Skill Development & Computer Lab Vision',
    mediaType: 'photo',
    category: 'Education',
    mediaUrl: PHOTOS.computerLab,
    caption: 'Free digital literacy and practical skill training planned for Sultanpur near Ayodhya in 2027.',
  },
  {
    id: 'gal-6',
    title: 'Voices of Hope — Community Story Reel',
    mediaType: 'video',
    category: 'Community',
    mediaUrl: '',
    caption: 'Add an official GHHF YouTube video ID in the Admin Panel to stream this community film directly.',
  },
];

export interface BlogArticle {
  slug: string;
  title: string;
  category: string;
  readTime: string;
  imageUrl: string;
  excerpt: string;
  paragraphs: string[];
}

// General articles only — strictly NO claims or figures about GHHF
export const BLOG_ARTICLES: BlogArticle[] = [
  {
    slug: 'importance-of-education-support',
    title: 'Importance of Education Support',
    category: 'Education',
    readTime: '3 min read',
    imageUrl: PHOTOS.heroEducation,
    excerpt:
      'Consistent access to learning tools, mentoring, and digital literacy helps young learners build confidence and long-term opportunities.',
    paragraphs: [
      'Education is widely recognized as one of the most dependable pathways toward personal dignity and economic stability. When children have reliable access to notebooks, guidance, and safe spaces to study, they gain the confidence to ask questions, solve problems, and imagine broader futures for themselves and their families.',
      'Beyond classroom reading and writing, practical digital literacy has become essential. Introducing students early to basic computers and everyday vocational skills bridges the gap between school learning and real-world employment, especially for youth whose families cannot afford private coaching or device access.',
      'Community-led education support works best when it stays steady and encouraging. Small, consistent contributions—whether study kits, mentorship hours, or shared lab equipment—help lower the everyday barriers that often cause talented students to fall behind.',
    ],
  },
  {
    slug: 'how-donations-create-impact',
    title: 'How Donations Create Impact',
    category: 'Giving',
    readTime: '3 min read',
    imageUrl: PHOTOS.heroCommunity,
    excerpt:
      'Thoughtful, transparent giving turns everyday generosity into practical resources like meals, study supplies, and community care.',
    paragraphs: [
      'Every meaningful social initiative relies on collective trust between supporters and the communities they hope to serve. When donors understand where contributions are directed—whether toward food assistance, preventive healthcare awareness, or learning spaces—giving becomes a shared commitment rather than a one-time transaction.',
      'Responsible organizations prioritize clarity before accepting funds: publishing official account details, asking contributors to verify the recipient name before completing transfers, and maintaining clear documentation of receipts and annual reports as records become available.',
      'Impact does not always require grand gestures. Steady, modest support pools together to sustain ongoing essentials—helping keep programs predictable, respectful, and focused on real community priorities rather than short-term visibility.',
    ],
  },
  {
    slug: 'role-of-ngos-in-society',
    title: 'Role of NGOs in Society',
    category: 'Community',
    readTime: '4 min read',
    imageUrl: PHOTOS.heroHealthcare,
    excerpt:
      'Non-governmental organizations act as compassionate bridges, listening to local needs and rallying citizens around practical solutions.',
    paragraphs: [
      'Non-governmental organizations occupy a vital space between public infrastructure and everyday community life. Because they work closely with families, elders, and youth, NGOs can often identify quiet, localized challenges early and respond with empathy and flexibility.',
      'Beyond direct relief during emergencies, effective NGOs invest in long-term resilience—organizing health awareness gatherings, supporting skill development centers, fostering respect for senior citizens, and encouraging civic volunteering across generations.',
      'Ultimately, an NGO reflects the compassion of the people who stand behind it. Volunteers who give their time, professionals who lend guidance, and transparent stewards who safeguard trust all work together to strengthen the social fabric.',
    ],
  },
];

export const TRANSPARENCY_SECTIONS = [
  {
    title: 'Annual Reports',
    description: 'Yearly summaries of foundation programs, community outreach, and milestones.',
    items: [
      { label: 'Annual Report 2025–26', period: 'FY 2025–26', status: 'Coming soon' },
      { label: 'Annual Report 2024–25', period: 'FY 2024–25', status: 'Coming soon' },
    ],
  },
  {
    title: 'Financial Reports',
    description: 'Audited financial statements and accounting disclosures prepared for public review.',
    items: [
      { label: 'Audited Financial Statement 2025–26', period: 'FY 2025–26', status: 'Coming soon' },
      { label: 'Income & Expenditure Summary', period: 'Annual', status: 'Coming soon' },
    ],
  },
  {
    title: 'Donation Utilization Reports',
    description: 'Program-level breakdowns explaining how contributions support each cause.',
    items: [
      { label: 'Education & Computer Lab Utilization', period: '2026–27 Plan', status: 'Coming soon' },
      { label: 'Food, Healthcare & Vriddhashram Allocation', period: 'Annual', status: 'Coming soon' },
    ],
  },
  {
    title: 'Policies & Governance',
    description: 'Foundational policies guiding privacy, refunds, safeguarding, and ethical governance.',
    items: [
      { label: 'Privacy Policy', period: 'Governance', status: 'Coming soon' },
      { label: 'Donation Refund Policy', period: 'Donor Care', status: 'Coming soon' },
      { label: 'Child Protection Policy', period: 'Safeguarding', status: 'Coming soon' },
      { label: 'Governance & Ethics Policy', period: 'Compliance', status: 'Coming soon' },
    ],
  },
] as const;

export const CHAT_FAQS: { label: string; keywords: string[]; answer: string }[] = [
  {
    label: 'How to donate?',
    keywords: ['donate', 'donation', 'upi', 'bank', 'hdfc', 'pay', 'qr', 'account', 'ifsc'],
    answer:
      `You can contribute via UPI or bank transfer on the Donate page (donate.html).\n\n• Account Holder: Glorious Human Help Foundation\n• Account No.: 50200104818390\n• IFSC: HDFC0000249\n• Branch: Dwarka Sector-5, New Delhi\n• UPI ID: 7053341733.1@hdfc\n\nImportant: Before payment, verify the account name shows Glorious Human Help Foundation.`,
  },
  {
    label: 'How to volunteer?',
    keywords: ['volunteer', 'join', 'help', 'register', 'participate'],
    answer:
      'Visit Volunteer (volunteer.html) and submit the short registration form with your name, phone, email, city, profession, and area of interest (Education, Healthcare, Food Distribution, Vriddhashram, Community Events, or Fundraising). No account login is required!',
  },
  {
    label: 'Upcoming 2027 projects',
    keywords: ['project', 'vriddhashram', 'old age', 'ayodhya', 'sultanpur', 'computer', 'lab', 'skill', '2027'],
    answer:
      'GHHF is preparing two landmark projects in Sultanpur district near Ayodhya starting in 2027:\n1. Vriddhashram (Old-Age Home): A home of love, respect and support for senior citizens.\n2. Skill Development Centre & Computer Lab: Free computer lab and skill training for children who cannot afford fees.',
  },
  {
    label: 'Contact details & office',
    keywords: ['contact', 'phone', 'number', 'email', 'address', 'office', 'delhi', 'palam', 'call', 'licence'],
    answer:
      `Reach Glorious Human Help Foundation (Licence No.: 164014):\n• Phone: +91-9818782880, 7529993681\n• Landline: 011-44128343\n• Email: info@glorioushumanhelp.com, ghhffoundation@gmail.com\n• Website: www.glorioushelp.org\n• Head Office: WZ-182, KH No.-177/1, Second Floor, Near Palam Gol Chakkar, Palam Dabri Road, New Delhi - 110045`,
  },
  {
    label: 'Receipt lookup',
    keywords: ['receipt', 'certificate', 'dashboard', 'history', 'track', 'status', 'pdf'],
    answer:
      'Open Donor History (donor-dashboard.html) and enter your Receipt Number (e.g., GHHF-2026-...) to view verification status and download a watermarked sample receipt & thank-you certificate. No login is needed.',
  },
];

export const DEFAULT_COUNTERS = {
  livesTouched: '[ADD NUMBER]',
  familiesSupported: '[ADD NUMBER]',
  volunteersConnected: '[ADD NUMBER]',
  socialInitiatives: '[ADD NUMBER]',
  youtubeVideoId: '',
};

export function generateReceiptNumber(): string {
  const year = new Date().getFullYear();
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `GHHF-${year}-${suffix}`;
}

export function extractYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed);
    if (url.hostname.includes('youtu.be')) {
      const id = url.pathname.replace('/', '').trim();
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    const v = url.searchParams.get('v');
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
  } catch {
    return null;
  }
  return null;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function safeExternalHref(url: string): string {
  const trimmed = url.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('/')) {
    return trimmed;
  }
  return '#';
}
