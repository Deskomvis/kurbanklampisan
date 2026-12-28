export type PublishStatus = 'draft' | 'published';

export type ScopeId = 'rw' | string; // 'rw' or rt unit id (e.g. 'rt-01', 'rt-02')

export type AdminRole = 'rw_admin' | 'rt_admin';

export type DataSourceMode = 'local' | 'supabase';

export interface RtUnit {
  id: string; // e.g. 'rt-01'
  code: string; // e.g. 'RT 01'
  name: string; // e.g. 'RT 01 / RW 10'
  leaderName: string;
  contactPhone: string;
  householdsCount: number;
  residentsCount: number;
  description: string;
  updatedAt: string;
}

export interface OfficerMember {
  id: string;
  scope: ScopeId;
  roleTitle: string;
  name: string;
  phone: string;
  period: string;
  order: number;
  notes?: string;
  status: PublishStatus;
  updatedAt: string;
}

export type FinanceType = 'pemasukan' | 'pengeluaran';

export interface FinanceEntry {
  id: string;
  scope: ScopeId;
  date: string; // YYYY-MM-DD
  type: FinanceType;
  category: string;
  description: string;
  amount: number;
  recordedBy: string;
  status: PublishStatus;
  updatedAt: string;
}

export type ActivityCategory = 'Kegiatan' | 'Sosial' | 'Pembangunan' | 'Agenda';

export interface CitizenActivity {
  id: string;
  scope: ScopeId;
  title: string;
  category: ActivityCategory;
  date: string; // YYYY-MM-DD
  location: string;
  author: string;
  summary: string;
  imageUrl?: string;
  link?: string;
  likes: number;
  status: PublishStatus;
  updatedAt: string;
}

export type AnnouncementPriority = 'Sangat Penting' | 'Penting' | 'Himbauan';

export interface RwAnnouncement {
  id: string;
  scope: ScopeId; // creator scope ('rw' or rt id)
  targetScope: 'all' | string; // 'all' or specific rt id
  number: string;
  title: string;
  date: string; // YYYY-MM-DD
  priority: AnnouncementPriority;
  excerpt: string;
  pinned: boolean;
  status: PublishStatus;
  updatedAt: string;
}

/* ─── Tahap 1 MVP Modules ───────────────────────────────── */

export type ResidentVerificationStatus = 'pending' | 'verified';

export interface ResidentRecord {
  id: string;
  rtId: string;
  familyCardNo: string; // No. KK (disamarkan di UI publik/list bila perlu)
  headOfFamily: string;
  fullName: string;
  nikLast4: string; // 4 digit terakhir NIK untuk tampilan aman
  address: string;
  phone: string;
  memberCount: number;
  status: ResidentVerificationStatus;
  notes?: string;
  updatedAt: string;
}

export type DuesStatus = 'belum_bayar' | 'menunggu_verifikasi' | 'lunas';

export interface DuesBill {
  id: string;
  rtId: string;
  residentId?: string;
  familyName: string;
  period: string; // e.g. '2026-12' or 'Tahunan 2026'
  title: string; // e.g. 'Iuran Kas Bulanan' / 'Iuran Makam & Kematian'
  amount: number;
  dueDate: string; // YYYY-MM-DD
  status: DuesStatus;
  paymentMethod?: 'QRIS' | 'Transfer' | 'Tunai';
  paidAt?: string;
  referenceNote?: string;
  updatedAt: string;
}

export type LetterType =
  | 'Surat Pengantar KTP / KK'
  | 'Surat Keterangan Domisili'
  | 'Surat Keterangan Usaha (SKU)'
  | 'Surat Keterangan Tidak Mampu'
  | 'Surat Pengantar Nikah'
  | 'Surat Pengantar Lainnya';

export type LetterStatus = 'menunggu_rt' | 'menunggu_rw' | 'selesai' | 'ditolak';

export interface DigitalLetter {
  id: string;
  rtId: string;
  letterNumber: string; // diisi otomatis saat disetujui RW
  letterType: LetterType;
  applicantName: string;
  nikLast4: string;
  address: string;
  phone: string;
  purpose: string;
  status: LetterStatus;
  rtApprovedBy?: string;
  rtApprovedAt?: string;
  rwApprovedBy?: string;
  rwApprovedAt?: string;
  rejectionReason?: string;
  verificationCode: string;
  createdAt: string;
  updatedAt: string;
}

export type SosCategory = 'Keamanan' | 'Medis / Kesehatan' | 'Kebakaran' | 'Bencana Alam' | 'Lainnya';
export type SosStatus = 'aktif' | 'ditangani' | 'selesai';

export interface SosAlert {
  id: string;
  rtId: string;
  reporterName: string;
  reporterPhone: string;
  category: SosCategory;
  location: string;
  notes: string;
  status: SosStatus;
  handledBy?: string;
  handledAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface InviteLink {
  id: string;
  rtId: string;
  code: string;
  label: string;
  active: boolean;
  usedCount: number;
  createdAt: string;
}

export interface RwPortalData {
  rwName: string;
  rwPeriod: string;
  rwDescription: string;
  rtUnits: RtUnit[];
  officers: OfficerMember[];
  finances: FinanceEntry[];
  activities: CitizenActivity[];
  announcements: RwAnnouncement[];
  residents: ResidentRecord[];
  duesBills: DuesBill[];
  letters: DigitalLetter[];
  sosAlerts: SosAlert[];
  inviteLinks: InviteLink[];
  lastUpdatedAt: string;
}

export interface RwAdminSession {
  role: AdminRole;
  rtId: string | null; // null when role === 'rw_admin'
  displayName: string;
  authProvider: DataSourceMode;
  email?: string;
  loggedInAt: string;
}

export interface FinanceSummary {
  pemasukan: number;
  pengeluaran: number;
  saldo: number;
  count: number;
}
