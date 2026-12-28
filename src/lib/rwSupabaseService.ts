import { supabase } from '@/integrations/supabase/client';
import { AdminRole, RwAdminSession } from '@/types/rwPortal';

// Helper type-safe access for RW tables that are added via supabase/migrations/20261228_rw_portal.sql
// (before supabase types regeneration is run against the active project)
const db = supabase as unknown as {
  from: (table: string) => {
    select: (cols: string) => {
      eq: (col: string, val: unknown) => {
        maybeSingle: () => Promise<{ data: Record<string, unknown> | null; error: { message: string; code?: string } | null }>;
      };
      limit: (n: number) => Promise<{ data: unknown[] | null; error: { message: string; code?: string } | null }>;
    };
  };
};

export interface SupabaseAuthResult {
  ok: boolean;
  session?: RwAdminSession;
  message?: string;
}

/**
 * Checks whether the RW Portal migration tables exist on the connected Supabase project.
 */
export async function checkRwSupabaseTablesReady(): Promise<boolean> {
  try {
    const { error } = await db.from('rw_units').select('id').limit(1);
    return !error;
  } catch {
    return false;
  }
}

/**
 * Signs in via Supabase Auth (Email/Password) and resolves role + rt_id from public.rw_user_roles.
 */
export async function signInRwWithSupabase(
  email: string,
  password: string,
): Promise<SupabaseAuthResult> {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) {
      return { ok: false, message: error?.message || 'Email atau password tidak valid.' };
    }

    const { data: roleRow, error: roleError } = await db
      .from('rw_user_roles')
      .select('role, rt_id, display_name, is_verified')
      .eq('user_id', data.user.id)
      .maybeSingle();

    if (roleError) {
      return {
        ok: false,
        message:
          'Login Supabase berhasil, namun tabel peran (rw_user_roles) belum tersedia. Jalankan migrasi SQL terlebih dahulu.',
      };
    }

    if (!roleRow || !roleRow.is_verified) {
      await supabase.auth.signOut();
      return {
        ok: false,
        message: 'Akun Anda belum diverifikasi sebagai pengurus RW/RT.',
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
        displayName: String(roleRow.display_name || data.user.email || 'Pengurus'),
        authProvider: 'supabase',
        email: data.user.email,
        loggedInAt: new Date().toISOString(),
      },
    };
  } catch {
    return { ok: false, message: 'Tidak dapat terhubung ke layanan autentikasi Supabase.' };
  }
}

export async function signOutRwFromSupabase(): Promise<void> {
  try {
    await supabase.auth.signOut();
  } catch {
    // Ignore sign-out errors in offline mode
  }
}
