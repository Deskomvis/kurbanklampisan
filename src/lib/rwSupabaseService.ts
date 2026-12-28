import { supabase } from '@/integrations/supabase/client';
import {
  ActivityCategory,
  AdminRole,
  AnnouncementPriority,
  CitizenActivity,
  DigitalLetter,
  DuesBill,
  DuesStatus,
  FinanceEntry,
  FinanceType,
  InviteLink,
  LetterStatus,
  LetterType,
  OfficerMember,
  PublishStatus,
  ResidentRecord,
  ResidentVerificationStatus,
  RtUnit,
  RwAdminSession,
  RwAnnouncement,
  RwPortalData,
  SosAlert,
  SosCategory,
  SosStatus,
} from '@/types/rwPortal';

// Typed loose wrapper for the newly migrated rw_* tables
// (avoids touching auto-generated src/integrations/supabase/types.ts).
type AnyRow = Record<string, unknown>;
type QueryError = { message: string; code?: string } | null;
type QueryRes<T = AnyRow[]> = Promise<{ data: T | null; error: QueryError }>;

interface LooseBuilder {
  select: (cols?: string) => LooseBuilder;
  insert: (payload: AnyRow | AnyRow[]) => LooseBuilder;
  update: (payload: AnyRow) => LooseBuilder;
  upsert: (payload: AnyRow | AnyRow[], opts?: { onConflict?: string }) => LooseBuilder;
  delete: () => LooseBuilder;
  eq: (col: string, val: unknown) => LooseBuilder;
  order: (col: string, opts?: { ascending?: boolean }) => LooseBuilder;
  limit: (n: number) => QueryRes<AnyRow[]>;
  single: () => QueryRes<AnyRow>;
  maybeSingle: () => QueryRes<AnyRow>;
  then: QueryRes<AnyRow[]>['then'];
}

const sb = supabase as unknown as {
  from: (table: string) => LooseBuilder;
};

/* ─── Row Mappers (snake_case <-> camelCase) ─────────────── */

const mapUnit = (r: AnyRow): RtUnit => ({
  id: String(r.id),
  code: String(r.code),
  name: String(r.name),
  leaderName: String(r.leader_name || ''),
  contactPhone: String(r.contact_phone || ''),
  householdsCount: Number(r.households_count || 0),
  residentsCount: Number(r.residents_count || 0),
  description: String(r.description || ''),
  updatedAt: String(r.updated_at || new Date().toISOString()),
});

const mapOfficer = (r: AnyRow): OfficerMember => ({
  id: String(r.id),
  scope: String(r.scope),
  roleTitle: String(r.role_title),
  name: String(r.name),
  phone: String(r.phone || ''),
  period: String(r.period || '2024–2029'),
  order: Number(r.sort_order || 1),
  notes: r.notes ? String(r.notes) : undefined,
  status: (r.status === 'published' ? 'published' : 'draft') as PublishStatus,
  updatedAt: String(r.updated_at || new Date().toISOString()),
});

const mapFinance = (r: AnyRow): FinanceEntry => ({
  id: String(r.id),
  scope: String(r.scope),
  date: String(r.tx_date),
  type: (r.type === 'pengeluaran' ? 'pengeluaran' : 'pemasukan') as FinanceType,
  category: String(r.category || 'Lainnya'),
  description: String(r.description || ''),
  amount: Number(r.amount || 0),
  recordedBy: String(r.recorded_by || 'Bendahara'),
  status: (r.status === 'published' ? 'published' : 'draft') as PublishStatus,
  updatedAt: String(r.updated_at || new Date().toISOString()),
});

const mapActivity = (r: AnyRow): CitizenActivity => ({
  id: String(r.id),
  scope: String(r.scope),
  title: String(r.title),
  category: (r.category as ActivityCategory) || 'Kegiatan',
  date: String(r.activity_date),
  location: String(r.location || ''),
  author: String(r.author || ''),
  summary: String(r.summary || ''),
  imageUrl: r.image_url ? String(r.image_url) : undefined,
  link: r.link ? String(r.link) : undefined,
  likes: Number(r.likes || 0),
  status: (r.status === 'published' ? 'published' : 'draft') as PublishStatus,
  updatedAt: String(r.updated_at || new Date().toISOString()),
});

const mapAnnouncement = (r: AnyRow): RwAnnouncement => ({
  id: String(r.id),
  scope: String(r.scope),
  targetScope: String(r.target_scope || 'all'),
  number: String(r.letter_number || ''),
  title: String(r.title),
  date: String(r.published_date),
  priority: (r.priority as AnnouncementPriority) || 'Penting',
  excerpt: String(r.excerpt || ''),
  pinned: Boolean(r.pinned),
  status: (r.status === 'published' ? 'published' : 'draft') as PublishStatus,
  updatedAt: String(r.updated_at || new Date().toISOString()),
});

const mapResident = (r: AnyRow): ResidentRecord => ({
  id: String(r.id),
  rtId: String(r.rt_id),
  familyCardNo: String(r.family_card_no),
  headOfFamily: String(r.head_of_family),
  fullName: String(r.full_name),
  nikLast4: String(r.nik_last4 || ''),
  address: String(r.address || ''),
  phone: String(r.phone || ''),
  memberCount: Number(r.member_count || 1),
  status: (r.status === 'verified' ? 'verified' : 'pending') as ResidentVerificationStatus,
  notes: r.notes ? String(r.notes) : undefined,
  updatedAt: String(r.updated_at || new Date().toISOString()),
});

const mapDues = (r: AnyRow): DuesBill => ({
  id: String(r.id),
  rtId: String(r.rt_id),
  residentId: r.resident_id ? String(r.resident_id) : undefined,
  familyName: String(r.family_name),
  period: String(r.period),
  title: String(r.title),
  amount: Number(r.amount || 0),
  dueDate: String(r.due_date),
  status: (r.status as DuesStatus) || 'belum_bayar',
  paymentMethod: r.payment_method ? (r.payment_method as DuesBill['paymentMethod']) : undefined,
  paidAt: r.paid_at ? String(r.paid_at) : undefined,
  referenceNote: r.reference_note ? String(r.reference_note) : undefined,
  updatedAt: String(r.updated_at || new Date().toISOString()),
});

const mapLetter = (r: AnyRow): DigitalLetter => ({
  id: String(r.id),
  rtId: String(r.rt_id),
  letterNumber: String(r.letter_number || ''),
  letterType: r.letter_type as LetterType,
  applicantName: String(r.applicant_name),
  nikLast4: String(r.nik_last4 || ''),
  address: String(r.address || ''),
  phone: String(r.phone || ''),
  purpose: String(r.purpose),
  status: (r.status as LetterStatus) || 'menunggu_rt',
  rtApprovedBy: r.rt_approved_by ? String(r.rt_approved_by) : undefined,
  rtApprovedAt: r.rt_approved_at ? String(r.rt_approved_at) : undefined,
  rwApprovedBy: r.rw_approved_by ? String(r.rw_approved_by) : undefined,
  rwApprovedAt: r.rw_approved_at ? String(r.rw_approved_at) : undefined,
  rejectionReason: r.rejection_reason ? String(r.rejection_reason) : undefined,
  verificationCode: String(r.verification_code),
  createdAt: String(r.created_at || new Date().toISOString()),
  updatedAt: String(r.updated_at || new Date().toISOString()),
});

const mapSos = (r: AnyRow): SosAlert => ({
  id: String(r.id),
  rtId: String(r.rt_id),
  reporterName: String(r.reporter_name),
  reporterPhone: String(r.reporter_phone || ''),
  category: (r.category as SosCategory) || 'Keamanan',
  location: String(r.location),
  notes: String(r.notes || ''),
  status: (r.status as SosStatus) || 'aktif',
  handledBy: r.handled_by ? String(r.handled_by) : undefined,
  handledAt: r.handled_at ? String(r.handled_at) : undefined,
  createdAt: String(r.created_at || new Date().toISOString()),
  updatedAt: String(r.updated_at || new Date().toISOString()),
});

const mapInvite = (r: AnyRow): InviteLink => ({
  id: String(r.id),
  rtId: String(r.rt_id),
  code: String(r.code),
  label: String(r.label),
  active: Boolean(r.active),
  usedCount: Number(r.used_count || 0),
  createdAt: String(r.created_at || new Date().toISOString()),
});

/* ─── Auth & Health ───────────────────────────────────────── */

export interface SupabaseAuthResult {
  ok: boolean;
  session?: RwAdminSession;
  message?: string;
}

export async function checkRwSupabaseTablesReady(): Promise<boolean> {
  try {
    const { error } = await sb.from('rw_units').select('id').limit(1);
    return !error;
  } catch {
    return false;
  }
}

export async function resolveSupabaseRoleSession(userId: string, email?: string): Promise<SupabaseAuthResult> {
  const { data: roleRow, error: roleError } = await sb
    .from('rw_user_roles')
    .select('role, rt_id, display_name, is_verified')
    .eq('user_id', userId)
    .maybeSingle();

  if (roleError) {
    return {
      ok: false,
      message: 'Tabel rw_user_roles belum tersedia. Jalankan migrasi SQL terlebih dahulu.',
    };
  }
  if (!roleRow || !roleRow.is_verified) {
    return {
      ok: false,
      message: 'Akun Anda belum terdaftar atau belum diverifikasi di tabel rw_user_roles.',
    };
  }

  const rawRole = String(roleRow.role);
  const mappedRole: AdminRole = rawRole === 'rw_admin' ? 'rw_admin' : 'rt_admin';
  const rtId = mappedRole === 'rw_admin' ? null : (roleRow.rt_id as string | null);

  return {
    ok: true,
    session: {
      role: mappedRole,
      rtId,
      displayName: String(roleRow.display_name || email || 'Pengurus'),
      authProvider: 'supabase',
      email,
      loggedInAt: new Date().toISOString(),
    },
  };
}

export async function signInRwWithSupabase(email: string, password: string): Promise<SupabaseAuthResult> {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) {
      return { ok: false, message: error?.message || 'Email atau password tidak valid.' };
    }
    const resolved = await resolveSupabaseRoleSession(data.user.id, data.user.email);
    if (!resolved.ok) await supabase.auth.signOut();
    return resolved;
  } catch {
    return { ok: false, message: 'Tidak dapat terhubung ke layanan autentikasi Supabase.' };
  }
}

export async function getActiveSupabaseSession(): Promise<RwAdminSession | null> {
  try {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) return null;
    const resolved = await resolveSupabaseRoleSession(user.id, user.email);
    return resolved.ok ? resolved.session || null : null;
  } catch {
    return null;
  }
}

export async function signOutRwFromSupabase(): Promise<void> {
  try {
    await supabase.auth.signOut();
  } catch {
    // Ignore offline sign-out error
  }
}

/* ─── Fetch All Data ──────────────────────────────────────── */

export interface RemoteRwSnapshot {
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
  hasPublishedContent: boolean;
}

export async function fetchAllRwFromSupabase(includePrivate: boolean): Promise<RemoteRwSnapshot | null> {
  try {
    const [unitsRes, offRes, finRes, actRes, annRes, invRes] = await Promise.all([
      sb.from('rw_units').select('*').order('code', { ascending: true }),
      sb.from('rw_officers').select('*').order('sort_order', { ascending: true }),
      sb.from('rw_finances').select('*').order('tx_date', { ascending: false }),
      sb.from('rw_activities').select('*').order('activity_date', { ascending: false }),
      sb.from('rw_announcements').select('*').order('published_date', { ascending: false }),
      sb.from('rw_invite_links').select('*').order('created_at', { ascending: false }),
    ]);

    if (unitsRes.error || offRes.error || finRes.error || actRes.error || annRes.error) {
      return null;
    }

    let residents: ResidentRecord[] = [];
    let duesBills: DuesBill[] = [];
    let letters: DigitalLetter[] = [];
    let sosAlerts: SosAlert[] = [];

    if (includePrivate) {
      const [resQ, dueQ, letQ, sosQ] = await Promise.all([
        sb.from('rw_residents').select('*').order('updated_at', { ascending: false }),
        sb.from('rw_dues_bills').select('*').order('due_date', { ascending: false }),
        sb.from('rw_letters').select('*').order('updated_at', { ascending: false }),
        sb.from('rw_sos_alerts').select('*').order('created_at', { ascending: false }),
      ]);
      if (!resQ.error && resQ.data) residents = resQ.data.map(mapResident);
      if (!dueQ.error && dueQ.data) duesBills = dueQ.data.map(mapDues);
      if (!letQ.error && letQ.data) letters = letQ.data.map(mapLetter);
      if (!sosQ.error && sosQ.data) sosAlerts = sosQ.data.map(mapSos);
    }

    const officers = (offRes.data || []).map(mapOfficer);
    const finances = (finRes.data || []).map(mapFinance);
    const activities = (actRes.data || []).map(mapActivity);
    const announcements = (annRes.data || []).map(mapAnnouncement);

    return {
      rtUnits: (unitsRes.data || []).map(mapUnit),
      officers,
      finances,
      activities,
      announcements,
      residents,
      duesBills,
      letters,
      sosAlerts,
      inviteLinks: !invRes.error && invRes.data ? invRes.data.map(mapInvite) : [],
      hasPublishedContent:
        officers.length > 0 ||
        finances.length > 0 ||
        activities.length > 0 ||
        announcements.length > 0,
    };
  } catch {
    return null;
  }
}

/* ─── CRUD Helpers ────────────────────────────────────────── */

export const rwDb = {
  // RT Units
  async upsertUnit(unit: RtUnit): Promise<QueryError> {
    const { error } = await sb.from('rw_units').upsert({
      id: unit.id,
      code: unit.code,
      name: unit.name,
      leader_name: unit.leaderName,
      contact_phone: unit.contactPhone,
      households_count: unit.householdsCount,
      residents_count: unit.residentsCount,
      description: unit.description,
      updated_at: new Date().toISOString(),
    });
    return error;
  },
  async deleteUnit(id: string): Promise<QueryError> {
    const { error } = await sb.from('rw_units').delete().eq('id', id);
    return error;
  },

  // Officers
  async insertOfficer(input: Omit<OfficerMember, 'id' | 'updatedAt'>): Promise<{ row?: OfficerMember; error: QueryError }> {
    const { data, error } = await sb
      .from('rw_officers')
      .insert({
        scope: input.scope,
        role_title: input.roleTitle,
        name: input.name,
        phone: input.phone,
        period: input.period,
        sort_order: input.order,
        notes: input.notes ?? null,
        status: input.status,
      })
      .select('*')
      .single();
    return { row: data ? mapOfficer(data) : undefined, error };
  },
  async updateOfficer(id: string, patch: Partial<Omit<OfficerMember, 'id'>>): Promise<QueryError> {
    const payload: AnyRow = { updated_at: new Date().toISOString() };
    if (patch.scope !== undefined) payload.scope = patch.scope;
    if (patch.roleTitle !== undefined) payload.role_title = patch.roleTitle;
    if (patch.name !== undefined) payload.name = patch.name;
    if (patch.phone !== undefined) payload.phone = patch.phone;
    if (patch.period !== undefined) payload.period = patch.period;
    if (patch.order !== undefined) payload.sort_order = patch.order;
    if ('notes' in patch) payload.notes = patch.notes ?? null;
    if (patch.status !== undefined) payload.status = patch.status;
    const { error } = await sb.from('rw_officers').update(payload).eq('id', id);
    return error;
  },
  async deleteOfficer(id: string): Promise<QueryError> {
    const { error } = await sb.from('rw_officers').delete().eq('id', id);
    return error;
  },

  // Finances
  async insertFinance(input: Omit<FinanceEntry, 'id' | 'updatedAt'>): Promise<{ row?: FinanceEntry; error: QueryError }> {
    const { data, error } = await sb
      .from('rw_finances')
      .insert({
        scope: input.scope,
        tx_date: input.date,
        type: input.type,
        category: input.category,
        description: input.description,
        amount: input.amount,
        recorded_by: input.recordedBy,
        status: input.status,
      })
      .select('*')
      .single();
    return { row: data ? mapFinance(data) : undefined, error };
  },
  async updateFinance(id: string, patch: Partial<Omit<FinanceEntry, 'id'>>): Promise<QueryError> {
    const payload: AnyRow = { updated_at: new Date().toISOString() };
    if (patch.scope !== undefined) payload.scope = patch.scope;
    if (patch.date !== undefined) payload.tx_date = patch.date;
    if (patch.type !== undefined) payload.type = patch.type;
    if (patch.category !== undefined) payload.category = patch.category;
    if (patch.description !== undefined) payload.description = patch.description;
    if (patch.amount !== undefined) payload.amount = patch.amount;
    if (patch.recordedBy !== undefined) payload.recorded_by = patch.recordedBy;
    if (patch.status !== undefined) payload.status = patch.status;
    const { error } = await sb.from('rw_finances').update(payload).eq('id', id);
    return error;
  },
  async deleteFinance(id: string): Promise<QueryError> {
    const { error } = await sb.from('rw_finances').delete().eq('id', id);
    return error;
  },

  // Activities
  async insertActivity(input: Omit<CitizenActivity, 'id' | 'likes' | 'updatedAt'>): Promise<{ row?: CitizenActivity; error: QueryError }> {
    const { data, error } = await sb
      .from('rw_activities')
      .insert({
        scope: input.scope,
        title: input.title,
        category: input.category,
        activity_date: input.date,
        location: input.location,
        author: input.author,
        summary: input.summary,
        image_url: input.imageUrl ?? null,
        link: input.link ?? null,
        status: input.status,
      })
      .select('*')
      .single();
    return { row: data ? mapActivity(data) : undefined, error };
  },
  async updateActivity(id: string, patch: Partial<Omit<CitizenActivity, 'id'>>): Promise<QueryError> {
    const payload: AnyRow = { updated_at: new Date().toISOString() };
    if (patch.scope !== undefined) payload.scope = patch.scope;
    if (patch.title !== undefined) payload.title = patch.title;
    if (patch.category !== undefined) payload.category = patch.category;
    if (patch.date !== undefined) payload.activity_date = patch.date;
    if (patch.location !== undefined) payload.location = patch.location;
    if (patch.author !== undefined) payload.author = patch.author;
    if (patch.summary !== undefined) payload.summary = patch.summary;
    if ('imageUrl' in patch) payload.image_url = patch.imageUrl ?? null;
    if ('link' in patch) payload.link = patch.link ?? null;
    if (patch.likes !== undefined) payload.likes = patch.likes;
    if (patch.status !== undefined) payload.status = patch.status;
    const { error } = await sb.from('rw_activities').update(payload).eq('id', id);
    return error;
  },
  async deleteActivity(id: string): Promise<QueryError> {
    const { error } = await sb.from('rw_activities').delete().eq('id', id);
    return error;
  },

  // Announcements
  async insertAnnouncement(input: Omit<RwAnnouncement, 'id' | 'updatedAt'>): Promise<{ row?: RwAnnouncement; error: QueryError }> {
    const { data, error } = await sb
      .from('rw_announcements')
      .insert({
        scope: input.scope,
        target_scope: input.targetScope,
        letter_number: input.number,
        title: input.title,
        published_date: input.date,
        priority: input.priority,
        excerpt: input.excerpt,
        pinned: input.pinned,
        status: input.status,
      })
      .select('*')
      .single();
    return { row: data ? mapAnnouncement(data) : undefined, error };
  },
  async updateAnnouncement(id: string, patch: Partial<Omit<RwAnnouncement, 'id'>>): Promise<QueryError> {
    const payload: AnyRow = { updated_at: new Date().toISOString() };
    if (patch.scope !== undefined) payload.scope = patch.scope;
    if (patch.targetScope !== undefined) payload.target_scope = patch.targetScope;
    if (patch.number !== undefined) payload.letter_number = patch.number;
    if (patch.title !== undefined) payload.title = patch.title;
    if (patch.date !== undefined) payload.published_date = patch.date;
    if (patch.priority !== undefined) payload.priority = patch.priority;
    if (patch.excerpt !== undefined) payload.excerpt = patch.excerpt;
    if (patch.pinned !== undefined) payload.pinned = patch.pinned;
    if (patch.status !== undefined) payload.status = patch.status;
    const { error } = await sb.from('rw_announcements').update(payload).eq('id', id);
    return error;
  },
  async deleteAnnouncement(id: string): Promise<QueryError> {
    const { error } = await sb.from('rw_announcements').delete().eq('id', id);
    return error;
  },

  // Residents (public insert allowed only when status === 'pending')
  async insertResident(input: Omit<ResidentRecord, 'id' | 'updatedAt'>, selectBack: boolean): Promise<{ row?: ResidentRecord; error: QueryError }> {
    const payload = {
      rt_id: input.rtId,
      family_card_no: input.familyCardNo,
      head_of_family: input.headOfFamily,
      full_name: input.fullName,
      nik_last4: input.nikLast4,
      address: input.address,
      phone: input.phone,
      member_count: input.memberCount,
      status: input.status,
      notes: input.notes ?? null,
    };
    if (!selectBack) {
      const { error } = await sb.from('rw_residents').insert(payload);
      return { error };
    }
    const { data, error } = await sb.from('rw_residents').insert(payload).select('*').single();
    return { row: data ? mapResident(data) : undefined, error };
  },
  async updateResident(id: string, patch: Partial<Omit<ResidentRecord, 'id'>>): Promise<QueryError> {
    const payload: AnyRow = { updated_at: new Date().toISOString() };
    if (patch.rtId !== undefined) payload.rt_id = patch.rtId;
    if (patch.familyCardNo !== undefined) payload.family_card_no = patch.familyCardNo;
    if (patch.headOfFamily !== undefined) payload.head_of_family = patch.headOfFamily;
    if (patch.fullName !== undefined) payload.full_name = patch.fullName;
    if (patch.nikLast4 !== undefined) payload.nik_last4 = patch.nikLast4;
    if (patch.address !== undefined) payload.address = patch.address;
    if (patch.phone !== undefined) payload.phone = patch.phone;
    if (patch.memberCount !== undefined) payload.member_count = patch.memberCount;
    if (patch.status !== undefined) payload.status = patch.status;
    if ('notes' in patch) payload.notes = patch.notes ?? null;
    const { error } = await sb.from('rw_residents').update(payload).eq('id', id);
    return error;
  },
  async deleteResident(id: string): Promise<QueryError> {
    const { error } = await sb.from('rw_residents').delete().eq('id', id);
    return error;
  },

  // Invite Links
  async insertInvite(input: Omit<InviteLink, 'id' | 'usedCount' | 'createdAt'>): Promise<{ row?: InviteLink; error: QueryError }> {
    const { data, error } = await sb
      .from('rw_invite_links')
      .insert({ rt_id: input.rtId, code: input.code, label: input.label, active: input.active })
      .select('*')
      .single();
    return { row: data ? mapInvite(data) : undefined, error };
  },
  async updateInvite(id: string, active: boolean): Promise<QueryError> {
    const { error } = await sb.from('rw_invite_links').update({ active }).eq('id', id);
    return error;
  },
  async deleteInvite(id: string): Promise<QueryError> {
    const { error } = await sb.from('rw_invite_links').delete().eq('id', id);
    return error;
  },

  // Dues Bills
  async insertDues(input: Omit<DuesBill, 'id' | 'updatedAt'>): Promise<{ row?: DuesBill; error: QueryError }> {
    const { data, error } = await sb
      .from('rw_dues_bills')
      .insert({
        rt_id: input.rtId,
        resident_id: input.residentId ?? null,
        family_name: input.familyName,
        period: input.period,
        title: input.title,
        amount: input.amount,
        due_date: input.dueDate,
        status: input.status,
        payment_method: input.paymentMethod ?? null,
        paid_at: input.paidAt ?? null,
        reference_note: input.referenceNote ?? null,
      })
      .select('*')
      .single();
    return { row: data ? mapDues(data) : undefined, error };
  },
  async updateDues(id: string, patch: Partial<Omit<DuesBill, 'id'>>): Promise<QueryError> {
    const payload: AnyRow = { updated_at: new Date().toISOString() };
    if (patch.status !== undefined) payload.status = patch.status;
    if ('paymentMethod' in patch) payload.payment_method = patch.paymentMethod ?? null;
    if ('paidAt' in patch) payload.paid_at = patch.paidAt ?? null;
    if ('referenceNote' in patch) payload.reference_note = patch.referenceNote ?? null;
    if (patch.amount !== undefined) payload.amount = patch.amount;
    if (patch.dueDate !== undefined) payload.due_date = patch.dueDate;
    if (patch.title !== undefined) payload.title = patch.title;
    if (patch.period !== undefined) payload.period = patch.period;
    const { error } = await sb.from('rw_dues_bills').update(payload).eq('id', id);
    return error;
  },
  async deleteDues(id: string): Promise<QueryError> {
    const { error } = await sb.from('rw_dues_bills').delete().eq('id', id);
    return error;
  },

  // Letters (public insert allowed without selectBack)
  async insertLetter(entry: DigitalLetter, selectBack: boolean): Promise<{ row?: DigitalLetter; error: QueryError }> {
    const payload = {
      rt_id: entry.rtId,
      letter_number: entry.letterNumber,
      letter_type: entry.letterType,
      applicant_name: entry.applicantName,
      nik_last4: entry.nikLast4,
      address: entry.address,
      phone: entry.phone,
      purpose: entry.purpose,
      status: entry.status,
      verification_code: entry.verificationCode,
    };
    if (!selectBack) {
      const { error } = await sb.from('rw_letters').insert(payload);
      return { error };
    }
    const { data, error } = await sb.from('rw_letters').insert(payload).select('*').single();
    return { row: data ? mapLetter(data) : undefined, error };
  },
  async updateLetter(id: string, patch: AnyRow): Promise<QueryError> {
    const { error } = await sb.from('rw_letters').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', id);
    return error;
  },
  async deleteLetter(id: string): Promise<QueryError> {
    const { error } = await sb.from('rw_letters').delete().eq('id', id);
    return error;
  },

  // SOS (public insert allowed without selectBack)
  async insertSos(entry: SosAlert, selectBack: boolean): Promise<{ row?: SosAlert; error: QueryError }> {
    const payload = {
      rt_id: entry.rtId,
      reporter_name: entry.reporterName,
      reporter_phone: entry.reporterPhone,
      category: entry.category,
      location: entry.location,
      notes: entry.notes,
      status: entry.status,
    };
    if (!selectBack) {
      const { error } = await sb.from('rw_sos_alerts').insert(payload);
      return { error };
    }
    const { data, error } = await sb.from('rw_sos_alerts').insert(payload).select('*').single();
    return { row: data ? mapSos(data) : undefined, error };
  },
  async updateSos(id: string, status: SosStatus, handledBy?: string): Promise<QueryError> {
    const { error } = await sb
      .from('rw_sos_alerts')
      .update({
        status,
        handled_by: handledBy ?? null,
        handled_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);
    return error;
  },
  async deleteSos(id: string): Promise<QueryError> {
    const { error } = await sb.from('rw_sos_alerts').delete().eq('id', id);
    return error;
  },

  // Seed initial Klampisan data into live Supabase (RW admin only)
  async seedAllToSupabase(seed: RwPortalData): Promise<{ ok: boolean; message: string }> {
    try {
      for (const u of seed.rtUnits) {
        await this.upsertUnit(u);
      }

      const [offE, finE, actE, annE, resE, letE, sosE] = await Promise.all([
        sb.from('rw_officers').insert(
          seed.officers.map((o) => ({
            scope: o.scope,
            role_title: o.roleTitle,
            name: o.name,
            phone: o.phone,
            period: o.period,
            sort_order: o.order,
            notes: o.notes ?? null,
            status: o.status,
          })),
        ),
        sb.from('rw_finances').insert(
          seed.finances.map((f) => ({
            scope: f.scope,
            tx_date: f.date,
            type: f.type,
            category: f.category,
            description: f.description,
            amount: f.amount,
            recorded_by: f.recordedBy,
            status: f.status,
          })),
        ),
        sb.from('rw_activities').insert(
          seed.activities.map((a) => ({
            scope: a.scope,
            title: a.title,
            category: a.category,
            activity_date: a.date,
            location: a.location,
            author: a.author,
            summary: a.summary,
            image_url: a.imageUrl ?? null,
            link: a.link ?? null,
            likes: a.likes,
            status: a.status,
          })),
        ),
        sb.from('rw_announcements').insert(
          seed.announcements.map((a) => ({
            scope: a.scope,
            target_scope: a.targetScope,
            letter_number: a.number,
            title: a.title,
            published_date: a.date,
            priority: a.priority,
            excerpt: a.excerpt,
            pinned: a.pinned,
            status: a.status,
          })),
        ),
        sb.from('rw_residents').insert(
          seed.residents.map((r) => ({
            rt_id: r.rtId,
            family_card_no: r.familyCardNo,
            head_of_family: r.headOfFamily,
            full_name: r.fullName,
            nik_last4: r.nikLast4,
            address: r.address,
            phone: r.phone,
            member_count: r.memberCount,
            status: r.status,
            notes: r.notes ?? null,
          })),
        ),
        sb.from('rw_letters').upsert(
          seed.letters.map((l) => ({
            rt_id: l.rtId,
            letter_number: l.letterNumber,
            letter_type: l.letterType,
            applicant_name: l.applicantName,
            nik_last4: l.nikLast4,
            address: l.address,
            phone: l.phone,
            purpose: l.purpose,
            status: l.status,
            rt_approved_by: l.rtApprovedBy ?? null,
            rt_approved_at: l.rtApprovedAt ?? null,
            rw_approved_by: l.rwApprovedBy ?? null,
            rw_approved_at: l.rwApprovedAt ?? null,
            verification_code: l.verificationCode,
          })),
          { onConflict: 'verification_code' },
        ),
        sb.from('rw_sos_alerts').insert(
          seed.sosAlerts.map((s) => ({
            rt_id: s.rtId,
            reporter_name: s.reporterName,
            reporter_phone: s.reporterPhone,
            category: s.category,
            location: s.location,
            notes: s.notes,
            status: s.status,
            handled_by: s.handledBy ?? null,
            handled_at: s.handledAt ?? null,
          })),
        ),
      ]);

      const duesErr = await sb.from('rw_dues_bills').insert(
        seed.duesBills.map((d) => ({
          rt_id: d.rtId,
          family_name: d.familyName,
          period: d.period,
          title: d.title,
          amount: d.amount,
          due_date: d.dueDate,
          status: d.status,
          payment_method: d.paymentMethod ?? null,
          paid_at: d.paidAt ?? null,
          reference_note: d.referenceNote ?? null,
        })),
      );

      const firstErr =
        offE.error || finE.error || actE.error || annE.error || resE.error || letE.error || sosE.error || duesErr.error;
      if (firstErr) return { ok: false, message: firstErr.message };
      return { ok: true, message: 'Data awal Klampisan berhasil dimuat ke Supabase!' };
    } catch {
      return { ok: false, message: 'Gagal mengisi data awal ke Supabase.' };
    }
  },
};
