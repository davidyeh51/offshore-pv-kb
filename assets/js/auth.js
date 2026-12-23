// 離岸光電知識庫 — Google OAuth 登入與 RBAC 權限管理模組
(function () {
  const cfg = window.OPVKB_CONFIG || {};
  let client = null;

  function getClient() {
    if (client) return client;
    if (!window.supabase || !cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY) {
      console.warn('[OPVKB] Supabase SDK 或設定未就緒');
      return null;
    }
    client = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });
    return client;
  }

  const state = {
    user: null,
    profile: null, // { email, name, role, active, authorized }
    ready: false,
    listeners: []
  };

  function notify() {
    state.listeners.forEach(fn => {
      try { fn(state); } catch (e) { console.error(e); }
    });
  }

  async function refreshProfile() {
    const sb = getClient();
    if (!sb) { state.ready = true; notify(); return state; }

    const { data: { session } } = await sb.auth.getSession();
    state.user = session ? session.user : null;

    if (!state.user) {
      state.profile = null;
      state.ready = true;
      notify();
      return state;
    }

    const email = (state.user.email || '').toLowerCase();
    try {
      const { data, error } = await sb.rpc('opvkb_whoami');
      if (error) throw error;
      state.profile = data || { email, role: 'guest', authorized: false, active: false };
    } catch (e) {
      console.warn('[OPVKB] whoami 失敗，使用 fallback:', e);
      const isAdminFallback = email === (cfg.ADMIN_EMAIL || '').toLowerCase();
      state.profile = {
        email,
        name: state.user.user_metadata?.full_name || '',
        role: isAdminFallback ? 'admin' : 'guest',
        active: isAdminFallback,
        authorized: isAdminFallback
      };
    }

    state.ready = true;
    notify();
    return state;
  }

  async function signInWithGoogle() {
    const sb = getClient();
    if (!sb) { alert('系統尚未連線至 Supabase，請稍後再試。'); return; }
    const redirectTo = window.location.href.split('#')[0];
    const { error } = await sb.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        queryParams: { prompt: 'select_account' }
      }
    });
    if (error) {
      alert('Google 登入失敗：' + error.message);
    }
  }

  async function signOut() {
    const sb = getClient();
    if (!sb) return;
    await sb.auth.signOut();
    state.user = null;
    state.profile = null;
    notify();
  }

  async function logAudit(action, target, detail) {
    const sb = getClient();
    if (!sb || !state.user) return;
    try {
      await sb.from('opvkb_audit_logs').insert([{
        actor_email: (state.user.email || '').toLowerCase(),
        action,
        target: target || '',
        detail: detail || {}
      }]);
    } catch (_) { /* non-blocking */ }
  }

  function isAdmin() {
    return !!(state.profile && state.profile.authorized && state.profile.role === 'admin');
  }

  function isMember() {
    return !!(state.profile && state.profile.authorized && (state.profile.role === 'admin' || state.profile.role === 'member'));
  }

  function onChange(fn) {
    state.listeners.push(fn);
    if (state.ready) fn(state);
  }

  async function init() {
    const sb = getClient();
    if (sb) {
      sb.auth.onAuthStateChange((_event, session) => {
        const prevEmail = state.user?.email || '';
        const nextEmail = session?.user?.email || '';
        if (prevEmail !== nextEmail) {
          refreshProfile();
        }
      });
    }
    await refreshProfile();
  }

  window.OPVKB_AUTH = {
    getClient,
    getState: () => state,
    init,
    refreshProfile,
    signInWithGoogle,
    signOut,
    logAudit,
    isAdmin,
    isMember,
    onChange
  };
})();
