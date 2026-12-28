import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from 'react';
import {
  CitizenActivity,
  DataSourceMode,
  DigitalLetter,
  DuesBill,
  DuesStatus,
  FinanceEntry,
  InviteLink,
  OfficerMember,
  PublishStatus,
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
  signInRwWithSupabase,
  signOutRwFromSupabase,
} from '@/lib/rwSupabaseService';

const DATA_STORAGE_KEY = 'klampisan_rw_portal_data_v1';
const SESSION_STORAGE_KEY = 'klampisan_rw_portal_session_v1';

function normalizeData(parsed: Partial<RwPortalData>): RwPortalData {
  return {
    rwName: parsed.rwName || RW_SEED_DATA.rwName,
    rwPeriod: parsed.rwPeriod || RW_SEED_DATA.rwPeriod,
    rwDescription: parsed.rwDescription || RW_SEED_DATA.rwDescription,
    rtUnits: Array.isArray(parsed.rtUnits) ? parsed.rtUnits : RW_SEED_DATA.rtUnits,
    officers: Array.isArray(parsed.officers) ? parsed.officers : RW_SEED_DATA.officers,
    finances: Array.isArray(parsed.finances) ? parsed.finances : RW_SEED_DATA.finances,
    activities: Array.isArray(parsed.activities) ? parsed.activities : RW_SEED_DATA.activities,
    announcements: Array.isArray(parsed.announcements)
      ? parsed.announcements
      : RW_SEED_DATA.announcements,
    residents: Array.isArray(parsed.residents) ? parsed.residents : RW_SEED_DATA.residents,
    duesBills: Array.isArray(parsed.duesBills) ? parsed.duesBills : RW_SEED_DATA.duesBills,
    letters: Array.isArray(parsed.letters) ? parsed.letters : RW_SEED_DATA.letters,
    sosAlerts: Array.isArray(parsed.sosAlerts) ? parsed.sosAlerts : RW_SEED_DATA.sosAlerts,
    inviteLinks: Array.isArray(parsed.inviteLinks) ? parsed.inviteLinks : RW_SEED_DATA.inviteLinks,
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
  dataSource: DataSourceMode;

  loginAsRw: (displayName?: string) => void;
  loginAsRt: (rtId: string, displayName?: string) => boolean;
  loginWithSupabase: (email: string, password: string) => Promise<{ ok: boolean; session?: RwAdminSession; message?: string }>;
  logout: () => void;
  canManageScope: (scope: ScopeId) => boolean;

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

  // Residents (Data Warga & KK)
  addResident: (input: Omit<ResidentRecord, 'id' | 'updatedAt'>, inviteCode?: string) => void;
  updateResident: (id: string, patch: Partial<Omit<ResidentRecord, 'id'>>) => void;
  deleteResident: (id: string) => void;
  setResidentStatus: (id: string, status: ResidentVerificationStatus) => void;

  // Invite Links
  addInviteLink: (input: Omit<InviteLink, 'id' | 'usedCount' | 'createdAt'>) => void;
  toggleInviteLink: (id: string, active: boolean) => void;
  deleteInviteLink: (id: string) => void;

  // Dues & Arrears (Iuran & Tunggakan)
  addDuesBill: (input: Omit<DuesBill, 'id' | 'updatedAt'>) => void;
  generateDuesForRt: (rtId: string, title: string, period: string, amount: number, dueDate: string) => number;
  updateDuesBill: (id: string, patch: Partial<Omit<DuesBill, 'id'>>) => void;
  deleteDuesBill: (id: string) => void;
  markDuesStatus: (id: string, status: DuesStatus, method?: DuesBill['paymentMethod'], note?: string) => void;

  // Digital Letters (Surat Digital Berjenjang RT -> RW)
  submitLetterRequest: (input: Omit<DigitalLetter, 'id' | 'letterNumber' | 'status' | 'verificationCode' | 'createdAt' | 'updatedAt'>) => DigitalLetter;
  approveLetterByRt: (id: string, approverName: string) => void;
  approveLetterByRw: (id: string, approverName: string) => void;
  rejectLetter: (id: string, reason: string) => void;
  deleteLetter: (id: string) => void;

  // Emergency SOS
  triggerSos: (input: Omit<SosAlert, 'id' | 'status' | 'createdAt' | 'updatedAt'>) => SosAlert;
  updateSosStatus: (id: string, status: SosStatus, handledBy?: string) => void;
  deleteSos: (id: string) => void;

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
  const [data, setData] = useState<RwPortalData>(loadInitialData);
  const [session, setSession] = useState<RwAdminSession | null>(loadInitialSession);
  const [supabaseTablesReady, setSupabaseTablesReady] = useState(false);

  useEffect(() => {
    let active = true;
    checkRwSupabaseTablesReady().then((ready) => {
      if (active) setSupabaseTablesReady(ready);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota errors
    }
  }, [data]);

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
    setData((prev) => ({
      ...updater(prev),
      lastUpdatedAt: now,
    }));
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
    }
    return res;
  }, []);

  const logout = useCallback(() => {
    if (session?.authProvider === 'supabase') {
      void signOutRwFromSupabase();
    }
    setSession(null);
  }, [session?.authProvider]);

  const canManageScope = useCallback(
    (scope: ScopeId) => {
      if (!session) return false;
      if (session.role === 'rw_admin') return true;
      return session.role === 'rt_admin' && session.rtId === scope;
    },
    [session],
  );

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
      const slug = input.code
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const unit: RtUnit = {
        ...input,
        id: slug || makeId('rt'),
        updatedAt: new Date().toISOString(),
      };
      mutateData((prev) => {
        const exists = prev.rtUnits.some((rt) => rt.id === unit.id);
        const safeUnit = exists ? { ...unit, id: makeId('rt') } : unit;
        return {
          ...prev,
          rtUnits: [...prev.rtUnits, safeUnit],
        };
      });
      return unit;
    },
    [mutateData],
  );

  const updateRtUnit = useCallback(
    (id: string, patch: Partial<Omit<RtUnit, 'id'>>) => {
      const now = new Date().toISOString();
      mutateData((prev) => ({
        ...prev,
        rtUnits: prev.rtUnits.map((rt) => (rt.id === id ? { ...rt, ...patch, updatedAt: now } : rt)),
      }));
    },
    [mutateData],
  );

  const deleteRtUnit = useCallback(
    (id: string) => {
      mutateData((prev) => ({ ...prev, rtUnits: prev.rtUnits.filter((rt) => rt.id !== id) }));
    },
    [mutateData],
  );

  // Officers
  const addOfficer = useCallback(
    (input: Omit<OfficerMember, 'id' | 'updatedAt'>) => {
      const entry: OfficerMember = { ...input, id: makeId('off'), updatedAt: new Date().toISOString() };
      mutateData((prev) => ({ ...prev, officers: [...prev.officers, entry] }));
    },
    [mutateData],
  );
  const updateOfficer = useCallback(
    (id: string, patch: Partial<Omit<OfficerMember, 'id'>>) => {
      const now = new Date().toISOString();
      mutateData((prev) => ({
        ...prev,
        officers: prev.officers.map((o) => (o.id === id ? { ...o, ...patch, updatedAt: now } : o)),
      }));
    },
    [mutateData],
  );
  const deleteOfficer = useCallback(
    (id: string) => mutateData((prev) => ({ ...prev, officers: prev.officers.filter((o) => o.id !== id) })),
    [mutateData],
  );
  const toggleOfficerStatus = useCallback(
    (id: string, status: PublishStatus) => updateOfficer(id, { status }),
    [updateOfficer],
  );

  // Finances
  const addFinance = useCallback(
    (input: Omit<FinanceEntry, 'id' | 'updatedAt'>) => {
      const entry: FinanceEntry = { ...input, id: makeId('fin'), updatedAt: new Date().toISOString() };
      mutateData((prev) => ({ ...prev, finances: [entry, ...prev.finances] }));
    },
    [mutateData],
  );
  const updateFinance = useCallback(
    (id: string, patch: Partial<Omit<FinanceEntry, 'id'>>) => {
      const now = new Date().toISOString();
      mutateData((prev) => ({
        ...prev,
        finances: prev.finances.map((f) => (f.id === id ? { ...f, ...patch, updatedAt: now } : f)),
      }));
    },
    [mutateData],
  );
  const deleteFinance = useCallback(
    (id: string) => mutateData((prev) => ({ ...prev, finances: prev.finances.filter((f) => f.id !== id) })),
    [mutateData],
  );
  const toggleFinanceStatus = useCallback(
    (id: string, status: PublishStatus) => updateFinance(id, { status }),
    [updateFinance],
  );

  // Activities
  const addActivity = useCallback(
    (input: Omit<CitizenActivity, 'id' | 'likes' | 'updatedAt'>) => {
      const entry: CitizenActivity = {
        ...input,
        id: makeId('act'),
        likes: 0,
        updatedAt: new Date().toISOString(),
      };
      mutateData((prev) => ({ ...prev, activities: [entry, ...prev.activities] }));
    },
    [mutateData],
  );
  const updateActivity = useCallback(
    (id: string, patch: Partial<Omit<CitizenActivity, 'id'>>) => {
      const now = new Date().toISOString();
      mutateData((prev) => ({
        ...prev,
        activities: prev.activities.map((a) => (a.id === id ? { ...a, ...patch, updatedAt: now } : a)),
      }));
    },
    [mutateData],
  );
  const deleteActivity = useCallback(
    (id: string) => mutateData((prev) => ({ ...prev, activities: prev.activities.filter((a) => a.id !== id) })),
    [mutateData],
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
      const entry: RwAnnouncement = { ...input, id: makeId('ann'), updatedAt: new Date().toISOString() };
      mutateData((prev) => ({ ...prev, announcements: [entry, ...prev.announcements] }));
    },
    [mutateData],
  );
  const updateAnnouncement = useCallback(
    (id: string, patch: Partial<Omit<RwAnnouncement, 'id'>>) => {
      const now = new Date().toISOString();
      mutateData((prev) => ({
        ...prev,
        announcements: prev.announcements.map((a) => (a.id === id ? { ...a, ...patch, updatedAt: now } : a)),
      }));
    },
    [mutateData],
  );
  const deleteAnnouncement = useCallback(
    (id: string) =>
      mutateData((prev) => ({ ...prev, announcements: prev.announcements.filter((a) => a.id !== id) })),
    [mutateData],
  );
  const toggleAnnouncementStatus = useCallback(
    (id: string, status: PublishStatus) => updateAnnouncement(id, { status }),
    [updateAnnouncement],
  );
  const toggleAnnouncementPin = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      mutateData((prev) => ({
        ...prev,
        announcements: prev.announcements.map((a) =>
          a.id === id ? { ...a, pinned: !a.pinned, updatedAt: now } : a,
        ),
      }));
    },
    [mutateData],
  );

  // Residents
  const addResident = useCallback(
    (input: Omit<ResidentRecord, 'id' | 'updatedAt'>, inviteCode?: string) => {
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
    [mutateData],
  );
  const updateResident = useCallback(
    (id: string, patch: Partial<Omit<ResidentRecord, 'id'>>) => {
      const now = new Date().toISOString();
      mutateData((prev) => ({
        ...prev,
        residents: prev.residents.map((r) => (r.id === id ? { ...r, ...patch, updatedAt: now } : r)),
      }));
    },
    [mutateData],
  );
  const deleteResident = useCallback(
    (id: string) => mutateData((prev) => ({ ...prev, residents: prev.residents.filter((r) => r.id !== id) })),
    [mutateData],
  );
  const setResidentStatus = useCallback(
    (id: string, status: ResidentVerificationStatus) => updateResident(id, { status }),
    [updateResident],
  );

  // Invite Links
  const addInviteLink = useCallback(
    (input: Omit<InviteLink, 'id' | 'usedCount' | 'createdAt'>) => {
      const entry: InviteLink = {
        ...input,
        id: makeId('inv'),
        usedCount: 0,
        createdAt: new Date().toISOString(),
      };
      mutateData((prev) => ({ ...prev, inviteLinks: [entry, ...prev.inviteLinks] }));
    },
    [mutateData],
  );
  const toggleInviteLink = useCallback(
    (id: string, active: boolean) => {
      mutateData((prev) => ({
        ...prev,
        inviteLinks: prev.inviteLinks.map((inv) => (inv.id === id ? { ...inv, active } : inv)),
      }));
    },
    [mutateData],
  );
  const deleteInviteLink = useCallback(
    (id: string) =>
      mutateData((prev) => ({ ...prev, inviteLinks: prev.inviteLinks.filter((inv) => inv.id !== id) })),
    [mutateData],
  );

  // Dues & Arrears
  const addDuesBill = useCallback(
    (input: Omit<DuesBill, 'id' | 'updatedAt'>) => {
      const entry: DuesBill = { ...input, id: makeId('due'), updatedAt: new Date().toISOString() };
      mutateData((prev) => ({ ...prev, duesBills: [entry, ...prev.duesBills] }));
    },
    [mutateData],
  );
  const generateDuesForRt = useCallback(
    (rtId: string, title: string, period: string, amount: number, dueDate: string): number => {
      let createdCount = 0;
      const now = new Date().toISOString();
      mutateData((prev) => {
        const verifiedResidents = prev.residents.filter((r) => r.rtId === rtId && r.status === 'verified');
        const newBills: DuesBill[] = [];
        for (const r of verifiedResidents) {
          const exists = prev.duesBills.some(
            (b) => b.rtId === rtId && b.residentId === r.id && b.period === period && b.title === title,
          );
          if (!exists) {
            newBills.push({
              id: makeId('due'),
              rtId,
              residentId: r.id,
              familyName: `Keluarga ${r.headOfFamily}`,
              period,
              title,
              amount,
              dueDate,
              status: 'belum_bayar',
              updatedAt: now,
            });
          }
        }
        createdCount = newBills.length;
        return { ...prev, duesBills: [...newBills, ...prev.duesBills] };
      });
      return createdCount;
    },
    [mutateData],
  );
  const updateDuesBill = useCallback(
    (id: string, patch: Partial<Omit<DuesBill, 'id'>>) => {
      const now = new Date().toISOString();
      mutateData((prev) => ({
        ...prev,
        duesBills: prev.duesBills.map((d) => (d.id === id ? { ...d, ...patch, updatedAt: now } : d)),
      }));
    },
    [mutateData],
  );
  const deleteDuesBill = useCallback(
    (id: string) => mutateData((prev) => ({ ...prev, duesBills: prev.duesBills.filter((d) => d.id !== id) })),
    [mutateData],
  );
  const markDuesStatus = useCallback(
    (id: string, status: DuesStatus, method?: DuesBill['paymentMethod'], note?: string) => {
      const now = new Date().toISOString();
      updateDuesBill(id, {
        status,
        paymentMethod: method,
        paidAt: status === 'lunas' ? now.slice(0, 10) : undefined,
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
      return entry;
    },
    [mutateData],
  );
  const approveLetterByRt = useCallback(
    (id: string, approverName: string) => {
      const now = new Date().toISOString();
      mutateData((prev) => ({
        ...prev,
        letters: prev.letters.map((l) =>
          l.id === id
            ? {
                ...l,
                status: 'menunggu_rw',
                rtApprovedBy: approverName,
                rtApprovedAt: now,
                rejectionReason: undefined,
                updatedAt: now,
              }
            : l,
        ),
      }));
    },
    [mutateData],
  );
  const approveLetterByRw = useCallback(
    (id: string, approverName: string) => {
      const now = new Date().toISOString();
      const year = now.slice(0, 4);
      const monthRoman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][
        new Date().getMonth()
      ];
      mutateData((prev) => {
        const completedCount = prev.letters.filter((l) => l.status === 'selesai').length + 1;
        return {
          ...prev,
          letters: prev.letters.map((l) => {
            if (l.id !== id) return l;
            const rtCode = l.rtId.toUpperCase().replace(/[^A-Z0-9]/g, '');
            const seq = String(completedCount).padStart(3, '0');
            return {
              ...l,
              status: 'selesai',
              letterNumber: l.letterNumber || `${seq}/SP/${rtCode}-RW10/${monthRoman}/${year}`,
              rwApprovedBy: approverName,
              rwApprovedAt: now,
              rejectionReason: undefined,
              updatedAt: now,
            };
          }),
        };
      });
    },
    [mutateData],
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
    },
    [mutateData],
  );
  const deleteLetter = useCallback(
    (id: string) => mutateData((prev) => ({ ...prev, letters: prev.letters.filter((l) => l.id !== id) })),
    [mutateData],
  );

  // SOS Alerts
  const triggerSos = useCallback(
    (input: Omit<SosAlert, 'id' | 'status' | 'createdAt' | 'updatedAt'>): SosAlert => {
      const now = new Date().toISOString();
      const entry: SosAlert = {
        ...input,
        id: makeId('sos'),
        status: 'aktif',
        createdAt: now,
        updatedAt: now,
      };
      mutateData((prev) => ({ ...prev, sosAlerts: [entry, ...prev.sosAlerts] }));
      return entry;
    },
    [mutateData],
  );
  const updateSosStatus = useCallback(
    (id: string, status: SosStatus, handledBy?: string) => {
      const now = new Date().toISOString();
      mutateData((prev) => ({
        ...prev,
        sosAlerts: prev.sosAlerts.map((s) =>
          s.id === id
            ? { ...s, status, handledBy: handledBy || s.handledBy, handledAt: now, updatedAt: now }
            : s,
        ),
      }));
    },
    [mutateData],
  );
  const deleteSos = useCallback(
    (id: string) => mutateData((prev) => ({ ...prev, sosAlerts: prev.sosAlerts.filter((s) => s.id !== id) })),
    [mutateData],
  );

  // Export / Import / Reset
  const exportJson = useCallback(() => JSON.stringify(data, null, 2), [data]);

  const importJson = useCallback((jsonText: string) => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<RwPortalData>;
      if (!parsed || !Array.isArray(parsed.rtUnits)) {
        return { ok: false, message: 'Format JSON tidak sesuai skema Portal RW 10.' };
      }
      setData({
        ...normalizeData(parsed),
        lastUpdatedAt: new Date().toISOString(),
      });
      return { ok: true, message: 'Data portal berhasil diimpor.' };
    } catch {
      return { ok: false, message: 'Gagal membaca file JSON. Pastikan format valid.' };
    }
  }, []);

  const resetToSeed = useCallback(() => {
    setData({
      ...RW_SEED_DATA,
      lastUpdatedAt: new Date().toISOString(),
    });
  }, []);

  const dataSource: DataSourceMode =
    session?.authProvider === 'supabase' && supabaseTablesReady ? 'supabase' : 'local';

  const value = useMemo(
    () => ({
      data,
      session,
      supabaseTablesReady,
      dataSource,
      loginAsRw,
      loginAsRt,
      loginWithSupabase,
      logout,
      canManageScope,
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
      exportJson,
      importJson,
      resetToSeed,
    }),
    [
      data,
      session,
      supabaseTablesReady,
      dataSource,
      loginAsRw,
      loginAsRt,
      loginWithSupabase,
      logout,
      canManageScope,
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
      exportJson,
      importJson,
      resetToSeed,
    ],
  );

  return <RwPortalContext.Provider value={value}>{children}</RwPortalContext.Provider>;
};
