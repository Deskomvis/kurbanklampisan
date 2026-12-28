import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from 'react';
import {
  AssetLoan,
  CitizenActivity,
  CitizenReport,
  DataSourceMode,
  DigitalLetter,
  DocumentArchive,
  DuesBill,
  DuesStatus,
  FinanceEntry,
  InventoryItem,
  InviteLink,
  LoanStatus,
  OfficerMember,
  PatrolSchedule,
  PublishStatus,
  ReportStatus,
  ResidentRecord,
  ResidentVerificationStatus,
  RtUnit,
  RwAdminSession,
  RwAnnouncement,
  RwPortalData,
  ScopeId,
  SosAlert,
  SosStatus,
} from '@/types/rwPortal';
import { RW_SEED_DATA } from '@/data/rwSeedData';
import { makeId } from '@/lib/rwFormat';
import {
  checkRwSupabaseTablesReady,
  fetchAllRwFromSupabase,
  getActiveSupabaseSession,
  rwDb,
  signInRwWithSupabase,
  signOutRwFromSupabase,
} from '@/lib/rwSupabaseService';
import { useToast } from '@/hooks/use-toast';

const DATA_STORAGE_KEY = 'klampisan_rw_portal_data_v1';
const SESSION_STORAGE_KEY = 'klampisan_rw_portal_session_v1';

// Ketua RT lama yang mungkin masih tersimpan di cache browser
const RENAMED_RT_LEADERS: Record<string, string> = {
  'rt-01|Bp. Parjan': 'Bp. Andy Baroto',
  'rt-02|Bp. Tukimo': 'Bp. Sukiyat',
};

// Nomor contoh lama yang belum valid, dibuang dari cache browser
const INVALID_PHONES = new Set([
  '+6281298765432',
  '+6281299993302',
  '+6281299993303',
  '+6281329000100',
  '+6285711112202',
  '+6285711112203',
  '+6285712345678',
  '+6285741813147',
  '081277008899',
  '081298765432',
  '081390908080',
  '085711002211',
  '085712345678',
]);
const cleanPhone = (phone = '') => (INVALID_PHONES.has(phone) ? '' : phone);

function normalizeData(parsed: Partial<RwPortalData>): RwPortalData {
  const isLegacyPeriod = !parsed.rwPeriod || parsed.rwPeriod === '2024–2029';
  const rawOfficers = Array.isArray(parsed.officers) ? parsed.officers : RW_SEED_DATA.officers;
  const migratedOfficers = isLegacyPeriod
    ? [
        ...RW_SEED_DATA.officers.filter((o) => o.scope === 'rw'),
        ...rawOfficers.filter((o) => o.scope !== 'rw'),
      ]
    : rawOfficers;

  return {
    rwName: parsed.rwName || RW_SEED_DATA.rwName,
    rwPeriod: isLegacyPeriod ? RW_SEED_DATA.rwPeriod : parsed.rwPeriod!,
    rwDescription: parsed.rwDescription || RW_SEED_DATA.rwDescription,
    rtUnits: (Array.isArray(parsed.rtUnits) ? parsed.rtUnits : RW_SEED_DATA.rtUnits).map((u) => ({
      ...u,
      leaderName: RENAMED_RT_LEADERS[`${u.id}|${u.leaderName}`] ?? u.leaderName,
      contactPhone: cleanPhone(u.contactPhone),
    })),
    officers: migratedOfficers.map((o) => ({
      ...o,
      name: o.roleTitle.startsWith('Ketua RT')
        ? (RENAMED_RT_LEADERS[`${o.scope}|${o.name}`] ?? o.name)
        : o.name,
      phone: cleanPhone(o.phone),
    })),
    finances: Array.isArray(parsed.finances) ? parsed.finances : RW_SEED_DATA.finances,
    activities: Array.isArray(parsed.activities) ? parsed.activities : RW_SEED_DATA.activities,
    announcements: Array.isArray(parsed.announcements)
      ? parsed.announcements
      : RW_SEED_DATA.announcements,
    residents: Array.isArray(parsed.residents) ? parsed.residents : RW_SEED_DATA.residents,
    // Buang contoh iuran lama yang tersimpan di cache browser
    duesBills:
      Array.isArray(parsed.duesBills) && !parsed.duesBills.some((d) => /^due-[1-5]$/.test(d.id))
        ? parsed.duesBills
        : [
            ...RW_SEED_DATA.duesBills,
            ...(parsed.duesBills ?? []).filter((d) => !/^due-[1-5]$/.test(d.id)),
          ],
    letters: Array.isArray(parsed.letters) ? parsed.letters : RW_SEED_DATA.letters,
    sosAlerts: Array.isArray(parsed.sosAlerts) ? parsed.sosAlerts : RW_SEED_DATA.sosAlerts,
    inviteLinks: Array.isArray(parsed.inviteLinks) ? parsed.inviteLinks : RW_SEED_DATA.inviteLinks,
    documents: Array.isArray(parsed.documents) ? parsed.documents : RW_SEED_DATA.documents,
    patrolSchedules: Array.isArray(parsed.patrolSchedules)
      ? parsed.patrolSchedules
      : RW_SEED_DATA.patrolSchedules,
    inventoryItems: Array.isArray(parsed.inventoryItems)
      ? parsed.inventoryItems
      : RW_SEED_DATA.inventoryItems,
    assetLoans: Array.isArray(parsed.assetLoans) ? parsed.assetLoans : RW_SEED_DATA.assetLoans,
    citizenReports: Array.isArray(parsed.citizenReports)
      ? parsed.citizenReports
      : RW_SEED_DATA.citizenReports,
    lastUpdatedAt: parsed.lastUpdatedAt || RW_SEED_DATA.lastUpdatedAt,
  };
}

function loadInitialData(): RwPortalData {
  try {
    const raw = localStorage.getItem(DATA_STORAGE_KEY);
    if (!raw) return RW_SEED_DATA;
    const parsed = JSON.parse(raw) as Partial<RwPortalData>;
    if (!parsed || typeof parsed !== 'object') return RW_SEED_DATA;
    return normalizeData(parsed);
  } catch {
    return RW_SEED_DATA;
  }
}

function loadInitialSession(): RwAdminSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RwAdminSession;
    if (!parsed || (parsed.role !== 'rw_admin' && parsed.role !== 'rt_admin')) return null;
    return parsed;
  } catch {
    return null;
  }
}

function generateVerificationCode(rtId: string): string {
  const tag = rtId.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `KLP-${tag}-${rand}`;
}

interface RwPortalContextType {
  data: RwPortalData;
  session: RwAdminSession | null;
  supabaseTablesReady: boolean;
  isAuthReady: boolean;
  isSyncing: boolean;
  dataSource: DataSourceMode;

  loginAsRw: (displayName?: string) => void;
  loginAsRt: (rtId: string, displayName?: string) => boolean;
  loginWithSupabase: (email: string, password: string) => Promise<{ ok: boolean; session?: RwAdminSession; message?: string }>;
  logout: () => void;
  canManageScope: (scope: ScopeId) => boolean;
  refreshFromSupabase: () => Promise<void>;
  seedSupabaseFromInitial: () => Promise<{ ok: boolean; message: string }>;

  // RW Profile
  updateRwProfile: (patch: Partial<Pick<RwPortalData, 'rwName' | 'rwPeriod' | 'rwDescription'>>) => void;

  // RT Units
  addRtUnit: (input: Omit<RtUnit, 'id' | 'updatedAt'>) => RtUnit;
  updateRtUnit: (id: string, patch: Partial<Omit<RtUnit, 'id'>>) => void;
  deleteRtUnit: (id: string) => void;

  // Officers
  addOfficer: (input: Omit<OfficerMember, 'id' | 'updatedAt'>) => void;
  updateOfficer: (id: string, patch: Partial<Omit<OfficerMember, 'id'>>) => void;
  deleteOfficer: (id: string) => void;
  toggleOfficerStatus: (id: string, status: PublishStatus) => void;

  // Finances
  addFinance: (input: Omit<FinanceEntry, 'id' | 'updatedAt'>) => void;
  updateFinance: (id: string, patch: Partial<Omit<FinanceEntry, 'id'>>) => void;
  deleteFinance: (id: string) => void;
  toggleFinanceStatus: (id: string, status: PublishStatus) => void;

  // Citizen Activities
  addActivity: (input: Omit<CitizenActivity, 'id' | 'likes' | 'updatedAt'>) => void;
  updateActivity: (id: string, patch: Partial<Omit<CitizenActivity, 'id'>>) => void;
  deleteActivity: (id: string) => void;
  toggleActivityStatus: (id: string, status: PublishStatus) => void;
  likeActivity: (id: string) => void;

  // Announcements
  addAnnouncement: (input: Omit<RwAnnouncement, 'id' | 'updatedAt'>) => void;
  updateAnnouncement: (id: string, patch: Partial<Omit<RwAnnouncement, 'id'>>) => void;
  deleteAnnouncement: (id: string) => void;
  toggleAnnouncementStatus: (id: string, status: PublishStatus) => void;
  toggleAnnouncementPin: (id: string) => void;

  // Residents
  addResident: (input: Omit<ResidentRecord, 'id' | 'updatedAt'>, inviteCode?: string) => void;
  updateResident: (id: string, patch: Partial<Omit<ResidentRecord, 'id'>>) => void;
  deleteResident: (id: string) => void;
  setResidentStatus: (id: string, status: ResidentVerificationStatus) => void;

  // Invite Links
  addInviteLink: (input: Omit<InviteLink, 'id' | 'usedCount' | 'createdAt'>) => void;
  toggleInviteLink: (id: string, active: boolean) => void;
  deleteInviteLink: (id: string) => void;

  // Dues & Arrears
  addDuesBill: (input: Omit<DuesBill, 'id' | 'updatedAt'>) => void;
  generateDuesForRt: (rtId: string, title: string, period: string, amount: number, dueDate: string) => number;
  updateDuesBill: (id: string, patch: Partial<Omit<DuesBill, 'id'>>) => void;
  deleteDuesBill: (id: string) => void;
  markDuesStatus: (id: string, status: DuesStatus, method?: DuesBill['paymentMethod'], note?: string) => void;

  // Digital Letters
  submitLetterRequest: (input: Omit<DigitalLetter, 'id' | 'letterNumber' | 'status' | 'verificationCode' | 'createdAt' | 'updatedAt'>) => DigitalLetter;
  approveLetterByRt: (id: string, approverName: string) => void;
  approveLetterByRw: (id: string, approverName: string) => void;
  rejectLetter: (id: string, reason: string) => void;
  deleteLetter: (id: string) => void;

  // Emergency SOS
  triggerSos: (input: Omit<SosAlert, 'id' | 'status' | 'createdAt' | 'updatedAt'>) => SosAlert;
  updateSosStatus: (id: string, status: SosStatus, handledBy?: string) => void;
  deleteSos: (id: string) => void;

  // Phase 2: Document Archive
  addDocument: (input: Omit<DocumentArchive, 'id' | 'updatedAt'>) => void;
  updateDocument: (id: string, patch: Partial<Omit<DocumentArchive, 'id'>>) => void;
  deleteDocument: (id: string) => void;

  // Phase 2: Patrol Schedules & Attendance
  addPatrol: (input: Omit<PatrolSchedule, 'id' | 'updatedAt'>) => void;
  updatePatrol: (id: string, patch: Partial<Omit<PatrolSchedule, 'id'>>) => void;
  deletePatrol: (id: string) => void;

  // Phase 2: Inventory & Asset Loans
  addInventoryItem: (input: Omit<InventoryItem, 'id' | 'updatedAt'>) => void;
  updateInventoryItem: (id: string, patch: Partial<Omit<InventoryItem, 'id'>>) => void;
  deleteInventoryItem: (id: string) => void;
  submitAssetLoan: (input: Omit<AssetLoan, 'id' | 'status' | 'updatedAt'>) => void;
  updateAssetLoanStatus: (id: string, status: LoanStatus) => void;
  deleteAssetLoan: (id: string) => void;

  // Phase 2: Citizen Reports / Forum
  submitCitizenReport: (input: Omit<CitizenReport, 'id' | 'status' | 'votes' | 'createdAt' | 'updatedAt'>) => void;
  respondCitizenReport: (id: string, status: ReportStatus, response: string, respondedBy: string) => void;
  voteCitizenReport: (id: string) => void;
  deleteCitizenReport: (id: string) => void;

  // Backup / Reset
  exportJson: () => string;
  importJson: (jsonText: string) => { ok: boolean; message: string };
  resetToSeed: () => void;
}

const RwPortalContext = createContext<RwPortalContextType | undefined>(undefined);

export const useRwPortal = () => {
  const ctx = useContext(RwPortalContext);
  if (!ctx) throw new Error('useRwPortal must be used within RwPortalProvider');
  return ctx;
};

export const RwPortalProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { toast } = useToast();
  const [data, setData] = useState<RwPortalData>(loadInitialData);
  const [session, setSession] = useState<RwAdminSession | null>(loadInitialSession);
  const [supabaseTablesReady, setSupabaseTablesReady] = useState(false);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const isLiveSupabaseAdmin = session?.authProvider === 'supabase' && supabaseTablesReady;
  const dataSource: DataSourceMode = isLiveSupabaseAdmin ? 'supabase' : 'local';

  const reportDbError = useCallback(
    (action: string, error: { message: string } | null) => {
      if (!error) return;
      toast({
        title: `Gagal sinkron ke Supabase (${action})`,
        description: error.message,
        variant: 'destructive',
      });
    },
    [toast],
  );

  const refreshFromSupabase = useCallback(async (forceIncludePrivate?: boolean) => {
    setIsSyncing(true);
    try {
      const includePrivate =
        forceIncludePrivate !== undefined
          ? forceIncludePrivate
          : session?.authProvider === 'supabase';
      const remote = await fetchAllRwFromSupabase(includePrivate);
      if (!remote) return;

      // Always keep UI populated: for Supabase admins always reflect live rows;
      // for public visitors switch to live rows as soon as Supabase has published content.
      if (includePrivate || remote.hasPublishedContent) {
        setData((prev) => ({
          ...prev,
          rtUnits: remote.rtUnits.length > 0 ? remote.rtUnits : prev.rtUnits,
          officers: remote.officers,
          finances: remote.finances,
          activities: remote.activities,
          announcements: remote.announcements,
          inviteLinks: remote.inviteLinks.length > 0 ? remote.inviteLinks : prev.inviteLinks,
          ...(remote.documents ? { documents: remote.documents } : {}),
          ...(remote.patrolSchedules ? { patrolSchedules: remote.patrolSchedules } : {}),
          ...(remote.inventoryItems ? { inventoryItems: remote.inventoryItems } : {}),
          ...(remote.citizenReports ? { citizenReports: remote.citizenReports } : {}),
          ...(includePrivate
            ? {
                residents: remote.residents,
                duesBills: remote.duesBills,
                letters: remote.letters,
                sosAlerts: remote.sosAlerts,
                ...(remote.assetLoans ? { assetLoans: remote.assetLoans } : {}),
              }
            : {}),
          lastUpdatedAt: new Date().toISOString(),
        }));
      } else if (remote.inviteLinks.length > 0 || remote.rtUnits.length > 0) {
        setData((prev) => ({
          ...prev,
          rtUnits: remote.rtUnits.length > 0 ? remote.rtUnits : prev.rtUnits,
          inviteLinks: remote.inviteLinks.length > 0 ? remote.inviteLinks : prev.inviteLinks,
        }));
      }
    } finally {
      setIsSyncing(false);
    }
  }, [session?.authProvider]);

  // Initial check: Supabase table readiness + restore active Auth session + public live fetch
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const ready = await checkRwSupabaseTablesReady();
        if (!active) return;
        setSupabaseTablesReady(ready);
        if (!ready) return;

        const restored = await getActiveSupabaseSession();
        if (!active) return;
        if (restored) {
          setSession(restored);
          await refreshFromSupabase(true);
        } else {
          setSession((prev) => (prev?.authProvider === 'supabase' ? null : prev));
          await refreshFromSupabase(false);
        }
      } finally {
        if (active) setIsAuthReady(true);
      }
    })();
    return () => {
      active = false;
    };
    // Run once on mount to avoid re-fetching when setSession updates authProvider
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist local mirror (used in local mode & as offline cache)
  useEffect(() => {
    if (isLiveSupabaseAdmin) return;
    try {
      localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota errors
    }
  }, [data, isLiveSupabaseAdmin]);

  useEffect(() => {
    try {
      if (session) sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
      else sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, [session]);

  const mutateData = useCallback((updater: (prev: RwPortalData) => RwPortalData) => {
    const now = new Date().toISOString();
    setData((prev) => ({ ...updater(prev), lastUpdatedAt: now }));
  }, []);

  const loginAsRw = useCallback((displayName = 'Pengurus RW 10') => {
    setSession({
      role: 'rw_admin',
      rtId: null,
      displayName: displayName.trim() || 'Pengurus RW 10',
      authProvider: 'local',
      loggedInAt: new Date().toISOString(),
    });
  }, []);

  const loginAsRt = useCallback(
    (rtId: string, displayName?: string) => {
      const unit = data.rtUnits.find((rt) => rt.id === rtId);
      if (!unit) return false;
      setSession({
        role: 'rt_admin',
        rtId: unit.id,
        displayName: (displayName && displayName.trim()) || `Pengurus ${unit.code}`,
        authProvider: 'local',
        loggedInAt: new Date().toISOString(),
      });
      return true;
    },
    [data.rtUnits],
  );

  const loginWithSupabase = useCallback(async (email: string, password: string) => {
    const res = await signInRwWithSupabase(email, password);
    if (res.ok && res.session) {
      setSession(res.session);
      setSupabaseTablesReady(true);
      await refreshFromSupabase(true);
    }
    return res;
  }, [refreshFromSupabase]);

  const logout = useCallback(() => {
    if (session?.authProvider === 'supabase') {
      void signOutRwFromSupabase();
    }
    setSession(null);
    setData(loadInitialData());
  }, [session?.authProvider]);

  const canManageScope = useCallback(
    (scope: ScopeId) => {
      if (!session) return false;
      if (session.role === 'rw_admin') return true;
      return session.role === 'rt_admin' && session.rtId === scope;
    },
    [session],
  );

  const seedSupabaseFromInitial = useCallback(async () => {
    if (!isLiveSupabaseAdmin || session?.role !== 'rw_admin') {
      return { ok: false, message: 'Login sebagai Admin RW via Supabase Auth terlebih dahulu.' };
    }
    setIsSyncing(true);
    const res = await rwDb.seedAllToSupabase(RW_SEED_DATA);
    setIsSyncing(false);
    if (res.ok) await refreshFromSupabase(true);
    return res;
  }, [isLiveSupabaseAdmin, session?.role, refreshFromSupabase]);

  // RW Profile
  const updateRwProfile = useCallback(
    (patch: Partial<Pick<RwPortalData, 'rwName' | 'rwPeriod' | 'rwDescription'>>) => {
      mutateData((prev) => ({ ...prev, ...patch }));
    },
    [mutateData],
  );

  // RT Units
  const addRtUnit = useCallback(
    (input: Omit<RtUnit, 'id' | 'updatedAt'>): RtUnit => {
      const slug = input.code.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const baseId = slug || makeId('rt');
      const exists = data.rtUnits.some((rt) => rt.id === baseId);
      const safeUnit: RtUnit = {
        ...input,
        id: exists ? makeId('rt') : baseId,
        updatedAt: new Date().toISOString(),
      };
      mutateData((prev) => ({ ...prev, rtUnits: [...prev.rtUnits, safeUnit] }));
      if (isLiveSupabaseAdmin) {
        void rwDb.upsertUnit(safeUnit).then((err) => reportDbError('tambah RT', err));
      }
      return safeUnit;
    },
    [data.rtUnits, mutateData, isLiveSupabaseAdmin, reportDbError],
  );

  const updateRtUnit = useCallback(
    (id: string, patch: Partial<Omit<RtUnit, 'id'>>) => {
      const now = new Date().toISOString();
      const current = data.rtUnits.find((rt) => rt.id === id);
      const updated = current ? { ...current, ...patch, updatedAt: now } : null;
      mutateData((prev) => ({
        ...prev,
        rtUnits: prev.rtUnits.map((rt) => (rt.id === id ? { ...rt, ...patch, updatedAt: now } : rt)),
      }));
      if (isLiveSupabaseAdmin && updated) {
        void rwDb.upsertUnit(updated).then((err) => reportDbError('update RT', err));
      }
    },
    [data.rtUnits, mutateData, isLiveSupabaseAdmin, reportDbError],
  );

  const deleteRtUnit = useCallback(
    (id: string) => {
      mutateData((prev) => ({ ...prev, rtUnits: prev.rtUnits.filter((rt) => rt.id !== id) }));
      if (isLiveSupabaseAdmin) {
        void rwDb.deleteUnit(id).then((err) => reportDbError('hapus RT', err));
      }
    },
    [mutateData, isLiveSupabaseAdmin, reportDbError],
  );

  // Officers
  const addOfficer = useCallback(
    (input: Omit<OfficerMember, 'id' | 'updatedAt'>) => {
      if (isLiveSupabaseAdmin) {
        void rwDb.insertOfficer(input).then(({ row, error }) => {
          if (error) return reportDbError('tambah pengurus', error);
          if (row) mutateData((prev) => ({ ...prev, officers: [...prev.officers, row] }));
        });
        return;
      }
      const entry: OfficerMember = { ...input, id: makeId('off'), updatedAt: new Date().toISOString() };
      mutateData((prev) => ({ ...prev, officers: [...prev.officers, entry] }));
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  const updateOfficer = useCallback(
    (id: string, patch: Partial<Omit<OfficerMember, 'id'>>) => {
      const now = new Date().toISOString();
      mutateData((prev) => ({
        ...prev,
        officers: prev.officers.map((o) => (o.id === id ? { ...o, ...patch, updatedAt: now } : o)),
      }));
      if (isLiveSupabaseAdmin) {
        void rwDb.updateOfficer(id, patch).then((err) => reportDbError('update pengurus', err));
      }
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  const deleteOfficer = useCallback(
    (id: string) => {
      mutateData((prev) => ({ ...prev, officers: prev.officers.filter((o) => o.id !== id) }));
      if (isLiveSupabaseAdmin) {
        void rwDb.deleteOfficer(id).then((err) => reportDbError('hapus pengurus', err));
      }
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );
  const toggleOfficerStatus = useCallback(
    (id: string, status: PublishStatus) => updateOfficer(id, { status }),
    [updateOfficer],
  );

  // Finances
  const addFinance = useCallback(
    (input: Omit<FinanceEntry, 'id' | 'updatedAt'>) => {
      if (isLiveSupabaseAdmin) {
        void rwDb.insertFinance(input).then(({ row, error }) => {
          if (error) return reportDbError('tambah transaksi', error);
          if (row) mutateData((prev) => ({ ...prev, finances: [row, ...prev.finances] }));
        });
        return;
      }
      const entry: FinanceEntry = { ...input, id: makeId('fin'), updatedAt: new Date().toISOString() };
      mutateData((prev) => ({ ...prev, finances: [entry, ...prev.finances] }));
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  const updateFinance = useCallback(
    (id: string, patch: Partial<Omit<FinanceEntry, 'id'>>) => {
      const now = new Date().toISOString();
      mutateData((prev) => ({
        ...prev,
        finances: prev.finances.map((f) => (f.id === id ? { ...f, ...patch, updatedAt: now } : f)),
      }));
      if (isLiveSupabaseAdmin) {
        void rwDb.updateFinance(id, patch).then((err) => reportDbError('update transaksi', err));
      }
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  const deleteFinance = useCallback(
    (id: string) => {
      mutateData((prev) => ({ ...prev, finances: prev.finances.filter((f) => f.id !== id) }));
      if (isLiveSupabaseAdmin) {
        void rwDb.deleteFinance(id).then((err) => reportDbError('hapus transaksi', err));
      }
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );
  const toggleFinanceStatus = useCallback(
    (id: string, status: PublishStatus) => updateFinance(id, { status }),
    [updateFinance],
  );

  // Activities
  const addActivity = useCallback(
    (input: Omit<CitizenActivity, 'id' | 'likes' | 'updatedAt'>) => {
      if (isLiveSupabaseAdmin) {
        void rwDb.insertActivity(input).then(({ row, error }) => {
          if (error) return reportDbError('tambah aktivitas', error);
          if (row) mutateData((prev) => ({ ...prev, activities: [row, ...prev.activities] }));
        });
        return;
      }
      const entry: CitizenActivity = { ...input, id: makeId('act'), likes: 0, updatedAt: new Date().toISOString() };
      mutateData((prev) => ({ ...prev, activities: [entry, ...prev.activities] }));
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  const updateActivity = useCallback(
    (id: string, patch: Partial<Omit<CitizenActivity, 'id'>>) => {
      const now = new Date().toISOString();
      mutateData((prev) => ({
        ...prev,
        activities: prev.activities.map((a) => (a.id === id ? { ...a, ...patch, updatedAt: now } : a)),
      }));
      if (isLiveSupabaseAdmin) {
        void rwDb.updateActivity(id, patch).then((err) => reportDbError('update aktivitas', err));
      }
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  const deleteActivity = useCallback(
    (id: string) => {
      mutateData((prev) => ({ ...prev, activities: prev.activities.filter((a) => a.id !== id) }));
      if (isLiveSupabaseAdmin) {
        void rwDb.deleteActivity(id).then((err) => reportDbError('hapus aktivitas', err));
      }
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );
  const toggleActivityStatus = useCallback(
    (id: string, status: PublishStatus) => updateActivity(id, { status }),
    [updateActivity],
  );
  const likeActivity = useCallback(
    (id: string) => {
      mutateData((prev) => ({
        ...prev,
        activities: prev.activities.map((a) => (a.id === id ? { ...a, likes: a.likes + 1 } : a)),
      }));
    },
    [mutateData],
  );

  // Announcements
  const addAnnouncement = useCallback(
    (input: Omit<RwAnnouncement, 'id' | 'updatedAt'>) => {
      if (isLiveSupabaseAdmin) {
        void rwDb.insertAnnouncement(input).then(({ row, error }) => {
          if (error) return reportDbError('tambah pengumuman', error);
          if (row) mutateData((prev) => ({ ...prev, announcements: [row, ...prev.announcements] }));
        });
        return;
      }
      const entry: RwAnnouncement = { ...input, id: makeId('ann'), updatedAt: new Date().toISOString() };
      mutateData((prev) => ({ ...prev, announcements: [entry, ...prev.announcements] }));
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  const updateAnnouncement = useCallback(
    (id: string, patch: Partial<Omit<RwAnnouncement, 'id'>>) => {
      const now = new Date().toISOString();
      mutateData((prev) => ({
        ...prev,
        announcements: prev.announcements.map((a) => (a.id === id ? { ...a, ...patch, updatedAt: now } : a)),
      }));
      if (isLiveSupabaseAdmin) {
        void rwDb.updateAnnouncement(id, patch).then((err) => reportDbError('update pengumuman', err));
      }
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  const deleteAnnouncement = useCallback(
    (id: string) => {
      mutateData((prev) => ({ ...prev, announcements: prev.announcements.filter((a) => a.id !== id) }));
      if (isLiveSupabaseAdmin) {
        void rwDb.deleteAnnouncement(id).then((err) => reportDbError('hapus pengumuman', err));
      }
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );
  const toggleAnnouncementStatus = useCallback(
    (id: string, status: PublishStatus) => updateAnnouncement(id, { status }),
    [updateAnnouncement],
  );
  const toggleAnnouncementPin = useCallback(
    (id: string) => {
      const target = data.announcements.find((a) => a.id === id);
      if (!target) return;
      const nextPin = !target.pinned;
      const now = new Date().toISOString();
      mutateData((prev) => ({
        ...prev,
        announcements: prev.announcements.map((a) =>
          a.id === id ? { ...a, pinned: nextPin, updatedAt: now } : a,
        ),
      }));
      if (isLiveSupabaseAdmin) {
        void rwDb.updateAnnouncement(id, { pinned: nextPin }).then((err) => reportDbError('pin pengumuman', err));
      }
    },
    [data.announcements, isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  // Residents
  const addResident = useCallback(
    (input: Omit<ResidentRecord, 'id' | 'updatedAt'>, inviteCode?: string) => {
      if (supabaseTablesReady && input.status === 'pending' && !isLiveSupabaseAdmin) {
        // Public registration via invite link -> anon INSERT allowed by RLS (no SELECT)
        void rwDb.insertResident(input, false).then(({ error }) => reportDbError('daftar warga', error));
      } else if (isLiveSupabaseAdmin) {
        void rwDb.insertResident(input, true).then(({ row, error }) => {
          if (error) return reportDbError('tambah warga', error);
          if (row) mutateData((prev) => ({ ...prev, residents: [row, ...prev.residents] }));
        });
        return;
      }

      const entry: ResidentRecord = { ...input, id: makeId('res'), updatedAt: new Date().toISOString() };
      mutateData((prev) => ({
        ...prev,
        residents: [entry, ...prev.residents],
        inviteLinks: inviteCode
          ? prev.inviteLinks.map((inv) =>
              inv.code.toUpperCase() === inviteCode.trim().toUpperCase()
                ? { ...inv, usedCount: inv.usedCount + 1 }
                : inv,
            )
          : prev.inviteLinks,
      }));
    },
    [supabaseTablesReady, isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  const updateResident = useCallback(
    (id: string, patch: Partial<Omit<ResidentRecord, 'id'>>) => {
      const now = new Date().toISOString();
      mutateData((prev) => ({
        ...prev,
        residents: prev.residents.map((r) => (r.id === id ? { ...r, ...patch, updatedAt: now } : r)),
      }));
      if (isLiveSupabaseAdmin) {
        void rwDb.updateResident(id, patch).then((err) => reportDbError('update warga', err));
      }
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  const deleteResident = useCallback(
    (id: string) => {
      mutateData((prev) => ({ ...prev, residents: prev.residents.filter((r) => r.id !== id) }));
      if (isLiveSupabaseAdmin) {
        void rwDb.deleteResident(id).then((err) => reportDbError('hapus warga', err));
      }
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );
  const setResidentStatus = useCallback(
    (id: string, status: ResidentVerificationStatus) => updateResident(id, { status }),
    [updateResident],
  );

  // Invite Links
  const addInviteLink = useCallback(
    (input: Omit<InviteLink, 'id' | 'usedCount' | 'createdAt'>) => {
      if (isLiveSupabaseAdmin) {
        void rwDb.insertInvite(input).then(({ row, error }) => {
          if (error) return reportDbError('buat link undangan', error);
          if (row) mutateData((prev) => ({ ...prev, inviteLinks: [row, ...prev.inviteLinks] }));
        });
        return;
      }
      const entry: InviteLink = { ...input, id: makeId('inv'), usedCount: 0, createdAt: new Date().toISOString() };
      mutateData((prev) => ({ ...prev, inviteLinks: [entry, ...prev.inviteLinks] }));
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  const toggleInviteLink = useCallback(
    (id: string, active: boolean) => {
      mutateData((prev) => ({
        ...prev,
        inviteLinks: prev.inviteLinks.map((inv) => (inv.id === id ? { ...inv, active } : inv)),
      }));
      if (isLiveSupabaseAdmin) {
        void rwDb.updateInvite(id, active).then((err) => reportDbError('update undangan', err));
      }
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  const deleteInviteLink = useCallback(
    (id: string) => {
      mutateData((prev) => ({ ...prev, inviteLinks: prev.inviteLinks.filter((inv) => inv.id !== id) }));
      if (isLiveSupabaseAdmin) {
        void rwDb.deleteInvite(id).then((err) => reportDbError('hapus undangan', err));
      }
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  // Dues & Arrears
  const addDuesBill = useCallback(
    (input: Omit<DuesBill, 'id' | 'updatedAt'>) => {
      if (isLiveSupabaseAdmin) {
        void rwDb.insertDues(input).then(({ row, error }) => {
          if (error) return reportDbError('tambah iuran', error);
          if (row) mutateData((prev) => ({ ...prev, duesBills: [row, ...prev.duesBills] }));
        });
        return;
      }
      const entry: DuesBill = { ...input, id: makeId('due'), updatedAt: new Date().toISOString() };
      mutateData((prev) => ({ ...prev, duesBills: [entry, ...prev.duesBills] }));
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  const generateDuesForRt = useCallback(
    (rtId: string, title: string, period: string, amount: number, dueDate: string): number => {
      let createdCount = 0;
      const now = new Date().toISOString();
      const verifiedResidents = data.residents.filter((r) => r.rtId === rtId && r.status === 'verified');
      const toCreate = verifiedResidents
        .filter(
          (r) =>
            !data.duesBills.some(
              (b) => b.rtId === rtId && b.residentId === r.id && b.period === period && b.title === title,
            ),
        )
        .map((r) => ({
          rtId,
          residentId: r.id,
          familyName: `Keluarga ${r.headOfFamily}`,
          period,
          title,
          amount,
          dueDate,
          status: 'belum_bayar' as DuesStatus,
        }));

      createdCount = toCreate.length;
      if (isLiveSupabaseAdmin) {
        for (const item of toCreate) {
          void rwDb.insertDues(item).then(({ row, error }) => {
            if (error) return reportDbError('generate iuran', error);
            if (row) mutateData((prev) => ({ ...prev, duesBills: [row, ...prev.duesBills] }));
          });
        }
        return createdCount;
      }

      const newBills: DuesBill[] = toCreate.map((item) => ({
        ...item,
        id: makeId('due'),
        updatedAt: now,
      }));
      mutateData((prev) => ({ ...prev, duesBills: [...newBills, ...prev.duesBills] }));
      return createdCount;
    },
    [data.residents, data.duesBills, isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  const updateDuesBill = useCallback(
    (id: string, patch: Partial<Omit<DuesBill, 'id'>>) => {
      const now = new Date().toISOString();
      mutateData((prev) => ({
        ...prev,
        duesBills: prev.duesBills.map((d) => (d.id === id ? { ...d, ...patch, updatedAt: now } : d)),
      }));
      if (isLiveSupabaseAdmin) {
        void rwDb.updateDues(id, patch).then((err) => reportDbError('update iuran', err));
      }
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  const deleteDuesBill = useCallback(
    (id: string) => {
      mutateData((prev) => ({ ...prev, duesBills: prev.duesBills.filter((d) => d.id !== id) }));
      if (isLiveSupabaseAdmin) {
        void rwDb.deleteDues(id).then((err) => reportDbError('hapus iuran', err));
      }
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  const markDuesStatus = useCallback(
    (id: string, status: DuesStatus, method?: DuesBill['paymentMethod'], note?: string) => {
      updateDuesBill(id, {
        status,
        paymentMethod: method,
        paidAt: status === 'lunas' ? new Date().toISOString().slice(0, 10) : undefined,
        referenceNote: note,
      });
    },
    [updateDuesBill],
  );

  // Digital Letters
  const submitLetterRequest = useCallback(
    (
      input: Omit<
        DigitalLetter,
        'id' | 'letterNumber' | 'status' | 'verificationCode' | 'createdAt' | 'updatedAt'
      >,
    ): DigitalLetter => {
      const now = new Date().toISOString();
      const entry: DigitalLetter = {
        ...input,
        id: makeId('let'),
        letterNumber: '',
        status: 'menunggu_rt',
        verificationCode: generateVerificationCode(input.rtId),
        createdAt: now,
        updatedAt: now,
      };
      mutateData((prev) => ({ ...prev, letters: [entry, ...prev.letters] }));
      if (supabaseTablesReady) {
        void rwDb.insertLetter(entry, isLiveSupabaseAdmin).then(({ row, error }) => {
          if (error) return reportDbError('ajukan surat', error);
          if (row) {
            mutateData((prev) => ({
              ...prev,
              letters: prev.letters.map((l) => (l.id === entry.id ? row : l)),
            }));
          }
        });
      }
      return entry;
    },
    [supabaseTablesReady, isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  const approveLetterByRt = useCallback(
    (id: string, approverName: string) => {
      const now = new Date().toISOString();
      mutateData((prev) => ({
        ...prev,
        letters: prev.letters.map((l) =>
          l.id === id
            ? { ...l, status: 'menunggu_rw', rtApprovedBy: approverName, rtApprovedAt: now, rejectionReason: undefined, updatedAt: now }
            : l,
        ),
      }));
      if (isLiveSupabaseAdmin) {
        void rwDb
          .updateLetter(id, {
            status: 'menunggu_rw',
            rt_approved_by: approverName,
            rt_approved_at: now,
            rejection_reason: null,
          })
          .then((err) => reportDbError('setujui surat RT', err));
      }
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  const approveLetterByRw = useCallback(
    (id: string, approverName: string) => {
      const now = new Date().toISOString();
      const year = now.slice(0, 4);
      const monthRoman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][new Date().getMonth()];
      const target = data.letters.find((l) => l.id === id);
      if (!target) return;

      const completedCount = data.letters.filter((l) => l.status === 'selesai').length + 1;
      const rtCode = target.rtId.toUpperCase().replace(/[^A-Z0-9]/g, '');
      const seq = String(completedCount).padStart(3, '0');
      const assignedNumber = target.letterNumber || `${seq}/SP/${rtCode}-RW10/${monthRoman}/${year}`;

      mutateData((prev) => ({
        ...prev,
        letters: prev.letters.map((l) =>
          l.id === id
            ? {
                ...l,
                status: 'selesai',
                letterNumber: assignedNumber,
                rwApprovedBy: approverName,
                rwApprovedAt: now,
                rejectionReason: undefined,
                updatedAt: now,
              }
            : l,
        ),
      }));

      if (isLiveSupabaseAdmin) {
        void rwDb
          .updateLetter(id, {
            status: 'selesai',
            letter_number: assignedNumber,
            rw_approved_by: approverName,
            rw_approved_at: now,
            rejection_reason: null,
          })
          .then((err) => reportDbError('sahkan surat RW', err));
      }
    },
    [data.letters, isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  const rejectLetter = useCallback(
    (id: string, reason: string) => {
      const now = new Date().toISOString();
      mutateData((prev) => ({
        ...prev,
        letters: prev.letters.map((l) =>
          l.id === id ? { ...l, status: 'ditolak', rejectionReason: reason, updatedAt: now } : l,
        ),
      }));
      if (isLiveSupabaseAdmin) {
        void rwDb
          .updateLetter(id, { status: 'ditolak', rejection_reason: reason })
          .then((err) => reportDbError('tolak surat', err));
      }
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  const deleteLetter = useCallback(
    (id: string) => {
      mutateData((prev) => ({ ...prev, letters: prev.letters.filter((l) => l.id !== id) }));
      if (isLiveSupabaseAdmin) {
        void rwDb.deleteLetter(id).then((err) => reportDbError('hapus surat', err));
      }
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  // SOS Alerts
  const triggerSos = useCallback(
    (input: Omit<SosAlert, 'id' | 'status' | 'createdAt' | 'updatedAt'>): SosAlert => {
      const now = new Date().toISOString();
      const entry: SosAlert = { ...input, id: makeId('sos'), status: 'aktif', createdAt: now, updatedAt: now };
      mutateData((prev) => ({ ...prev, sosAlerts: [entry, ...prev.sosAlerts] }));
      if (supabaseTablesReady) {
        void rwDb.insertSos(entry, isLiveSupabaseAdmin).then(({ row, error }) => {
          if (error) return reportDbError('kirim SOS', error);
          if (row) {
            mutateData((prev) => ({
              ...prev,
              sosAlerts: prev.sosAlerts.map((s) => (s.id === entry.id ? row : s)),
            }));
          }
        });
      }
      return entry;
    },
    [supabaseTablesReady, isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  const updateSosStatus = useCallback(
    (id: string, status: SosStatus, handledBy?: string) => {
      const now = new Date().toISOString();
      mutateData((prev) => ({
        ...prev,
        sosAlerts: prev.sosAlerts.map((s) =>
          s.id === id ? { ...s, status, handledBy: handledBy || s.handledBy, handledAt: now, updatedAt: now } : s,
        ),
      }));
      if (isLiveSupabaseAdmin) {
        void rwDb.updateSos(id, status, handledBy).then((err) => reportDbError('update SOS', err));
      }
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  const deleteSos = useCallback(
    (id: string) => {
      mutateData((prev) => ({ ...prev, sosAlerts: prev.sosAlerts.filter((s) => s.id !== id) }));
      if (isLiveSupabaseAdmin) {
        void rwDb.deleteSos(id).then((err) => reportDbError('hapus SOS', err));
      }
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  // Phase 2: Document Archive
  const addDocument = useCallback(
    (input: Omit<DocumentArchive, 'id' | 'updatedAt'>) => {
      if (isLiveSupabaseAdmin) {
        void rwDb.insertDocument(input).then(({ row, error }) => {
          if (error) return reportDbError('tambah arsip', error);
          if (row) mutateData((prev) => ({ ...prev, documents: [row, ...prev.documents] }));
        });
        return;
      }
      const entry: DocumentArchive = { ...input, id: makeId('doc'), updatedAt: new Date().toISOString() };
      mutateData((prev) => ({ ...prev, documents: [entry, ...prev.documents] }));
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );
  const updateDocument = useCallback(
    (id: string, patch: Partial<Omit<DocumentArchive, 'id'>>) => {
      const now = new Date().toISOString();
      mutateData((prev) => ({
        ...prev,
        documents: prev.documents.map((d) => (d.id === id ? { ...d, ...patch, updatedAt: now } : d)),
      }));
      if (isLiveSupabaseAdmin) {
        void rwDb.updateDocument(id, patch).then((err) => reportDbError('update arsip', err));
      }
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );
  const deleteDocument = useCallback(
    (id: string) => {
      mutateData((prev) => ({ ...prev, documents: prev.documents.filter((d) => d.id !== id) }));
      if (isLiveSupabaseAdmin) {
        void rwDb.deleteDocument(id).then((err) => reportDbError('hapus arsip', err));
      }
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  // Phase 2: Patrol Schedules
  const addPatrol = useCallback(
    (input: Omit<PatrolSchedule, 'id' | 'updatedAt'>) => {
      if (isLiveSupabaseAdmin) {
        void rwDb.insertPatrol(input).then(({ row, error }) => {
          if (error) return reportDbError('tambah jadwal ronda', error);
          if (row) mutateData((prev) => ({ ...prev, patrolSchedules: [row, ...prev.patrolSchedules] }));
        });
        return;
      }
      const entry: PatrolSchedule = { ...input, id: makeId('pat'), updatedAt: new Date().toISOString() };
      mutateData((prev) => ({ ...prev, patrolSchedules: [entry, ...prev.patrolSchedules] }));
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );
  const updatePatrol = useCallback(
    (id: string, patch: Partial<Omit<PatrolSchedule, 'id'>>) => {
      const now = new Date().toISOString();
      mutateData((prev) => ({
        ...prev,
        patrolSchedules: prev.patrolSchedules.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: now } : p)),
      }));
      if (isLiveSupabaseAdmin) {
        void rwDb.updatePatrol(id, patch).then((err) => reportDbError('update jadwal ronda', err));
      }
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );
  const deletePatrol = useCallback(
    (id: string) => {
      mutateData((prev) => ({ ...prev, patrolSchedules: prev.patrolSchedules.filter((p) => p.id !== id) }));
      if (isLiveSupabaseAdmin) {
        void rwDb.deletePatrol(id).then((err) => reportDbError('hapus jadwal ronda', err));
      }
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  // Phase 2: Inventory & Asset Loans
  const addInventoryItem = useCallback(
    (input: Omit<InventoryItem, 'id' | 'updatedAt'>) => {
      if (isLiveSupabaseAdmin) {
        void rwDb.insertInventory(input).then(({ row, error }) => {
          if (error) return reportDbError('tambah inventaris', error);
          if (row) mutateData((prev) => ({ ...prev, inventoryItems: [...prev.inventoryItems, row] }));
        });
        return;
      }
      const entry: InventoryItem = { ...input, id: makeId('ast'), updatedAt: new Date().toISOString() };
      mutateData((prev) => ({ ...prev, inventoryItems: [...prev.inventoryItems, entry] }));
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );
  const updateInventoryItem = useCallback(
    (id: string, patch: Partial<Omit<InventoryItem, 'id'>>) => {
      const now = new Date().toISOString();
      mutateData((prev) => ({
        ...prev,
        inventoryItems: prev.inventoryItems.map((i) => (i.id === id ? { ...i, ...patch, updatedAt: now } : i)),
      }));
      if (isLiveSupabaseAdmin) {
        void rwDb.updateInventory(id, patch).then((err) => reportDbError('update inventaris', err));
      }
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );
  const deleteInventoryItem = useCallback(
    (id: string) => {
      mutateData((prev) => ({ ...prev, inventoryItems: prev.inventoryItems.filter((i) => i.id !== id) }));
      if (isLiveSupabaseAdmin) {
        void rwDb.deleteInventory(id).then((err) => reportDbError('hapus inventaris', err));
      }
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  const submitAssetLoan = useCallback(
    (input: Omit<AssetLoan, 'id' | 'status' | 'updatedAt'>) => {
      const payload = { ...input, status: 'menunggu' as LoanStatus };
      const entry: AssetLoan = { ...payload, id: makeId('loan'), updatedAt: new Date().toISOString() };
      mutateData((prev) => ({ ...prev, assetLoans: [entry, ...prev.assetLoans] }));
      if (supabaseTablesReady) {
        void rwDb.insertLoan(payload, isLiveSupabaseAdmin).then(({ row, error }) => {
          if (error && isLiveSupabaseAdmin) reportDbError('pinjam aset', error);
          if (row) {
            mutateData((prev) => ({
              ...prev,
              assetLoans: prev.assetLoans.map((l) => (l.id === entry.id ? row : l)),
            }));
          }
        });
      }
    },
    [supabaseTablesReady, isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  const updateAssetLoanStatus = useCallback(
    (id: string, status: LoanStatus) => {
      const loan = data.assetLoans.find((l) => l.id === id);
      if (!loan) return;
      const now = new Date().toISOString();
      const asset = data.inventoryItems.find((i) => i.id === loan.assetId);
      let nextAvailable: number | undefined;
      if (asset) {
        if (loan.status !== 'dipinjam' && status === 'dipinjam') {
          nextAvailable = Math.max(0, asset.availableQty - loan.quantity);
        } else if (loan.status === 'dipinjam' && (status === 'dikembalikan' || status === 'ditolak')) {
          nextAvailable = Math.min(asset.totalQty, asset.availableQty + loan.quantity);
        }
      }
      mutateData((prev) => ({
        ...prev,
        assetLoans: prev.assetLoans.map((l) => (l.id === id ? { ...l, status, updatedAt: now } : l)),
        inventoryItems:
          nextAvailable !== undefined && asset
            ? prev.inventoryItems.map((i) =>
                i.id === asset.id ? { ...i, availableQty: nextAvailable!, updatedAt: now } : i,
              )
            : prev.inventoryItems,
      }));
      if (isLiveSupabaseAdmin) {
        void rwDb.updateLoan(id, status).then((err) => reportDbError('update pinjaman', err));
        if (nextAvailable !== undefined && asset) {
          void rwDb.updateInventory(asset.id, { availableQty: nextAvailable });
        }
      }
    },
    [data.assetLoans, data.inventoryItems, isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  const deleteAssetLoan = useCallback(
    (id: string) => {
      mutateData((prev) => ({ ...prev, assetLoans: prev.assetLoans.filter((l) => l.id !== id) }));
      if (isLiveSupabaseAdmin) {
        void rwDb.deleteLoan(id).then((err) => reportDbError('hapus pinjaman', err));
      }
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  // Phase 2: Citizen Reports / Forum
  const submitCitizenReport = useCallback(
    (input: Omit<CitizenReport, 'id' | 'status' | 'votes' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const entry: CitizenReport = {
        ...input,
        id: makeId('rep'),
        status: 'baru',
        votes: 1,
        createdAt: now,
        updatedAt: now,
      };
      mutateData((prev) => ({ ...prev, citizenReports: [entry, ...prev.citizenReports] }));
      if (supabaseTablesReady) {
        void rwDb.insertReport(entry, isLiveSupabaseAdmin).then(({ row, error }) => {
          if (error && isLiveSupabaseAdmin) reportDbError('kirim pengaduan', error);
          if (row) {
            mutateData((prev) => ({
              ...prev,
              citizenReports: prev.citizenReports.map((r) => (r.id === entry.id ? row : r)),
            }));
          }
        });
      }
    },
    [supabaseTablesReady, isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  const respondCitizenReport = useCallback(
    (id: string, status: ReportStatus, response: string, respondedBy: string) => {
      const now = new Date().toISOString();
      const patch = { status, response, respondedBy, respondedAt: now };
      mutateData((prev) => ({
        ...prev,
        citizenReports: prev.citizenReports.map((r) => (r.id === id ? { ...r, ...patch, updatedAt: now } : r)),
      }));
      if (isLiveSupabaseAdmin) {
        void rwDb.updateReport(id, patch).then((err) => reportDbError('tanggapi pengaduan', err));
      }
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  const voteCitizenReport = useCallback(
    (id: string) => {
      mutateData((prev) => ({
        ...prev,
        citizenReports: prev.citizenReports.map((r) => (r.id === id ? { ...r, votes: r.votes + 1 } : r)),
      }));
    },
    [mutateData],
  );

  const deleteCitizenReport = useCallback(
    (id: string) => {
      mutateData((prev) => ({ ...prev, citizenReports: prev.citizenReports.filter((r) => r.id !== id) }));
      if (isLiveSupabaseAdmin) {
        void rwDb.deleteReport(id).then((err) => reportDbError('hapus pengaduan', err));
      }
    },
    [isLiveSupabaseAdmin, mutateData, reportDbError],
  );

  // Export / Import / Reset
  const exportJson = useCallback(() => JSON.stringify(data, null, 2), [data]);

  const importJson = useCallback((jsonText: string) => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<RwPortalData>;
      if (!parsed || !Array.isArray(parsed.rtUnits)) {
        return { ok: false, message: 'Format JSON tidak sesuai skema Portal RW 10.' };
      }
      setData({ ...normalizeData(parsed), lastUpdatedAt: new Date().toISOString() });
      return { ok: true, message: 'Data portal berhasil diimpor.' };
    } catch {
      return { ok: false, message: 'Gagal membaca file JSON. Pastikan format valid.' };
    }
  }, []);

  const resetToSeed = useCallback(() => {
    setData({ ...RW_SEED_DATA, lastUpdatedAt: new Date().toISOString() });
  }, []);

  const value = useMemo(
    () => ({
      data,
      session,
      supabaseTablesReady,
      isAuthReady,
      isSyncing,
      dataSource,
      loginAsRw,
      loginAsRt,
      loginWithSupabase,
      logout,
      canManageScope,
      refreshFromSupabase: () => refreshFromSupabase(),
      seedSupabaseFromInitial,
      updateRwProfile,
      addRtUnit,
      updateRtUnit,
      deleteRtUnit,
      addOfficer,
      updateOfficer,
      deleteOfficer,
      toggleOfficerStatus,
      addFinance,
      updateFinance,
      deleteFinance,
      toggleFinanceStatus,
      addActivity,
      updateActivity,
      deleteActivity,
      toggleActivityStatus,
      likeActivity,
      addAnnouncement,
      updateAnnouncement,
      deleteAnnouncement,
      toggleAnnouncementStatus,
      toggleAnnouncementPin,
      addResident,
      updateResident,
      deleteResident,
      setResidentStatus,
      addInviteLink,
      toggleInviteLink,
      deleteInviteLink,
      addDuesBill,
      generateDuesForRt,
      updateDuesBill,
      deleteDuesBill,
      markDuesStatus,
      submitLetterRequest,
      approveLetterByRt,
      approveLetterByRw,
      rejectLetter,
      deleteLetter,
      triggerSos,
      updateSosStatus,
      deleteSos,
      addDocument,
      updateDocument,
      deleteDocument,
      addPatrol,
      updatePatrol,
      deletePatrol,
      addInventoryItem,
      updateInventoryItem,
      deleteInventoryItem,
      submitAssetLoan,
      updateAssetLoanStatus,
      deleteAssetLoan,
      submitCitizenReport,
      respondCitizenReport,
      voteCitizenReport,
      deleteCitizenReport,
      exportJson,
      importJson,
      resetToSeed,
    }),
    [
      data,
      session,
      supabaseTablesReady,
      isAuthReady,
      isSyncing,
      dataSource,
      loginAsRw,
      loginAsRt,
      loginWithSupabase,
      logout,
      canManageScope,
      refreshFromSupabase,
      seedSupabaseFromInitial,
      updateRwProfile,
      addRtUnit,
      updateRtUnit,
      deleteRtUnit,
      addOfficer,
      updateOfficer,
      deleteOfficer,
      toggleOfficerStatus,
      addFinance,
      updateFinance,
      deleteFinance,
      toggleFinanceStatus,
      addActivity,
      updateActivity,
      deleteActivity,
      toggleActivityStatus,
      likeActivity,
      addAnnouncement,
      updateAnnouncement,
      deleteAnnouncement,
      toggleAnnouncementStatus,
      toggleAnnouncementPin,
      addResident,
      updateResident,
      deleteResident,
      setResidentStatus,
      addInviteLink,
      toggleInviteLink,
      deleteInviteLink,
      addDuesBill,
      generateDuesForRt,
      updateDuesBill,
      deleteDuesBill,
      markDuesStatus,
      submitLetterRequest,
      approveLetterByRt,
      approveLetterByRw,
      rejectLetter,
      deleteLetter,
      triggerSos,
      updateSosStatus,
      deleteSos,
      addDocument,
      updateDocument,
      deleteDocument,
      addPatrol,
      updatePatrol,
      deletePatrol,
      addInventoryItem,
      updateInventoryItem,
      deleteInventoryItem,
      submitAssetLoan,
      updateAssetLoanStatus,
      deleteAssetLoan,
      submitCitizenReport,
      respondCitizenReport,
      voteCitizenReport,
      deleteCitizenReport,
      exportJson,
      importJson,
      resetToSeed,
    ],
  );

  return <RwPortalContext.Provider value={value}>{children}</RwPortalContext.Provider>;
};
