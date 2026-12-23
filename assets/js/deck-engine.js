// 離岸光電知識庫 — 10 分鐘麥肯錫簡報互動引擎
(function () {
  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function parseSlideFromHash(total) {
    const m = window.location.hash.match(/s=(\d+)/);
    if (!m) return 1;
    const n = parseInt(m[1], 10);
    return Number.isFinite(n) ? Math.max(1, Math.min(total, n)) : 1;
  }

  window.initDeck = function initDeck(deckMeta, slides) {
    const total = slides.length;
    let idx = parseSlideFromHash(total) - 1;
    let showNotes = false;
    let showGrid = false;
    let showTeamNotes = false;
    let bookmarkedSlides = new Set();

    const root = document.getElementById('deck-root');
    if (!root) return;

    root.innerHTML = `
      <div class="deck-shell">
        <header class="deck-toolbar">
          <div class="deck-toolbar-left">
            <a class="btn btn-ghost btn-sm" href="../index.html">← 返回知識庫</a>
            <span class="deck-toolbar-title">${esc(deckMeta.sessionNo)}｜${esc(deckMeta.title)}</span>
          </div>
          <div class="deck-toolbar-right">
            <span id="deck-auth-badge"></span>
            <button class="btn btn-ghost btn-sm" id="btn-bookmark" title="收藏此頁">☆ 收藏</button>
            <button class="btn btn-ghost btn-sm" id="btn-team-notes">💬 團隊筆記</button>
            <button class="btn btn-ghost btn-sm" id="btn-notes">📝 講稿備忘 (N)</button>
            <button class="btn btn-ghost btn-sm" id="btn-grid">▦ 總覽 (G)</button>
            <button class="btn btn-ghost btn-sm" id="btn-fullscreen">⛶ 全螢幕</button>
          </div>
        </header>
        <div class="deck-progress"><div class="deck-progress-bar" id="deck-progress-bar"></div></div>

        <main class="deck-stage">
          <div id="auth-gate-box" class="hidden" style="width:100%;max-width:560px;"></div>
          <article class="slide-frame" id="slide-frame"></article>

          <div class="deck-controls">
            <button class="btn btn-ghost btn-sm" id="btn-prev">← 上一頁</button>
            <span class="slide-counter" id="slide-counter">1 / ${total}</span>
            <button class="btn btn-primary btn-sm" id="btn-next">下一頁 →</button>
            <span style="font-size:0.78rem;color:#94A3B8;margin-left:8px;">建議導讀：${deckMeta.durationMin || 15} 分鐘（平均約 ${Math.round(((deckMeta.durationMin || 15) * 60) / total)} 秒／頁）</span>
          </div>

          <section class="deck-drawer hidden" id="drawer-notes"></section>
          <section class="deck-drawer hidden" id="drawer-grid"></section>
          <section class="deck-drawer hidden" id="drawer-team"></section>
        </main>
      </div>
    `;

    const elFrame = document.getElementById('slide-frame');
    const elCounter = document.getElementById('slide-counter');
    const elProgress = document.getElementById('deck-progress-bar');
    const elNotes = document.getElementById('drawer-notes');
    const elGrid = document.getElementById('drawer-grid');
    const elTeam = document.getElementById('drawer-team');
    const elBookmark = document.getElementById('btn-bookmark');
    const elAuthBadge = document.getElementById('deck-auth-badge');
    const elAuthGate = document.getElementById('auth-gate-box');

    function renderSlide() {
      const s = slides[idx];
      const slideNo = idx + 1;
      elFrame.className = 'slide-frame' + (s.type === 'cover' ? ' cover' : '');
      elFrame.innerHTML = `
        <div class="slide-top">
          <div class="slide-kicker">
            <span>${esc(s.kicker || deckMeta.sessionNo)}</span>
            <span>${esc(deckMeta.eventTitle)} · ${slideNo} / ${total}</span>
          </div>
          <h1 class="slide-action-title">${esc(s.title)}</h1>
        </div>
        <div class="slide-body">${s.html}</div>
        <div class="slide-foot">
          <span>${esc(s.source || deckMeta.sourceFile)}</span>
          <span>離岸光電知識庫｜${esc(deckMeta.speaker)}</span>
        </div>
      `;
      elCounter.textContent = `${slideNo} / ${total}`;
      elProgress.style.width = `${(slideNo / total) * 100}%`;
      window.history.replaceState(null, '', `#s=${slideNo}`);

      document.getElementById('btn-prev').disabled = idx === 0;
      document.getElementById('btn-next').disabled = idx === total - 1;

      const isBm = bookmarkedSlides.has(slideNo);
      elBookmark.textContent = isBm ? '★ 已收藏' : '☆ 收藏';
      elBookmark.style.color = isBm ? '#FCD34D' : '';

      renderNotesDrawer(s);
      renderGridDrawer();
      if (showTeamNotes) loadTeamNotes(slideNo);
    }

    function renderNotesDrawer(s) {
      elNotes.classList.toggle('hidden', !showNotes);
      if (!showNotes) return;
      const n = s.notes || {};
      elNotes.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <strong style="color:#fff;">📝 三段式講稿備忘錄｜第 ${idx + 1} 頁</strong>
          <span style="font-size:0.78rem;color:#94A3B8;">麥肯錫金字塔導讀節奏：結論 → 證據 → 啟發</span>
        </div>
        <div class="notes-grid">
          <div class="note-col"><h5>① 核心論點</h5><div>${esc(n.thesis || '本頁重點摘要與結論陳述。')}</div></div>
          <div class="note-col"><h5>② 數據佐證</h5><div>${esc(n.evidence || '依據來源簡報數據與圖表。')}</div></div>
          <div class="note-col"><h5>③ 戰略啟發</h5><div>${esc(n.implication || '對離岸光電場址開發、選材或合作之啟示。')}</div></div>
        </div>
      `;
    }

    function renderGridDrawer() {
      elGrid.classList.toggle('hidden', !showGrid);
      if (!showGrid) return;
      elGrid.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <strong style="color:#fff;">▦ 簡報頁面總覽（共 ${total} 頁）</strong>
          <button class="btn btn-ghost btn-sm" id="btn-close-grid">關閉</button>
        </div>
        <div class="thumb-grid">
          ${slides.map((s, i) => `
            <button class="thumb-item ${i === idx ? 'active' : ''}" data-go="${i}">
              <div style="color:#7DD3FC;font-size:0.72rem;font-weight:700;margin-bottom:3px;">P${i + 1}｜${esc(s.kicker || '')}</div>
              <div style="font-weight:600;line-height:1.3;">${esc(s.title)}</div>
            </button>
          `).join('')}
        </div>
      `;
      elGrid.querySelectorAll('[data-go]').forEach(btn => {
        btn.addEventListener('click', () => {
          idx = parseInt(btn.dataset.go, 10);
          showGrid = false;
          renderSlide();
        });
      });
      const closeBtn = document.getElementById('btn-close-grid');
      if (closeBtn) closeBtn.addEventListener('click', () => { showGrid = false; renderGridDrawer(); });
    }

    async function loadBookmarks() {
      const auth = window.OPVKB_AUTH;
      if (!auth || !auth.isMember()) return;
      const sb = auth.getClient();
      const email = auth.getState().profile.email;
      const { data } = await sb.from('opvkb_bookmarks')
        .select('slide_no')
        .eq('deck_id', deckMeta.id)
        .eq('user_email', email);
      bookmarkedSlides = new Set((data || []).map(r => r.slide_no));
      const isBm = bookmarkedSlides.has(idx + 1);
      elBookmark.textContent = isBm ? '★ 已收藏' : '☆ 收藏';
      elBookmark.style.color = isBm ? '#FCD34D' : '';
    }

    async function toggleBookmark() {
      const auth = window.OPVKB_AUTH;
      if (!auth || !auth.getState().user) {
        alert('請先使用 Google 帳號登入，即可收藏簡報頁面。');
        return;
      }
      if (!auth.isMember()) {
        alert('您的帳號尚未由管理者開通團隊成員權限，暫無法收藏。');
        return;
      }
      const sb = auth.getClient();
      const email = auth.getState().profile.email;
      const slideNo = idx + 1;
      if (bookmarkedSlides.has(slideNo)) {
        await sb.from('opvkb_bookmarks').delete()
          .eq('user_email', email).eq('deck_id', deckMeta.id).eq('slide_no', slideNo);
        bookmarkedSlides.delete(slideNo);
      } else {
        await sb.from('opvkb_bookmarks').upsert([{
          user_email: email,
          deck_id: deckMeta.id,
          slide_no: slideNo,
          label: `${deckMeta.title} - P${slideNo}`
        }], { onConflict: 'user_email,deck_id,slide_no' });
        bookmarkedSlides.add(slideNo);
      }
      renderSlide();
    }

    async function loadTeamNotes(slideNo) {
      elTeam.classList.toggle('hidden', !showTeamNotes);
      if (!showTeamNotes) return;
      const auth = window.OPVKB_AUTH;
      if (!auth || !auth.isMember()) {
        elTeam.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span>💬 請先以授權 Google 帳號登入，即可閱讀與新增團隊筆記。</span>
            <button class="btn btn-google btn-sm" id="btn-team-login">Google 登入</button>
          </div>
        `;
        document.getElementById('btn-team-login')?.addEventListener('click', () => auth.signInWithGoogle());
        return;
      }

      const sb = auth.getClient();
      const { data: notes, error } = await sb.from('opvkb_notes')
        .select('*')
        .eq('deck_id', deckMeta.id)
        .eq('slide_no', slideNo)
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) {
        elTeam.innerHTML = `<div style="color:#FCA5A5;">載入筆記失敗：${esc(error.message)}</div>`;
        return;
      }
      const myEmail = auth.getState().profile.email;
      const admin = auth.isAdmin();

      elTeam.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <strong style="color:#fff;">💬 團隊筆記｜第 ${slideNo} 頁（${(notes || []).length} 則）</strong>
          <button class="btn btn-ghost btn-sm" id="btn-close-team">關閉</button>
        </div>
        <div style="display:flex;gap:8px;margin-bottom:14px;">
          <input class="input" id="note-input" placeholder="記下本頁洞察、待驗證問題或對進金生場址的應用..." style="background:#0F172A;color:#fff;border-color:#334155;">
          <button class="btn btn-primary btn-sm" id="btn-note-save">新增筆記</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${(notes || []).length === 0 ? '<div style="color:#94A3B8;font-size:0.86rem;">目前本頁尚無團隊筆記，歡迎留下第一則紀錄。</div>' : ''}
          ${(notes || []).map(n => `
            <div style="background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:8px;padding:10px 12px;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;font-size:0.78rem;color:#93C5FD;">
                <span>${n.is_pinned ? '📌 ' : ''}${esc(n.author_name || n.author_email)} · ${new Date(n.created_at).toLocaleString('zh-TW')}</span>
                <span style="display:flex;gap:6px;">
                  ${admin ? `<button class="btn btn-ghost btn-sm" data-pin="${n.id}" data-pinned="${n.is_pinned}">${n.is_pinned ? '取消置頂' : '置頂'}</button>` : ''}
                  ${(admin || n.author_email === myEmail) ? `<button class="btn btn-danger btn-sm" data-del="${n.id}">刪除</button>` : ''}
                </span>
              </div>
              <div style="font-size:0.89rem;white-space:pre-wrap;">${esc(n.content)}</div>
            </div>
          `).join('')}
        </div>
      `;

      document.getElementById('btn-close-team')?.addEventListener('click', () => {
        showTeamNotes = false;
        elTeam.classList.add('hidden');
      });
      document.getElementById('btn-note-save')?.addEventListener('click', async () => {
        const val = document.getElementById('note-input').value.trim();
        if (!val) return;
        const prof = auth.getState().profile;
        const { error: insErr } = await sb.from('opvkb_notes').insert([{
          deck_id: deckMeta.id,
          slide_no: slideNo,
          author_email: prof.email,
          author_name: prof.name || prof.email.split('@')[0],
          content: val
        }]);
        if (insErr) { alert('新增失敗：' + insErr.message); return; }
        auth.logAudit('create_note', `${deckMeta.id}#P${slideNo}`, { len: val.length });
        loadTeamNotes(slideNo);
      });
      elTeam.querySelectorAll('[data-del]').forEach(btn => {
        btn.addEventListener('click', async () => {
          if (!confirm('確定刪除此則筆記？')) return;
          await sb.from('opvkb_notes').delete().eq('id', btn.dataset.del);
          loadTeamNotes(slideNo);
        });
      });
      elTeam.querySelectorAll('[data-pin]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const next = btn.dataset.pinned !== 'true';
          await sb.from('opvkb_notes').update({ is_pinned: next }).eq('id', btn.dataset.pin);
          loadTeamNotes(slideNo);
        });
      });
    }

    // Bind events
    document.getElementById('btn-prev').addEventListener('click', () => { if (idx > 0) { idx--; renderSlide(); } });
    document.getElementById('btn-next').addEventListener('click', () => { if (idx < total - 1) { idx++; renderSlide(); } });
    document.getElementById('btn-notes').addEventListener('click', () => { showNotes = !showNotes; renderNotesDrawer(slides[idx]); });
    document.getElementById('btn-grid').addEventListener('click', () => { showGrid = !showGrid; renderGridDrawer(); });
    document.getElementById('btn-team-notes').addEventListener('click', () => { showTeamNotes = !showTeamNotes; loadTeamNotes(idx + 1); });
    document.getElementById('btn-bookmark').addEventListener('click', toggleBookmark);
    document.getElementById('btn-fullscreen').addEventListener('click', () => {
      if (!document.fullscreenElement) elFrame.requestFullscreen?.();
      else document.exitFullscreen?.();
    });

    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      if (e.key === 'ArrowRight' || e.key === ' ') { if (idx < total - 1) { e.preventDefault(); idx++; renderSlide(); } }
      else if (e.key === 'ArrowLeft') { if (idx > 0) { e.preventDefault(); idx--; renderSlide(); } }
      else if (e.key.toLowerCase() === 'n') { showNotes = !showNotes; renderNotesDrawer(slides[idx]); }
      else if (e.key.toLowerCase() === 'g') { showGrid = !showGrid; renderGridDrawer(); }
      else if (e.key === 'Escape' && showGrid) { showGrid = false; renderGridDrawer(); }
    });

    window.addEventListener('hashchange', () => {
      const target = parseSlideFromHash(total) - 1;
      if (target !== idx) { idx = target; renderSlide(); }
    });

    renderSlide();

    if (window.OPVKB_AUTH) {
      window.OPVKB_AUTH.onChange((st) => {
        if (!st.ready) return;
        if (!st.user) {
          elAuthBadge.innerHTML = `<button class="btn btn-google btn-sm" id="deck-login-btn">Google 登入</button>`;
          document.getElementById('deck-login-btn')?.addEventListener('click', () => window.OPVKB_AUTH.signInWithGoogle());
          elAuthGate.classList.add('hidden');
        } else {
          const p = st.profile;
          const badgeCls = p.role === 'admin' ? 'role-admin' : (p.authorized ? 'role-member' : 'role-guest');
          const badgeTxt = p.role === 'admin' ? '管理者' : (p.authorized ? '團隊成員' : '待開通');
          elAuthBadge.innerHTML = `<span class="role-badge ${badgeCls}">${badgeTxt}</span>`;
          loadBookmarks();
          if (showTeamNotes) loadTeamNotes(idx + 1);
        }
      });
      window.OPVKB_AUTH.init();
    }
  };
})();
