/* ============================================================================
 * Highrise Bot Builder — لوحة التحكم التفاعلية
 * ============================================================================ */
(function () {
  'use strict';

  const STORAGE_KEY = 'highrise_bot_builder_config_v1';
  const EMOTES = Array.isArray(window.HIGHRISE_EMOTES) ? window.HIGHRISE_EMOTES : [];
  const $ = function (s, root) { return (root || document).querySelector(s); };
  const $$ = function (s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); };

  const TAB_INFO = {
    general: ['الإعدادات العامة', 'هوية البوت، التوكن، صلاحيات الأوامر والرسائل'],
    dances: ['أزرار الرقصات', 'أكثر من 150 رقصة مختلفة من كتالوج Highrise الحقيقي'],
    teleport: ['الانتقال والإحداثيات', 'التقط إحداثيات أي لاعب أو اكتبها يدوياً + فوق/تحت'],
    players: ['اللاعبون في الروم', 'أسماء وإحداثيات اللاعبين الموجودين الآن مباشرة من Highrise'],
    permissions: ['صلاحيات الأوامر', 'حدّد لكل لاعب كل الأوامر أو أوامر محددة فقط'],
    custom: ['أوامر إضافية', 'اربط أي كلمة بأي رد أو رقصة أو تفاعل أو انتقال'],
    smartadd: ['🪄 صانع الأوامر', 'اكتب فكرتك بأي صيغة فتُنفّذ فوراً دون إعادة تشغيل'],
    multibot: ['🤖 عدة بوتات', 'أضف وشغّل أكثر من بوت معاً في نفس الموقع — للمالك فقط'],
    broadcast: ['إرسال رسالة للروم', 'تحدّث عبر البوت إلى جميع اللاعبين أو همس لاعب محدد'],
    autodeploy: ['التشغيل شبه الدائم', 'نشر تلقائي بضغطة واحدة + مراقبة وإعادة تشغيل + دليل سحابي'],
    catalog: ['كل الأوامر', 'محرر شامل لجميع أوامر البوت مع بحث وتعديل فوري — للمالك فقط'],
    doctor: ['الطبيب الذكي', 'اكتب المشكلة بأي صيغة فيشخّصها البوت ويصلحها فوراً — للمالك فقط'],
    simulator: ['محاكي الاختبار', 'جرّب أوامرك وشاهد الحزم قبل تشغيل البوت'],
    export: ['تصدير وتشغيل البوت', 'حمّل bot.js وشغّله على رومك']
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function uid(prefix) { return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function wordsArray(v) {
    return String(v || '').split(/[،,|\n]+/).map(function (s) { return s.trim(); }).filter(Boolean);
  }
  function normalize(s) { return String(s == null ? '' : s).trim().toLowerCase(); }

  function getPath(obj, path) {
    return path.split('.').reduce(function (acc, key) { return acc == null ? undefined : acc[key]; }, obj);
  }
  function setPath(obj, path, value) {
    const keys = path.split('.');
    let cur = obj;
    for (let i = 0; i < keys.length - 1; i++) {
      if (!cur[keys[i]] || typeof cur[keys[i]] !== 'object') cur[keys[i]] = {};
      cur = cur[keys[i]];
    }
    cur[keys[keys.length - 1]] = value;
  }

  function loadConfig() {
    const base = clone(window.DEFAULT_CONFIG);
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const saved = JSON.parse(raw);
      function merge(target, src) {
        Object.keys(src || {}).forEach(function (k) {
          if (Array.isArray(src[k])) target[k] = src[k];
          else if (src[k] && typeof src[k] === 'object' && target[k] && typeof target[k] === 'object') merge(target[k], src[k]);
          else if (src[k] !== undefined) target[k] = src[k];
        });
        return target;
      }
      return merge(base, saved);
    } catch (e) {
      return base;
    }
  }

  let config = loadConfig();
  let editingDance = null, editingDest = null, editingCustom = null;
  let simX = 0, simY = 0, simZ = 0;
  const IS_SERVER = location.protocol === 'http:' || location.protocol === 'https:';
  let liveReady = false;
  let liveRunning = false;

  function toast(message, isError) {
    const el = document.createElement('div');
    el.className = 'toast' + (isError ? ' err' : '');
    el.textContent = message;
    $('#toastWrap').appendChild(el);
    setTimeout(function () { el.remove(); }, 3200);
  }

  const BACKUP_KEY = STORAGE_KEY + '_owner_backup';
  let syncPending = false;
  let syncChain = Promise.resolve();

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
      if (window.__isOwner) {
        localStorage.setItem(BACKUP_KEY, JSON.stringify({ ts: Date.now(), config: config }));
      }
      const pill = $('#savedPill');
      pill.textContent = '⏳ جاري الحفظ...';
    } catch (e) {
      toast('تعذّر الحفظ في المتصفح', true);
    }
    updateSidebar();
    updateCodePreview();
    updateSimChips();
    syncToServer();
  }

  function updateSidebar() {
    $('#sidebarBotName').textContent = config.bot.name || 'بوت الروم';
    $('#sidebarRoomLabel').textContent = config.bot.roomId ? 'Room: ' + String(config.bot.roomId).slice(0, 16) : 'بدون Room ID';
    const d = config.dances.filter(function (x) { return x.enabled !== false; }).length;
    const t = config.destinations.filter(function (x) { return x.enabled !== false; }).length;
    const c = config.customCommands.filter(function (x) { return x.enabled !== false; }).length;
    const mv = config.movement.enabled !== false ? 2 : 0;
    $('#navDanceCount').textContent = d;
    $('#navDestCount').textContent = t;
    $('#navCustomCount').textContent = c;
    $('#statCommands').textContent = d + t + c + mv;
    $('#statDances').textContent = d;
    $('#statDest').textContent = t;
  }

  /* ============ ربط الحقول العامة ============ */
  function bindInputs() {
    $$('[data-bind]').forEach(function (el) {
      const path = el.getAttribute('data-bind');
      const val = getPath(config, path);
      if (el.type === 'checkbox') el.checked = !!val;
      else el.value = val == null ? '' : val;

      if (el.dataset.bound) return;
      el.dataset.bound = '1';
      const evt = (el.tagName === 'SELECT' || el.type === 'checkbox') ? 'change' : 'input';
      el.addEventListener(evt, function () {
        let v;
        if (el.type === 'checkbox') v = el.checked;
        else if (el.type === 'number') v = el.value === '' ? 0 : Number(el.value);
        else v = el.value;
        setPath(config, path, v);
        if (path === 'movement.relative') toggleFixedBox();
        if (path === 'bot.name' || path === 'bot.roomId') updateSidebar();
        save();
      });
    });
    toggleFixedBox();
  }

  function toggleFixedBox() {
    $('#fixedUpDownBox').style.opacity = config.movement.relative ? '.45' : '1';
    $('#fixedUpDownBox').style.pointerEvents = config.movement.relative ? 'none' : 'auto';
  }

  /* ============ كتالوج الرقصات ============ */
  function initEmoteCatalog() {
    const datalist = $('#emoteIdList');
    EMOTES.forEach(function (e) {
      const opt = document.createElement('option');
      opt.value = e.id;
      opt.label = e.name + ' (' + e.duration + 's)';
      datalist.appendChild(opt);
    });
    $('#emoteCount').textContent = EMOTES.length;
    renderEmoteOptions('');
    $('#emoteSearch').addEventListener('input', function () { renderEmoteOptions(this.value); });
    $('#emoteSelect').addEventListener('change', function () {
      if (this.value && EMOTES.some(function (e) { return e.id === this.value; }, this)) {
        $('#danceEmoteId').value = this.value;
      }
    });
  }

  function renderEmoteOptions(query) {
    const q = normalize(query);
    const sel = $('#emoteSelect');
    sel.innerHTML = '';
    const filtered = EMOTES.filter(function (e) {
      return !q || normalize(e.name).indexOf(q) !== -1 || normalize(e.id).indexOf(q) !== -1;
    }).slice(0, 180);
    filtered.forEach(function (e) {
      const opt = document.createElement('option');
      opt.value = e.id;
      opt.textContent = e.name + '  —  ' + e.id + '  (' + e.duration + 's)';
      sel.appendChild(opt);
    });
    if (!filtered.length) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = 'لا توجد نتائج — يمكنك كتابة معرف رقصة يدوياً';
      opt.disabled = true;
      sel.appendChild(opt);
    }
  }

  /* ============ أزرار الرقصات ============ */
  function renderDances() {
    const grid = $('#danceGrid');
    if (!config.dances.length) {
      grid.innerHTML = '<div class="empty-row">لا توجد رقصات بعد — اضغط «+ إضافة زر رقصة»</div>';
      return;
    }
    const q = normalize($('#danceGridSearch') ? $('#danceGridSearch').value : '');
    const items = config.dances.map(function (d, i) { return { d: d, i: i }; }).filter(function (x) {
      return !q || normalize([x.d.words, x.d.name, x.d.emoteId].join(' ')).indexOf(q) !== -1;
    });
    if (!items.length) {
      grid.innerHTML = '<div class="empty-row">لا توجد نتائج مطابقة</div>';
      return;
    }
    grid.innerHTML = items.map(function (x) {
      const d = x.d, i = x.i;
      const ws = wordsArray(d.words);
      return '<div class="dance-btn-card ' + (d.enabled === false ? 'disabled' : '') + '" data-idx="' + i + '">' +
        '<div class="dance-key">' + esc(ws[0] || '?') + '</div>' +
        '<div class="dance-name">💃 ' + esc(d.name || 'رقصة') + (d.sensitive ? ' 🔒' : '') + '</div>' +
        '<div class="dance-id">' + esc(d.emoteId || '') + '</div>' +
        (ws.length > 1 ? '<div class="field-help">أو: ' + esc(ws.slice(1).join(' / ')) + '</div>' : '') +
        '<div class="dance-actions">' +
          '<button class="btn btn-ghost btn-sm" data-act="test" title="تجربة">▶</button>' +
          '<button class="btn btn-soft btn-sm" data-act="toggle">' + (d.enabled === false ? 'تفعيل' : 'إيقاف') + '</button>' +
          '<button class="btn btn-ghost btn-sm" data-act="edit">تعديل</button>' +
          '<button class="btn btn-danger btn-sm" data-act="del">حذف</button>' +
        '</div></div>';
    }).join('');

    $$('.dance-btn-card', grid).forEach(function (card) {
      const idx = Number(card.dataset.idx);
      const d = config.dances[idx];
      card.addEventListener('click', function (e) {
        const btn = e.target.closest('button[data-act]');
        const act = btn ? btn.dataset.act : 'test';
        if (act === 'test') { switchTab('simulator'); simulateMessage(wordsArray(d.words)[0] || '', 'تستر'); }
        else if (act === 'toggle') { d.enabled = d.enabled === false; save(); renderDances(); }
        else if (act === 'edit') openDanceEditor(d);
        else if (act === 'del') { if (confirm('حذف زر الرقصة «' + (d.name || d.emoteId) + '»؟')) { config.dances.splice(idx, 1); save(); renderDances(); } }
      });
    });
  }

  function openDanceEditor(dance) {
    editingDance = dance || null;
    $('#danceEditorTitle').textContent = dance ? 'تعديل زر الرقصة' : 'إضافة زر رقصة';
    $('#danceWords').value = dance ? dance.words : '';
    $('#danceName').value = dance ? dance.name || '' : '';
    $('#danceEmoteId').value = dance ? dance.emoteId || '' : '';
    $('#danceReply').value = dance ? dance.reply || '' : '';
    $('#danceSensitive').checked = dance ? !!dance.sensitive : false;
    $('#danceEditorCard').hidden = false;
    $('#danceEditorCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (!dance) {
      $('#emoteSearch').value = '';
      renderEmoteOptions('');
    }
  }

  function saveDance() {
    const words = $('#danceWords').value.trim();
    const emoteId = $('#danceEmoteId').value.trim();
    if (!words || !emoteId) { toast('لازم تكتب الكلمة ومعرف الرقصة', true); return; }
    if (!/^[a-zA-Z0-9_-]+$/.test(emoteId)) { toast('معرف الرقصة غير صالح — اختر من القائمة أو اكتب معرفاً إنجليزياً صحيحاً', true); return; }
    const data = {
      words: words,
      name: $('#danceName').value.trim() || wordsArray(words)[0] || 'رقصة',
      emoteId: emoteId,
      reply: $('#danceReply').value.trim(),
      sensitive: $('#danceSensitive').checked,
      enabled: editingDance ? editingDance.enabled !== false : true
    };
    if (editingDance) Object.assign(editingDance, data);
    else config.dances.push(Object.assign({ id: uid('d') }, data));
    $('#danceEditorCard').hidden = true;
    editingDance = null;
    save(); renderDances(); updateSimChips();
    toast('تم حفظ زر الرقصة ✅');
  }

  /* ============ وجهات الانتقال ============ */
  function renderDestinations() {
    const t = $('#destTable');
    if (!config.destinations.length) {
      t.innerHTML = '<tr><td colspan="7" class="empty-row">لا توجد وجهات بعد</td></tr>';
      return;
    }
    t.innerHTML = '<thead><tr><th>الاسم</th><th>الكلمة في الشات</th><th>X</th><th>Y</th><th>Z</th><th>الاتجاه</th><th>إجراءات</th></tr></thead><tbody>' +
      config.destinations.map(function (d, i) {
        return '<tr>' +
          '<td><strong>' + esc(d.name || '—') + '</strong>' + (d.enabled === false ? ' <small>(متوقف)</small>' : '') + (d.sensitive !== false ? ' 🔒' : '') + '</td>' +
          '<td><code>' + esc(wordsArray(d.words).join(' / ')) + '</code></td>' +
          '<td class="mono-cell">' + esc(d.x) + '</td><td class="mono-cell">' + esc(d.y) + '</td><td class="mono-cell">' + esc(d.z) + '</td>' +
          '<td class="mono-cell">' + esc(d.facing || 'FrontRight') + '</td>' +
          '<td><div class="row-actions">' +
            '<button class="btn btn-ghost btn-sm" data-act="test">▶</button>' +
            '<button class="btn btn-soft btn-sm" data-act="edit">تعديل</button>' +
            '<button class="btn btn-danger btn-sm" data-act="del">حذف</button>' +
          '</div></td></tr>';
      }).join('') + '</tbody>';

    $$('tbody tr', t).forEach(function (row, idx) {
      row.querySelectorAll('button[data-act]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const d = config.destinations[idx];
          const act = btn.dataset.act;
          if (act === 'test') { switchTab('simulator'); simulateMessage(wordsArray(d.words)[0] || '', 'تستر'); }
          else if (act === 'edit') openDestEditor(d);
          else if (act === 'del') { if (confirm('حذف وجهة «' + (d.name || '') + '»؟')) { config.destinations.splice(idx, 1); save(); renderDestinations(); } }
        });
      });
    });
  }

  function updateDestPreview() {
    const x = Math.max(0, Math.floor(Number($('#destX').value) || 0));
    const y = Math.max(0, Math.floor(Number($('#destY').value) || 0));
    const z = Math.max(0, Math.floor(Number($('#destZ').value) || 0));
    $('#destPayloadPreview').textContent = JSON.stringify({
      _type: 'TeleportRequest', user_id: '<صاحب الأمر>',
      destination: { x: x, y: y, z: z, facing: $('#destFacing').value }
    });
  }

  function openDestEditor(dest) {
    editingDest = dest || null;
    $('#destEditorTitle').textContent = dest ? 'تعديل وجهة الانتقال' : 'إضافة وجهة انتقال';
    $('#destName').value = dest ? dest.name || '' : '';
    $('#destWords').value = dest ? dest.words || '' : '';
    $('#destX').value = dest ? dest.x : 0;
    $('#destY').value = dest ? dest.y : 0;
    $('#destZ').value = dest ? dest.z : 0;
    $('#destFacing').value = dest && dest.facing ? dest.facing : 'FrontRight';
    $('#destReply').value = dest ? dest.reply || '' : '';
    $('#destSensitive').checked = dest ? dest.sensitive === true : false;
    if ($('#destAccess')) $('#destAccess').value = dest ? (dest.access || 'public') : 'public';
    $('#destEditorCard').hidden = false;
    updateDestPreview();
    $('#destEditorCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function saveDest() {
    const words = $('#destWords').value.trim();
    if (!words) { toast('لازم تكتب الكلمة التي ستُقال في الروم', true); return; }
    const x = Math.max(0, Math.floor(Number($('#destX').value) || 0));
    const y = Math.max(0, Math.floor(Number($('#destY').value) || 0));
    const z = Math.max(0, Math.floor(Number($('#destZ').value) || 0));
    if (x === 0 && y === 0 && z === 0 && !confirm('الإحداثيات (0, 0, 0) لن تنقلك لأي مكان! غالباً لم يتم التقاط موقع اللاعب. هل تريد الحفظ مع ذلك؟')) {
      return;
    }
    const data = {
      name: $('#destName').value.trim() || wordsArray(words)[0] || 'وجهة',
      words: words,
      x: x,
      y: y,
      z: z,
      facing: $('#destFacing').value,
      reply: $('#destReply').value.trim(),
      sensitive: $('#destSensitive').checked,
      access: ($('#destAccess') ? $('#destAccess').value : 'public') || 'public',
      enabled: editingDest ? editingDest.enabled !== false : true
    };
    if (editingDest) Object.assign(editingDest, data);
    else config.destinations.push(Object.assign({ id: uid('t') }, data));
    $('#destEditorCard').hidden = true;
    editingDest = null;
    save(); renderDests(); updateSimChips();
    toast('تم حفظ وجهة الانتقال ✅');
  }

  /* ============ وجهات الانتقال ============ */
    function renderDests() {
    const table = $('#destTable');
    const head =
      '<thead><tr><th>الوجهة</th><th>الكلمات</th><th>الإحداثيات</th><th>النوع</th><th>الرسالة</th><th>الحالة</th><th>إجراءات</th></tr></thead><tbody>';
    const body = config.destinations.map(function (d, i) {
      return '<tr>' +
        '<td><strong>' + esc(d.name || '-') + '</strong></td>' +
        '<td><div class="cmd-words">' + esc(d.words) + '</div></td>' +
        '<td><div class="coord">' + fmtCoord(d) + '</div></td>' +
        '<td>' + ((d.access === 'vip') ? '<span class="badge badge-warn">⭐ VIP</span>' : '<span class="badge badge-on">🌍 عام</span>') + '</td>' +
        '<td class="muted">' + esc(d.reply || '') + '</td>' +
        '<td><span class="badge ' + (d.enabled !== false ? 'badge-on' : 'badge-off') + '">' + (d.enabled !== false ? 'مفعّل' : 'متوقف') + '</span></td>' +
        '<td><div class="table-actions">' +
          '<button class="btn btn-soft btn-xs" data-act="edit" data-i="' + i + '">تعديل</button>' +
          '<button class="btn btn-danger btn-xs" data-act="del" data-i="' + i + '">حذف</button>' +
        '</div></td></tr>';
    }).join('');
    table.innerHTML = head + body + '</tbody>';
    if (config.destinations.length === 0) {
      table.innerHTML = head + '<tr><td colspan="7" class="muted">لا توجد وجهات بعد — أضف واحدة بالزر أعلاه.</td></tr></tbody>';
    }
    $('#navDestCount').textContent = config.destinations.length;
  }

  function renderCustom() {
    const t = $('#customTable');
    if (!config.customCommands.length) {
      t.innerHTML = '<tr><td colspan="6" class="empty-row">لا توجد أوامر مخصصة بعد</td></tr>';
      return;
    }
    t.innerHTML = '<thead><tr><th>الاسم</th><th>الكلمة</th><th>الرد</th><th>الإجراءات الإضافية</th><th>الحالة</th><th>إجراءات</th></tr></thead><tbody>' +
      config.customCommands.map(function (c, i) {
        const extras = [];
        if (c.emoteId) extras.push('رقصة: ' + c.emoteId);
        if (c.reaction) extras.push('تفاعل: ' + c.reaction);
        if (c.roomId) extras.push('روم: ' + c.roomId);
        if (c.x !== '' && c.x != null) extras.push('انتقال: ' + c.x + ',' + c.y + ',' + c.z);
        return '<tr><td><strong>' + esc(c.name || '—') + '</strong></td>' +
          '<td><code>' + esc(wordsArray(c.words).join(' / ')) + '</code></td>' +
          '<td>' + esc(c.reply || '—') + '</td>' +
          '<td class="mono-cell">' + esc(extras.join(' · ') || '—') + (c.sensitive ? ' 🔒' : '') + '</td>' +
          '<td>' + (c.enabled === false ? '⏸ متوقف' : '✅ active') + '</td>' +
          '<td><div class="row-actions">' +
            '<button class="btn btn-soft btn-sm" data-act="edit">تعديل</button>' +
            '<button class="btn btn-danger btn-sm" data-act="del">حذف</button>' +
          '</div></td></tr>';
      }).join('') + '</tbody>';

    $$('tbody tr', t).forEach(function (row, idx) {
      row.querySelectorAll('button[data-act]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const c = config.customCommands[idx];
          if (btn.dataset.act === 'edit') openCustomEditor(c);
          else if (confirm('حذف الأمر «' + (c.name || '') + '»؟')) { config.customCommands.splice(idx, 1); save(); renderCustom(); }
        });
      });
    });
  }

  function openCustomEditor(c) {
    editingCustom = c || null;
    $('#customEditorTitle').textContent = c ? 'تعديل أمر مخصص' : 'إضافة أمر مخصص';
    $('#customName').value = c ? c.name || '' : '';
    $('#customWords').value = c ? c.words || '' : '';
    $('#customReply').value = c ? c.reply || '' : '';
    $('#customEmote').value = c ? c.emoteId || '' : '';
    $('#customReaction').value = c ? c.reaction || '' : '';
    $('#customRoomId').value = c ? c.roomId || '' : '';
    $('#customX').value = c ? c.x || '' : '';
    $('#customY').value = c ? c.y || '' : '';
    $('#customZ').value = c ? c.z || '' : '';
    $('#customSensitive').checked = c ? !!c.sensitive : false;
    $('#customEditorCard').hidden = false;
    $('#customEditorCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function saveCustom() {
    const words = $('#customWords').value.trim();
    if (!words) { toast('لازم تكتب كلمة الأمر', true); return; }
    const data = {
      name: $('#customName').value.trim() || wordsArray(words)[0] || 'أمر',
      words: words,
      reply: $('#customReply').value.trim(),
      emoteId: $('#customEmote').value.trim(),
      reaction: $('#customReaction').value,
      roomId: $('#customRoomId').value.trim(),
      x: $('#customX').value === '' ? '' : Math.max(0, Number($('#customX').value)),
      y: $('#customY').value === '' ? '' : Math.max(0, Number($('#customY').value)),
      z: $('#customZ').value === '' ? '' : Math.max(0, Number($('#customZ').value)),
      facing: 'FrontRight',
      sensitive: $('#customSensitive').checked,
      enabled: editingCustom ? editingCustom.enabled !== false : true
    };
    if (editingCustom) Object.assign(editingCustom, data);
    else config.customCommands.push(Object.assign({ id: uid('c') }, data));
    $('#customEditorCard').hidden = true;
    editingCustom = null;
    save(); renderCustom(); updateSimChips();
    toast('تم حفظ الأمر المخصص ✅');
  }

  /* ============ استيراد 150+ رقصة مختلفة ============ */
  function import150Dances() {
    const usedIds = new Set(config.dances.map(function (d) { return d.emoteId; }));
    const usedNames = new Set(config.dances.map(function (d) { return normalize(d.name); }));
    const usedWords = new Set(config.dances.reduce(function (acc, d) { return acc.concat(wordsArray(d.words).map(normalize)); }, []));
    const freePool = FREE_LIST.length ? FREE_LIST : EMOTES;
    const pool = freePool.filter(function (e) {
      return !usedIds.has(e.id) && !usedNames.has(normalize(e.name));
    }).sort(function (a, b) {
      const score = function (e) { return /^dance|^emote/i.test(e.id) ? 0 : 1; };
      return score(a) - score(b);
    });
    if (!pool.length) { toast('كل الرقصات المتاحة مستوردة بالفعل ✅'); return; }
    let nextNum = 1;
    while (usedWords.has(String(nextNum))) nextNum += 1;
    let added = 0;
    for (let i = 0; i < pool.length && added < 165; i++) {
      const e = pool[i];
      let word = String(nextNum);
      // أضف اسم الرقصة كلمةً بديلة إذا كان فريداً وآمناً
      const alias = String(e.name || '').trim();
      let words = word;
      if (alias && !usedWords.has(normalize(alias)) && !/[,،|]/.test(alias)) words = word + '، ' + alias;
      usedWords.add(normalize(word));
      if (words !== word) usedWords.add(normalize(alias));
      usedIds.add(e.id); usedNames.add(normalize(e.name));
      config.dances.push({ id: uid('d'), words: words, name: e.name, emoteId: e.id, reply: '', sensitive: false, enabled: true });
      nextNum += 1;
      added += 1;
    }
    save(); renderDances(); updateSimChips();
    toast('تم استيراد ' + added + ' رقصة مختلفة إجمالاً ' + config.dances.length + ' زر 🎭');
  }

  /* ============ الصلاحيات حسب المستخدم ============ */
  function getAllCommands() {
    const list = [{ id: 'help', label: '📋 مساعدة / أوامر' }];
    if (config.movement.enabled !== false) {
      list.push({ id: 'move_up', label: '↕️ فوق / up' });
      list.push({ id: 'move_down', label: '↕️ تحت / down' });
    }
    config.dances.forEach(function (d, i) {
      if (d.enabled === false) return;
      list.push({ id: d.id || ('dance_' + i), label: '💃 ' + (wordsArray(d.words)[0] || '?') + ' : ' + (d.name || d.emoteId) });
    });
    config.destinations.forEach(function (d, i) {
      if (d.enabled === false) return;
      list.push({ id: d.id || ('dest_' + i), label: '📍 ' + (wordsArray(d.words)[0] || '?') + ' : ' + (d.name || 'وجهة') });
    });
    config.customCommands.forEach(function (c, i) {
      if (c.enabled === false) return;
      list.push({ id: c.id || ('custom_' + i), label: '✨ ' + (wordsArray(c.words)[0] || '?') + ' : ' + (c.name || 'أمر') });
    });
    return list;
  }

  function renderPermChecks(selected) {
    const set = new Set(selected || []);
    $('#permChecks').innerHTML = getAllCommands().map(function (c) {
      return '<label class="perm-item"><input type="checkbox" value="' + esc(c.id) + '"' + (set.has(c.id) ? ' checked' : '') + ' /><span>' + esc(c.label) + '</span></label>';
    }).join('');
    togglePermBox();
  }

  function togglePermBox() {
    $('#permCommandsBox').style.opacity = $('#permAll').checked ? '.4' : '1';
    $('#permCommandsBox').style.pointerEvents = $('#permAll').checked ? 'none' : 'auto';
  }

  function renderPermissions() {
    const perms = Array.isArray(config.settings.userPermissions) ? config.settings.userPermissions : [];
    const all = getAllCommands().length;
    const t = $('#permTable');
    if (!perms.length) {
      t.innerHTML = '<tr><td colspan="4" class="empty-row">لا توجد قيود على مستخدمين بعد — أضف مستخدماً لتحديد أوامره</td></tr>';
      return;
    }
    t.innerHTML = '<thead><tr><th>اسم اللاعب</th><th>الصلاحية</th><th>الأوامر المسموحة</th><th>إجراءات</th></tr></thead><tbody>' +
      perms.map(function (p, i) {
        const cnt = Array.isArray(p.commandIds) ? p.commandIds.length : 0;
        return '<tr><td><strong>' + esc(p.username) + '</strong></td>' +
          '<td>' + (p.allCommands ? '👑 كل الأوامر' : '🎯 أوامر محددة') + '</td>' +
          '<td>' + (p.allCommands ? 'جميع الأوامر (' + all + ')' : cnt + ' من ' + all + ' أمر') + '</td>' +
          '<td><div class="row-actions"><button class="btn btn-soft btn-sm" data-act="edit">تعديل</button><button class="btn btn-danger btn-sm" data-act="del">حذف</button></div></td></tr>';
      }).join('') + '</tbody>';
    $$('tbody tr', t).forEach(function (row, idx) {
      row.querySelectorAll('button[data-act]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const p = perms[idx];
          if (btn.dataset.act === 'edit') openPermEditor(p);
          else if (confirm('حذف صلاحية «' + p.username + '»؟')) { perms.splice(idx, 1); save(); renderPermissions(); }
        });
      });
    });
  }

  function openPermEditor(p) {
    editingCustom = null;
    window._editingPerm = p || null;
    $('#permEditorTitle').textContent = p ? 'تعديل صلاحية ' + p.username : 'إضافة صلاحية مستخدم';
    $('#permUsername').value = p ? p.username : '';
    $('#permAll').checked = p ? !!p.allCommands : false;
    renderPermChecks(p ? p.commandIds : []);
    $('#permEditorCard').hidden = false;
    $('#permEditorCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function savePerm() {
    const username = $('#permUsername').value.trim();
    if (!username) { toast('اكتب اسم اللاعب أولاً', true); return; }
    const list = config.settings.userPermissions || (config.settings.userPermissions = []);
    const data = {
      username: username,
      allCommands: $('#permAll').checked,
      commandIds: $$('#permChecks input:checked').map(function (i) { return i.value; })
    };
    const existing = window._editingPerm;
    if (existing) Object.assign(existing, data);
    else {
      const idx = list.findIndex(function (x) { return normalize(x.username) === normalize(username); });
      if (idx !== -1) Object.assign(list[idx], data);
      else list.push(data);
    }
    config.settings.permissionsMode = 'byUser';
    const modeSelect = $('[data-bind="settings.permissionsMode"]');
    if (modeSelect) modeSelect.value = 'byUser';
    $('#permEditorCard').hidden = true;
    window._editingPerm = null;
    save(); renderPermissions();
    toast('تم حفظ الصلاحية 🔐');
  }

  /* ============ اللاعبون في الروم والتقاط الإحداثيات ============ */
  function renderPlayers(players, error) {
    const html = function () {
      if (error || !players || !players.length) {
        return '<tr><td colspan="5" class="empty-row">' + esc(error || 'لا يوجد لاعبون في الروم حالياً') + '</td></tr>';
      }
      return '<thead><tr><th>الاسم</th><th>X</th><th>Y</th><th>Z</th><th>إجراءات</th></tr></thead><tbody>' +
        players.map(function (p, i) {
          const pos = p.position || { x: 0, y: 0, z: 0, facing: 'FrontRight' };
          return '<tr><td><strong>👤 ' + esc(p.username || p.id) + '</strong></td>' +
            '<td class="mono-cell">' + esc(pos.x) + '</td><td class="mono-cell">' + esc(pos.y) + '</td><td class="mono-cell">' + esc(pos.z) + '</td>' +
            '<td><div class="row-actions">' +
              '<button class="btn btn-soft btn-sm" data-act="capture" data-i="' + i + '">📍 التقاط إحداثيات</button>' +
              '<button class="btn btn-ghost btn-sm" data-act="whisper" data-i="' + i + '">🤫 همس</button>' +
            '</div></td></tr>';
        }).join('') + '</tbody>';
    }();
    ['#playersTable', '#playersTableTab'].forEach(function (sel) { if ($(sel)) $(sel).innerHTML = html; });

    const opts = '<option value="">— اختر لاعباً لالتقاط موقعه —</option>' +
      (players || []).filter(function (p) { return p.position; }).map(function (p) {
        return '<option value="' + esc(p.id) + '">' + esc(p.username) + '  (' + p.position.x + ', ' + p.position.y + ', ' + p.position.z + ')</option>';
      }).join('');
    if ($('#destPlayerPick')) $('#destPlayerPick').innerHTML = opts;
    if ($('#broadcastTarget')) {
      $('#broadcastTarget').innerHTML = '<option value="">📢 كل اللاعبين في الروم</option>' +
        (players || []).map(function (p) { return '<option value="' + esc(p.id) + '">🤫 همس إلى: ' + esc(p.username) + '</option>'; }).join('');
    }
    $$('#playersTable button[data-act], #playersTableTab button[data-act]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const p = players[Number(btn.dataset.i)];
        if (btn.dataset.act === 'capture') {
          switchTab('teleport');
          openDestEditor(null);
          $('#destName').value = 'موقع ' + (p.username || 'لاعب');
          $('#destX').value = p.position.x; $('#destY').value = p.position.y; $('#destZ').value = p.position.z;
          $('#destFacing').value = p.position.facing || 'FrontRight';
          $('#destWords').value = 'موقع ' + (p.username || '');
          updateDestPreview();
          toast('تم التقاط إحداثيات «' + p.username + '» — باقي تكتب الكلمة وتحفظ ✅');
        } else {
          switchTab('broadcast');
          $('#broadcastTarget').value = p.id;
          toast('اخترت الهمس إلى «' + p.username + '»');
        }
      });
    });
  }

  async function fetchPlayers(silent) {
    try {
      const data = await api('/api/players');
      renderPlayers(data.players || [], data.ok ? null : data.error);
      if (!silent && data.ok) toast('تم تحديث قائمة اللاعبين (' + (data.players || []).length + ') ✅');
      return data;
    } catch (e) {
      if (!silent) toast('تعذّر جلب اللاعبين: ' + e.message, true);
    }
  }

  function captureSelectedPlayer() {
    const id = $('#destPlayerPick').value;
    if (!id) return;
    const opt = $('#destPlayerPick').selectedOptions[0];
    const m = opt && opt.textContent.match(/\(([^)]+)\)/);
    if (!m) return;
    const parts = m[1].split(',').map(function (s) { return Number(s.trim()); });
    if (parts.length < 3) return;
    $('#destX').value = parts[0]; $('#destY').value = parts[1]; $('#destZ').value = parts[2];
    updateDestPreview();
    toast('تم ملء إحداثيات ' + opt.textContent.split('  (')[0] + ' ✅');
  }

  /* ============ المحاكي ============ */
  /* ============ سجل الأوامر الحقيقي + تنفيذ مباشر ============ */
  function renderCommandLog(items) {
    const body = $('#cmdLogBody');
    const count = $('#cmdLogCount');
    if (!body) return;
    const list = Array.isArray(items) ? items.slice().reverse() : [];
    if (count) count.textContent = String(list.length);
    if (!list.length) { body.innerHTML = '<tr><td colspan="5" class="empty">لا توجد أوامر منفّذة بعد.</td></tr>'; return; }
    body.innerHTML = list.slice(0, 80).map(function (e) {
      return '<tr>' +
        '<td>' + esc(e.time || '') + '</td>' +
        '<td>' + esc(e.user || '') + '</td>' +
        '<td dir="ltr">' + esc(e.text || '') + '</td>' +
        '<td>' + esc(e.kind || e.type || '') + '</td>' +
        '<td>' + (e.ok === false ? '❌' : '✅') + '</td>' +
      '</tr>';
    }).join('');
  }
  async function refreshCommandLog() {
    if (!IS_SERVER) return;
    try {
      const data = await api('/api/commands');
      if (data && data.ok) renderCommandLog(data.commands || []);
    } catch (e) { /* ignore */ }
  }

  /* ============ طلبات الحسابات + VIP + المشرفين ============ */
  async function refreshRequests() {
    if (!IS_SERVER || !window.__isOwner) return;
    try {
      const data = await api('/api/admin/requests');
      if (!data.ok) return;
      renderRequests(data);
    } catch (e) { /* not owner */ }
  }
  function renderRequests(data) {
    const card = $('#accountRequestsCard');
    if (!card) return;
    const pending = (data && data.pending) || [];
    const approved = (data && data.approved) || [];
    const t = $('#requestsTable');
    const head = '<thead><tr><th>الاسم</th><th>الحالة</th><th>إجراء</th></tr></thead><tbody>';
    const rows = pending.map(function (r) {
      return '<tr><td><strong>' + esc(r.username) + '</strong></td><td><span class="badge badge-warn">بانتظار الموافقة</span></td>' +
        '<td><div class="table-actions">' +
        '<button class="btn btn-primary btn-xs" data-req-approve="' + esc(r.username) + '">موافقة</button>' +
        '<button class="btn btn-danger btn-xs" data-req-reject="' + esc(r.username) + '">رفض</button>' +
        '</div></td></tr>';
    }).concat(approved.map(function (name) {
      return '<tr><td>' + esc(name) + '</td><td><span class="badge badge-on">مفعّل</span></td>' +
        '<td><button class="btn btn-danger btn-xs" data-req-remove="' + esc(name) + '">حذف</button></td></tr>';
    })).join('');
    t.innerHTML = head + (rows || '<tr><td colspan="3" class="muted">لا توجد طلبات حالياً.</td></tr>') + '</tbody>';
    const banner = $('#pendingBanner');
    if (banner) {
      banner.hidden = !pending.length;
      if (pending.length) $('#pendingBannerText').textContent = '🔔 يوجد ' + pending.length + ' طلب تفعيل حساب بانتظار موافقتك: ' + pending.map(function (p) { return p.username; }).join('، ');
    }
    t.querySelectorAll('[data-req-approve]').forEach(function (b) { b.addEventListener('click', async function(){ await api('/api/admin/approve',{username:b.dataset.reqApprove}); refreshRequests(); toast('تمت الموافقة ✅'); }); });
    t.querySelectorAll('[data-req-reject]').forEach(function (b) { b.addEventListener('click', async function(){ await api('/api/admin/reject',{username:b.dataset.reqReject}); refreshRequests(); toast('تم الرفض'); }); });
    t.querySelectorAll('[data-req-remove]').forEach(function (b) { b.addEventListener('click', async function(){ if(!confirm('حذف حساب '+b.dataset.reqRemove+'؟')) return; await api('/api/admin/remove-user',{username:b.dataset.reqRemove}); refreshRequests(); toast('تم حذف الحساب'); }); });
  }

  function renderAdminsVips() {
    config.settings = config.settings || {};
    config.settings.botAdmins = Array.isArray(config.settings.botAdmins) ? config.settings.botAdmins : [];
    config.settings.vipUsers = Array.isArray(config.settings.vipUsers) ? config.settings.vipUsers : [];
    const a = $('#adminsList'); const v = $('#vipsList');
    if (a) a.innerHTML = config.settings.botAdmins.length ? config.settings.botAdmins.map(function(n,i){
      return '<span class="chip">🛡️ ' + esc(n) + ' <button data-del-admin="'+i+'" style="background:none;border:none;color:#fff;cursor:pointer">✕</button></span>';
    }).join('') : '<span class="field-help">لا يوجد مشرفون بعد (المالك وحده يتحكم).</span>';
    if (v) v.innerHTML = config.settings.vipUsers.length ? config.settings.vipUsers.map(function(n,i){
      return '<span class="chip">? ' + esc(n) + ' <button data-del-vip="'+i+'" style="background:none;border:none;color:#fff;cursor:pointer">?</button></span>';
    }).join('') : '<span class="field-help">لا يوجد VIP بعد.</span>';
    if (a) a.querySelectorAll('[data-del-admin]').forEach(function(b){ b.addEventListener('click', function(){ config.settings.botAdmins.splice(Number(b.dataset.delAdmin),1); save(); renderAdminsVips(); }); });
    if (v) v.querySelectorAll('[data-del-vip]').forEach(function(b){ b.addEventListener('click', function(){ config.settings.vipUsers.splice(Number(b.dataset.delVip),1); save(); renderAdminsVips(); }); });
  }

  /* ============ خانة الرقصات المسماة + صانع الأوامر ============ */
  const FREE_LIST = Array.isArray(window.FREE_EMOTES) ? window.FREE_EMOTES : [];

  function applyServerStateConfig(state) {
    if (!state || !state.config) return;
    syncPending = false;
    config = clone(state.config);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(config)); } catch (e) {}
    renderAll();
    if (window.__isOwner) loadCatalog();
  }

  function renderNamedDances() {
    const box = $('#namedDanceList');
    const baseInput = $('#namedDanceBaseNumber');
    if (baseInput) {
      // أرقام الرقصات الأساسية = الأرقام الموجودة فعلاً في تبويب الرقصات
      const nums = config.dances.map(function (d) { return Number(String(d.words || '').split(/[،,]/)[0].trim()); }).filter(function (n) { return Number.isFinite(n) && n > 0; });
      if (nums.length) baseInput.max = String(Math.max.apply(null, nums));
      const hint = $('#namedDanceBaseHint');
      if (hint) {
        const maxNum = nums.length ? Math.max.apply(null, nums) : 417;
        hint.textContent = 'اكتب رقم الرقصة التي ستؤديها هذه الكلمة (من 1 إلى ' + maxNum + ') — نفس أرقام تبويب «الرقصات». مثال: تكتب «جوست» ورقم 12، وعندها «جوست» وحدها في الروم تؤدي الرقصة رقم 12 وتتكرر حتى «توقف».';
      }
    }
    if (!box) return;
    const named = config.dances.filter(function (d) { return d.namedCustom === true || d.repeat === true; });
    if (!named.length) {
      box.innerHTML = '<div class="empty-row">لا توجد رقصات مخصصة بعد — أضف أول رقصة باسمك بالأعلى 👆</div>';
      return;
    }
    box.innerHTML = '<div class="field-help" style="margin-bottom:8px"><strong>الرقصات المسماة المضافة (' + named.length + '):</strong> اكتب الاسم وحدَه في الروم لتتكرر حتى «توقف»</div>' +
      named.map(function (d) {
        const baseDef = config.dances.find(function (x) { return x !== d && x.emoteId === d.emoteId && !(x.namedCustom === true || x.repeat === true); });
        const baseNum = d.sourceNumber || (baseDef ? String(baseDef.words || '').split(/[،,]/)[0].trim() : '');
        return '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:8px 10px;margin-bottom:6px;border:1px solid rgba(255,255,255,.12);border-radius:10px">' +
          '<span class="badge badge-green">' + esc(wordsArray(d.words)[0] || '?') + '</span>' +
          '<strong>' + esc(d.name || '') + '</strong>' +
          (baseNum ? '<span class="badge">رقم الرقصة ' + esc(baseNum) + '</span>' : '') +
          '<code style="opacity:.75;font-size:12px">' + esc(d.emoteId || '') + '</code>' +
          '<span style="flex:1"></span>' +
          '<button class="btn btn-danger btn-sm" data-del-named="' + esc(d.id || '') + '">حذف</button>' +
          '</div>';
      }).join('');
    $$('[data-del-named]', box).forEach(function (b) {
      b.addEventListener('click', async function () {
        if (!confirm('حذف هذه الرقصة المسماة؟')) return;
        try {
          const r = await api('/api/commands/delete', { kind: 'dance', id: b.dataset.delNamed });
          if (r && r.state) applyServerStateConfig(r.state);
          toast('🗑️ تم حذف الرقصة', false);
        } catch (e) { toast(e.message, true); }
      });
    });
  }

  function initNamedDanceAndSmartUI() {
    if (!$('#btnAddNamedDance')) return;
    $('#btnAddNamedDance').addEventListener('click', async function () {
      const word = $('#namedDanceWord').value.trim();
      const baseNumber = (($('#namedDanceBaseNumber') || {}).value || '').trim();
      if (!word) { toast('اكتب الاسم أو الكلمة التي ستُكتب في الروم', true); return; }
      if (/\s/.test(word)) { toast('اكتب كلمة واحدة بلا مسافات (مثال: جوست)', true); return; }
      if (!/^\d{1,4}$/.test(baseNumber)) { toast('اكتب رقم الرقصة الأساسية (مثال: 12)', true); return; }
      const baseDef = config.dances.find(function (d) { return String(d.words || '').split(/[،,]/)[0].trim() === String(Number(baseNumber)); });
      if (!baseDef) { toast('لا توجد رقصة بالرقم ' + baseNumber + ' — اختر رقماً من 1 إلى ' + config.dances.length, true); return; }
      const btn = this;
      btn.disabled = true;
      try {
        const r = await api('/api/dances/named', {
          word: word,
          baseNumber: baseNumber,
          access: $('#namedDanceAccess').value
        });
        if (r && r.ok === false) throw new Error(r.error || 'تعذّر إضافة الرقصة');
        if (r && r.state) applyServerStateConfig(r.state);
        $('#namedDanceWord').value = '';
        $('#namedDanceBaseNumber').value = '';
        const em = (r && r.dance && r.dance.emoteId) || baseDef.emoteId;
        toast('💃 أُضيفت «' + word + '» → الرقصة رقم ' + baseNumber + ' (' + (baseDef.name || em) + ') وتتكرر حتى «توقف» ✅');
      } catch (e) { toast(e.message, true); }
      finally { btn.disabled = false; }
    });

    $('#btnFixPaidDances').addEventListener('click', async function () {
      try {
        const r = await api('/api/dances/fix-paid', {});
        if (r && r.state) applyServerStateConfig(r.state);
        toast((r.report && r.report[0]) || '✅ تم الفحص', false);
      } catch (e) { toast(e.message, true); }
    });

    const smartBox = $('#smartResult');
    async function smartRun(idea) {
      const txt = String(idea || '').trim();
      if (!txt) { toast('اكتب فكرتك أولاً', true); return; }
      if (smartBox) smartBox.textContent = '⏳ جاري فهم الفكرة وتنفيذها...';
      try {
        const r = await api('/api/commands/smart', { idea: txt });
        if (r && r.state) applyServerStateConfig(r.state);
        if (smartBox) smartBox.textContent = (r.report && r.report.length ? r.report.join('\n') : (r.error || '✅ تم التنفيذ فوراً'));
        toast(r.applied ? '🚀 نُفّذت الفكرة فوراً ✅' : 'ℹ️ ' + (r.report && r.report[0] ? r.report[0].slice(0, 90) : 'اكتب تفاصيل أكثر'), !r.applied);
      } catch (e) {
        if (smartBox) smartBox.textContent = '❌ ' + e.message;
        toast(e.message, true);
      }
    }
    $('#btnSmartRun').addEventListener('click', function () { smartRun($('#smartIdea').value); });
    $('#btnSmartClear').addEventListener('click', function () { $('#smartIdea').value = ''; if (smartBox) smartBox.textContent = 'اكتب فكرتك بالأعلى ثم اضغط «نفّذ الفكرة فوراً».'; });
    $$('[data-smart]').forEach(function (b) {
      b.addEventListener('click', function () { $('#smartIdea').value = b.dataset.smart; smartRun(b.dataset.smart); });
    });
    window.__smartRun = smartRun;
  }

  /* ============ إدارة عدة بوتات (للمالك فقط) ============ */
  let cachedBots = [];
  function renderBotList(bots) {
    if (!Array.isArray(bots)) return;
    cachedBots = bots;
    const cnt = $('#navBotCount'); if (cnt) cnt.textContent = String(bots.length);
    // تعبئة قائمة اختيار البوت في تبويب «إرسال رسالة للروم»
    const sel = $('#broadcastBot');
    if (sel) {
      const prev = sel.value || 'main';
      sel.innerHTML = bots.map(function (b) {
        const st = b.connected ? '🟢' : (b.running ? '🟡' : '⚪');
        return '<option value="' + esc(b.id) + '">' + (b.isMain ? '👑 ' : '🤖 ') + esc(b.name || b.id) + ' ' + st + (b.isMain ? ' (الرئيسي)' : '') + '</option>';
      }).join('') || '<option value="main">👑 البوت الرئيسي</option>';
      sel.value = bots.some(function (b) { return String(b.id) === prev; }) ? prev : 'main';
    }
    const box = $('#botListBox'); if (!box) return;
    box.innerHTML = bots.map(function (b) {
      const pill = b.connected ? '<span class="badge badge-green">🟢 متصل</span>' : (b.running ? '<span class="badge">🟡 جاري الاتصال</span>' : '<span class="badge">⚪ متوقف</span>');
      const id = esc(b.id || '');
      return '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:12px;margin-bottom:8px;border:1px solid rgba(255,255,255,.14);border-radius:12px">' +
        '<div style="min-width:170px"><strong>' + (b.isMain ? '👑 ' : '🤖 ') + esc(b.name || b.id) + (b.customConfig ? ' <span class="badge">إعدادات خاصة</span>' : '') + '</strong>' +
        '<div class="field-help">ID: ' + id + ' · Room: ' + esc(b.roomId || '—') + ' · Token: ' + esc(b.tokenPreview || '—') + ' · AutoStart: ' + (b.autoStart === false ? 'لا' : 'نعم') + '</div></div>' +
        pill +
        (b.error ? '<span class="field-help" style="color:#ff8b8b">' + esc(String(b.error).slice(0, 90)) + '</span>' : '') +
        '<span style="flex:1"></span>' +
        '<button class="btn btn-soft btn-sm" data-open-bot="' + id + '">⚙️ فتح البوت</button>' +
        '<button class="btn btn-primary btn-sm" data-bot-ctrl="' + id + '" data-act="start">▶ تشغيل</button>' +
        '<button class="btn btn-soft btn-sm" data-bot-ctrl="' + id + '" data-act="restart">🔄 إعادة</button>' +
        '<button class="btn btn-danger btn-sm" data-bot-ctrl="' + id + '" data-act="stop">■ إيقاف</button>' +
        (b.isMain ? '' : '<button class="btn btn-ghost btn-sm" data-bot-ctrl="' + id + '" data-act="delete">🗑 حذف</button>') +
        '</div>';
    }).join('');
    $$('[data-open-bot]', box).forEach(function (btn) {
      btn.addEventListener('click', function () { openBotPanel(btn.dataset.openBot); });
    });
    $$('[data-bot-ctrl]', box).forEach(function (btn) {
      btn.addEventListener('click', async function () {
        const id = btn.dataset.botCtrl, act = btn.dataset.act;
        if (act === 'delete' && !confirm('حذف هذا البوت نهائياً؟')) return;
        btn.disabled = true;
        try {
          const r = await api('/api/bots/control', { id: id, action: act });
          if (r && r.bots) renderBotList(r.bots);
          if (r && r.state) applyLiveState(r.state);
          if (act === 'delete' && botPanel.id === id) closeBotPanel();
          toast('✅ تم ' + (act === 'start' ? 'تشغيل' : act === 'stop' ? 'إيقاف' : act === 'restart' ? 'إعادة تشغيل' : 'حذف') + ' البوت', false);
        } catch (e) { toast(e.message, true); }
        finally { btn.disabled = false; }
      });
    });
    setBotPanelBadge();
  }

  function initMultiBotUI() {
    if (!$('#btnAddBot')) return;
    $('#btnAddBot').addEventListener('click', async function () {
      const name = $('#newBotName').value.trim();
      const token = $('#newBotToken').value.trim();
      const roomId = $('#newBotRoom').value.trim();
      if (!name || !token || !roomId) { toast('أدخل الاسم والتوكن و Room ID', true); return; }
      const btn = this; btn.disabled = true;
      try {
        const r = await api('/api/bots/add', { name: name, token: token, roomId: roomId });
        if (r && r.bots) renderBotList(r.bots);
        if (r && r.state) applyLiveState(r.state);
        $('#newBotName').value = ''; $('#newBotToken').value = ''; $('#newBotRoom').value = '';
        toast('🤖 أُضيف البوت «' + name + '»' + (r.started ? ' ويعمل الآن ✅' : ' — تحقق من البيانات'), !r.started);
      } catch (e) { toast(e.message, true); }
      finally { btn.disabled = false; }
    });
    $('#btnRefreshBots').addEventListener('click', async function () {
      try { const r = await api('/api/bots', {}); if (r && r.bots) renderBotList(r.bots); toast('✅ تحدّثت حالة البوتات'); }
      catch (e) { toast(e.message, true); }
    });
    $('#btnCopyBotEnv').addEventListener('click', async function () {
      try {
        const r = await api('/api/bots', {});
        const val = r.envHint || '[]';
        if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText('HIGHRISE_BOTS=' + val);
        prompt('ضع هذه القيمة في متغير البيئة HIGHRISE_BOTS على Render لتبقى البوتات دائماً:', 'HIGHRISE_BOTS=' + val);
      } catch (e) { toast(e.message, true); }
    });

    // ===== لوحة البوت الفردية =====
    const tabs = $('#botPanelTabs');
    if (tabs) $$('.bot-tab', tabs).forEach(function (b) {
      b.addEventListener('click', function () { switchBotPanelTab(b.dataset.botp); });
    });
    const btnReload = $('#btnBotpReload');
    if (btnReload) btnReload.addEventListener('click', async function () {
      if (!botPanel.id) return;
      try { await reloadBotPanel(false); toast('✅ أُعيد تحميل بيانات البوت'); } catch (e) { toast(e.message, true); }
    });
    const btnClose = $('#btnBotpClose');
    if (btnClose) btnClose.addEventListener('click', closeBotPanel);
    const btnSave = $('#btnBotpSave');
    if (btnSave) btnSave.addEventListener('click', saveBotPanel);
    const btnAddDest = $('#btnBotpAddDest');
    if (btnAddDest) btnAddDest.addEventListener('click', addBotDestination);
    const cmdSearch = $('#botpCmdSearch');
    if (cmdSearch) cmdSearch.addEventListener('input', renderBotCommands);
    const cmdFilter = $('#botpCmdFilter');
    if (cmdFilter) cmdFilter.addEventListener('change', renderBotCommands);
    const dSearch = $('#botpDanceSearch');
    if (dSearch) dSearch.addEventListener('input', function () { botDanceLimit = 60; renderBotDances(); });
    const panelCard = $('#botPanelCard');
    if (panelCard) {
      const onEdit = function (ev) {
        if (ev.target.closest('#botpCmdList, #botpDestList, #botpDanceList, #botpManagerPerms, #botpPaneAddFields')) return;
        markBotDirty();
      };
      panelCard.addEventListener('input', onEdit);
      panelCard.addEventListener('change', onEdit);
    }
    // ===== إضافة خانات من الأصل (لك فقط) =====
    const afSearch = $('#botpAddFieldSearch');
    if (afSearch) afSearch.addEventListener('input', renderBotAddFields);
    const afGroup = $('#botpAddFieldGroup');
    if (afGroup) afGroup.addEventListener('change', renderBotAddFields);
    const afSrc = $('#botpAddFieldSource');
    if (afSrc) afSrc.addEventListener('change', renderBotAddFields);
    const afAll = $('#btnBotpAddFieldAll');
    if (afAll) afAll.addEventListener('click', function () {
      const chks = $$('.bot-addfield-chk', $('#botpAddFieldList')).filter(function (c) { return !c.disabled; });
      if (!chks.length) { toast('كل الخانات المعروضة مضافة بالفعل', true); return; }
      const allOn = chks.every(function (c) { return c.checked; });
      chks.forEach(function (c) { c.checked = !allOn; c.closest('.bot-cmd-row').style.borderColor = !allOn ? 'rgba(255,79,163,.55)' : ''; });
      afAll.textContent = !allOn ? '☐ إلغاء تحديد الكل (' + chks.length + ')' : '☑️ تحديد كل المعروض (' + chks.length + ')';
    });
    const afAdd = $('#btnBotpAddFields');
    if (afAdd) afAdd.addEventListener('click', addSelectedBotFields);
    const nfAdd = $('#btnBotpNewFieldAdd');
    if (nfAdd) nfAdd.addEventListener('click', addNewCustomField);
  }

  /* ============ لوحة البوت الفردية: كل ما يخص بوتاً واحداً (الرئيسي أو أي بوت إضافي) ============ */
  const botPanel = { id: null, data: null, cfg: null, originals: null };
  let botDanceLimit = 60;
  const ROLE_DEFS = [
    { id: 'owner', label: '👑 المالك' },
    { id: 'manager', label: '🧑‍💼 إداري' },
    { id: 'moderator', label: '🛡️ المشرفين' },
    { id: 'vip', label: '⭐ VIP' },
    { id: 'public', label: '👤 اللاعبين العاديين' }
  ];
  const ACTION_LABELS_CLIENT = { fetch: '🤲 جلب لاعب', 'return': '↩️ إرجاع لاعب', hit: '👋 ضرب لاعب', take: '🚚 خذ (نقل لاعب إلى لاعب)', freeze: '🧊 تثبيت لاعب', unfreeze: '🔓 فك التثبيت/السجن', jail: '⛓️ سجن لاعب' };
  const ACTION_DESCS_CLIENT = {
    fetch: 'جلب <الاسم> — ينقل الشخص إلى مكانك بالضبط (نفس x/y/z) ويجعله يتجه إلى نفس اتجاهك',
    'return': 'ارجاع أو ارجاع <الاسم> — يرجع اللاعب إلى موقعه الأصلي قبل الجلب/الخذ',
    hit: 'ضرب <الاسم> — الضارب يسوي emote-slap في مكانه والهدف يسوي emote-deathdrop',
    take: 'خذ <اسم1> إلى <اسم2> — ينقل الشخص الأول إلى مكان الشخص الثاني بالضبط ويتجه إلى اتجاه من أمر بالانتقال',
    freeze: 'تثبيت <الاسم> — يجمد اللاعب في مكانه فلا يتحرك ولا يرقص حتى يُكتب «فك <الاسم>»',
    unfreeze: 'فك <الاسم> — يفك التثبيت أو السجن ويعيد للاعب قدرته على الحركة',
    jail: 'سجن <الاسم> — ينقل اللاعب لنقطة السجن المعزولة ويمنعه من الحركة حتى «فك <الاسم>»'
  };
  const MANAGER_PERM_DEFS = [
    { id: 'all', label: '⭐ كل الصلاحيات (كل الأوامر)' },
    { id: 'dances', label: '💃 الرقصات' },
    { id: 'teleports', label: '📍 الانتقالات' },
    { id: 'custom', label: '💬 الأوامر المخصصة' },
    { id: 'movement', label: '⬆️⬇️ فوق/تحت' },
    { id: 'danceList', label: '📜 قائمة الرقصات' },
    { id: 'fetch', label: '🤲 جلب' },
    { id: 'return', label: '↩️ إرجاع' },
    { id: 'hit', label: '👋 ضرب' },
    { id: 'take', label: '🚚 خذ' },
    { id: 'freeze', label: '🧊 التثبيت والفك' },
    { id: 'jail', label: '⛓️ السجن' },
    { id: 'admin', label: '🛡️ أوامر الإدارة (اضف/ازل مشرف وVIP واداري وانتقالات...)' }
  ];

  function normRoleList(list) {
    const out = [];
    (Array.isArray(list) ? list : [list]).forEach(function (r) {
      const s = normalize(r);
      let id = '';
      if (s === 'owner' || s === 'المالك') id = 'owner';
      else if (s === 'manager' || s === 'اداري') id = 'manager';
      else if (s === 'moderator' || s === 'admin' || s === 'مشرف' || s === 'المشرفين') id = 'moderator';
      else if (s === 'vip' || s === 'مميز') id = 'vip';
      else if (s === 'public' || s === 'عام' || s === 'everyone' || s === 'all' || s === '') id = 'public';
      if (id && out.indexOf(id) === -1) out.push(id);
    });
    if (!out.length) return ['public'];
    if (out.indexOf('public') !== -1) return ['public'];
    return out;
  }
  function rolesOfItem(item) {
    if (!item) return ['public'];
    if (Array.isArray(item.roles) && item.roles.length) return normRoleList(item.roles);
    return normRoleList([item.access || 'public']);
  }
  function accessOfRoles(roles) {
    const r = normRoleList(roles);
    if (r.indexOf('public') !== -1) return 'public';
    if (r.length === 1) {
      if (r[0] === 'owner') return 'owner';
      if (r[0] === 'vip') return 'vip';
      if (r[0] === 'moderator') return 'admin';
    }
    return 'vip';
  }
  function roleChecksHtml(roles) {
    const sel = normRoleList(roles);
    return ROLE_DEFS.map(function (r) {
      const on = sel.indexOf(r.id) !== -1;
      return '<label class="role-check' + (on ? ' on' : '') + '"><input type="checkbox" value="' + r.id + '"' + (on ? ' checked' : '') + ' /><span>' + r.label + '</span></label>';
    }).join('');
  }
  function readRolesFrom(container) {
    if (!container) return ['public'];
    const vals = $$('input[type="checkbox"]:checked', container).map(function (c) { return c.value; });
    return normRoleList(vals);
  }
  function wireRoleChecks(container, onChange) {
    if (!container) return;
    const all = $$('input[type="checkbox"]', container);
    all.forEach(function (chk) {
      chk.addEventListener('change', function () {
        if (chk.value === 'public' && chk.checked) all.forEach(function (o) { if (o !== chk) o.checked = false; });
        else if (chk.value !== 'public' && chk.checked) all.forEach(function (o) { if (o.value === 'public') o.checked = false; });
        all.forEach(function (o) { const lb = o.closest('.role-check'); if (lb) lb.classList.toggle('on', o.checked); });
        if (onChange) onChange(readRolesFrom(container));
      });
    });
  }
  function splitNames(v) {
    const out = [], seen = {};
    String(v || '').split(/[\n,،;]+/).forEach(function (x) {
      const n = x.trim().replace(/^[@#]/, '');
      if (!n) return;
      const k = n.toLowerCase();
      if (seen[k]) return;
      seen[k] = 1; out.push(n);
    });
    return out;
  }
  function ensureCfgShape(cfg) {
    cfg.bot = cfg.bot || {}; cfg.settings = cfg.settings || {}; cfg.movement = cfg.movement || {};
    cfg.dances = Array.isArray(cfg.dances) ? cfg.dances : [];
    cfg.destinations = Array.isArray(cfg.destinations) ? cfg.destinations : [];
    cfg.customCommands = Array.isArray(cfg.customCommands) ? cfg.customCommands : [];
    cfg.settings.actionCommands = cfg.settings.actionCommands || {};
    ['fetch', 'return', 'hit', 'take', 'freeze', 'unfreeze', 'jail'].forEach(function (k) {
      if (!cfg.settings.actionCommands[k]) cfg.settings.actionCommands[k] = { words: '', access: 'public', enabled: true };
    });
    cfg.settings.managers = Array.isArray(cfg.settings.managers) ? cfg.settings.managers : [];
    cfg.settings.botAdmins = Array.isArray(cfg.settings.botAdmins) ? cfg.settings.botAdmins : [];
    cfg.settings.vipUsers = Array.isArray(cfg.settings.vipUsers) ? cfg.settings.vipUsers : [];
    if (!cfg.settings.managerPerms || typeof cfg.settings.managerPerms !== 'object') cfg.settings.managerPerms = { all: true, perms: [] };
    if (!Array.isArray(cfg.settings.customFields)) cfg.settings.customFields = [];
    return cfg;
  }
  function markBotDirty() { const el = $('#botpDirtyHint'); if (el) el.textContent = '● تغييرات غير محفوظة — اضغط «حفظ وتطبيق»'; }
  function switchBotPanelTab(tab) {
    const card = $('#botPanelCard'); if (!card) return;
    $$('.bot-tab', card).forEach(function (b) { b.classList.toggle('active', b.dataset.botp === tab); });
    $$('.bot-pane', card).forEach(function (p) { p.classList.toggle('active', p.dataset.botp === tab); });
  }
  function setBotPanelBadge() {
    const el = $('#botPanelBadge'); if (!el) return;
    if (!botPanel.id) { el.innerHTML = ''; return; }
    const b = cachedBots.find(function (x) { return String(x.id) === String(botPanel.id); });
    if (!b) { el.innerHTML = ''; return; }
    el.innerHTML = b.connected ? '<span class="badge badge-green">🟢 متصل</span>' : (b.running ? '<span class="badge">🟡 جاري الاتصال</span>' : '<span class="badge">⚪ متوقف</span>');
  }
  function closeBotPanel() {
    const card = $('#botPanelCard'); if (card) card.hidden = true;
    botPanel.id = null; botPanel.data = null; botPanel.cfg = null;
  }
  async function openBotPanel(id) {
    try {
      botPanel.id = id;
      await reloadBotPanel(false);
      const r = botPanel.data;
      const card = $('#botPanelCard'); if (!card) return;
      card.hidden = false;
      $('#botPanelTitle').textContent = (r.isMain ? '👑 لوحة البوت الرئيسي — ' : '🤖 لوحة البوت — ') + (r.name || id);
      $('#botPanelDesc').textContent = r.isMain
        ? 'هذه كل إعدادات البوت الرئيسي: الإعدادات والمنافذ، الأوامر، الانتقالات، الترحيبات والوداع، الرتب والأعضاء، والرقصات والصلاحيات. أي تعديل هنا يُحفظ على الرئيسي ويُطبَّق فوراً.'
        : 'هذه كل الإعدادات الخاصة بالبوت «' + (r.name || id) + '» وحده: الإعدادات والمنافذ، الأوامر، الانتقالات، الترحيبات والوداع، الرتب والأعضاء، والرقصات والصلاحيات. تعديله لا يؤثر على باقي البوتات.';
      switchBotPanelTab('settings');
      card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (e) { toast('❌ ' + e.message, true); }
  }
  async function reloadBotPanel(silent) {
    if (!botPanel.id) return;
    const r = await api('/api/bots/config?id=' + encodeURIComponent(botPanel.id));
    if (!r || !r.ok) throw new Error((r && r.error) || 'تعذّر تحميل إعدادات البوت');
    botPanel.data = r;
    await loadBotOriginals();
    botPanel.cfg = ensureCfgShape(clone(r.config || {}));
    const isMain = !!r.isMain;
    const stEl = $('#botpAutoStart');
    if (stEl) { stEl.checked = isMain ? true : (r.autoStart !== false); stEl.disabled = isMain; }
    const hint = $('#botpTokenHint');
    if (hint) hint.textContent = r.tokenPreview ? ('التوكن الحالي: ' + r.tokenPreview + ' — اتركه فارغاً للإبقاء عليه') : 'اتركه فارغاً للإبقاء على التوكن الحالي';
    fillBotPanelForm();
    renderBotPanelAll();
    setBotPanelBadge();
    if (!silent) { const d = $('#botpDirtyHint'); if (d) d.textContent = ''; }
  }
  function fillBotPanelForm() {
    const r = botPanel.data, cfg = botPanel.cfg, st = cfg.settings, mv = cfg.movement, bt = cfg.bot;
    const set = function (sel, val) { const el = $(sel); if (el) el.value = val == null ? '' : val; };
    const chk = function (sel, val) { const el = $(sel); if (el) el.checked = !!val; };
    set('#botpName', r.name || bt.name || '');
    set('#botpRoom', r.isMain ? (bt.roomId || r.roomId || '') : (r.roomId || ''));
    set('#botpToken', '');
    set('#botpPrefix', st.prefix || '');
    set('#botpReplyMode', ['smart', 'whisper', 'room', 'off'].indexOf(st.replyMode) !== -1 ? st.replyMode : 'smart');
    set('#botpCooldown', Number(st.cooldownMs) || 0);
    set('#botpHelpTitle', bt.helpTitle || '');
    set('#botpHelpWords', st.helpWords || '');
    set('#botpStopWords', st.stopWords || '');
    set('#botpDanceListWords', st.danceListWords || '');
    set('#botpUpWords', mv.upWords || '');
    set('#botpDownWords', mv.downWords || '');
    set('#botpUpReply', mv.upReply || '');
    set('#botpDownReply', mv.downReply || '');
    set('#botpStepY', mv.stepY != null ? mv.stepY : 2);
    chk('#botpMoveEnabled', mv.enabled !== false);
    chk('#botpMoveRelative', mv.relative !== false);
    chk('#botpIgnoreWhispers', st.ignoreWhispers === true);
    chk('#botpLogPayloads', st.logPayloads === true);
    const mr = $('#botpMoveRoles');
    if (mr) { mr.innerHTML = roleChecksHtml(rolesOfItem({ roles: mv.roles, access: mv.access || 'public' })); wireRoleChecks(mr); }
    chk('#botpWelcomeOn', st.welcomeOnJoin !== false);
    chk('#botpWelcomeWhisper', st.welcomeWhisper === true);
    chk('#botpFarewellOn', st.farewellOnLeave !== false);
    set('#botpLegacyWelcome', bt.welcomeMessage || '');
    ['Owner', 'RoomOwner', 'Admin', 'Manager', 'Vip', 'Public'].forEach(function (k) {
      set('#botpWelcome' + k, st['welcome' + k] || '');
      set('#botpFarewell' + k, st['farewell' + k] || '');
    });
    set('#botpManagers', (st.managers || []).join('\n'));
    set('#botpAdmins', (st.botAdmins || []).join('\n'));
    set('#botpVips', (st.vipUsers || []).join('\n'));
    renderManagerPerms();
  }
  function renderManagerPerms() {
    const box = $('#botpManagerPerms'); if (!box) return;
    const mp = botPanel.cfg.settings.managerPerms || { all: true, perms: [] };
    const perms = Array.isArray(mp.perms) ? mp.perms : [];
    const allOn = mp.all !== false || perms.indexOf('all') !== -1;
    box.innerHTML = MANAGER_PERM_DEFS.map(function (p) {
      const on = allOn || perms.indexOf(p.id) !== -1;
      return '<label class="role-check' + (on ? ' on' : '') + '"><input type="checkbox" value="' + p.id + '"' + (on ? ' checked' : '') + ' /><span>' + p.label + '</span></label>';
    }).join('');
    const all = $$('input[type="checkbox"]', box);
    all.forEach(function (chk) {
      chk.addEventListener('change', function () {
        if (chk.value === 'all') all.forEach(function (o) { o.checked = chk.checked; });
        else all.forEach(function (o) { if (o.value === 'all') o.checked = all.every(function (x) { return x.value === 'all' || x.checked; }); });
        all.forEach(function (o) { const lb = o.closest('.role-check'); if (lb) lb.classList.toggle('on', o.checked); });
        markBotDirty();
      });
    });
  }
  function readManagerPerms() {
    const box = $('#botpManagerPerms'); if (!box) return { all: true, perms: [] };
    const vals = $$('input[type="checkbox"]:checked', box).map(function (c) { return c.value; });
    if (vals.indexOf('all') !== -1) return { all: true, perms: [] };
    return { all: false, perms: vals.filter(function (v) { return v !== 'all'; }) };
  }
  function applyBotPanelStatic() {
    const cfg = botPanel.cfg;
    const val = function (sel) { const el = $(sel); return el ? el.value.trim() : ''; };
    const chk = function (sel) { const el = $(sel); return !!(el && el.checked); };
    cfg.settings.prefix = val('#botpPrefix');
    cfg.settings.replyMode = val('#botpReplyMode') || 'smart';
    cfg.settings.cooldownMs = Math.max(0, Math.min(1500, Number(val('#botpCooldown')) || 0));
    cfg.bot.helpTitle = val('#botpHelpTitle');
    cfg.settings.helpWords = val('#botpHelpWords');
    cfg.settings.stopWords = val('#botpStopWords');
    cfg.settings.danceListWords = val('#botpDanceListWords');
    cfg.movement.upWords = val('#botpUpWords');
    cfg.movement.downWords = val('#botpDownWords');
    cfg.movement.upReply = val('#botpUpReply');
    cfg.movement.downReply = val('#botpDownReply');
    const sy = Number(val('#botpStepY')); cfg.movement.stepY = isFinite(sy) && sy > 0 ? sy : 2;
    cfg.movement.enabled = chk('#botpMoveEnabled');
    cfg.movement.relative = chk('#botpMoveRelative');
    const mr = readRolesFrom($('#botpMoveRoles'));
    cfg.movement.roles = mr; cfg.movement.access = accessOfRoles(mr);
    cfg.settings.ignoreWhispers = chk('#botpIgnoreWhispers');
    cfg.settings.logPayloads = chk('#botpLogPayloads');
    cfg.settings.welcomeOnJoin = chk('#botpWelcomeOn');
    cfg.settings.welcomeWhisper = chk('#botpWelcomeWhisper');
    cfg.settings.farewellOnLeave = chk('#botpFarewellOn');
    const legacy = $('#botpLegacyWelcome');
    if (legacy) cfg.bot.welcomeMessage = legacy.value;
    ['Owner', 'RoomOwner', 'Admin', 'Manager', 'Vip', 'Public'].forEach(function (k) {
      const w = $('#botpWelcome' + k); if (w) cfg.settings['welcome' + k] = w.value;
      const f = $('#botpFarewell' + k); if (f) cfg.settings['farewell' + k] = f.value;
    });
    cfg.settings.managers = splitNames($('#botpManagers') ? $('#botpManagers').value : '');
    cfg.settings.botAdmins = splitNames($('#botpAdmins') ? $('#botpAdmins').value : '');
    cfg.settings.vipUsers = splitNames($('#botpVips') ? $('#botpVips').value : '');
    cfg.settings.managerPerms = readManagerPerms();
    const nm = val('#botpName'); if (nm) cfg.bot.name = nm;
  }
  /* ============ إضافة خانات من البوت الأصلي / الموقع الأصلي (للمالك فقط — لكل بوت على حدة) ============ */
  const BOT_FIELD_GROUPS = { bot: '🤖 هوية البوت', settings: '⚙️ الإعدادات', replies: '💬 الكلمات والردود', welcome: '👋 الترحيب والوداع', move: '⬆️ الحركة', custom: '🧩 خانات من عندك', misc: '📦 أخرى' };
  const BOT_FIELD_LABELS = {
    'settings.permissionsMode': 'وضع الصلاحيات (الجميع / المصرّح لهم فقط)',
    'settings.ownerAlwaysAllowed': 'السماح الدائم للمالك',
    'settings.autoRestart': 'إعادة التشغيل التلقائي عند الخطأ',
    'settings.danceAliases': 'بادئات أوامر الرقص (رقصة / رقص / dance)',
    'settings.teleportAliases': 'بادئات أوامر الانتقال (روح / اذهب / tp)',
    'settings.danceRepeatMs': 'مدة تكرار الرقص بالملي ثانية',
    'settings.teleportReply': 'الرد على أوامر الانتقال',
    'settings.maxDancesPerUser': 'أقصى عدد رقصات للاعب',
    'movement.sensitive': 'حساسية الحركة (فوق/تحت)',
    'movement.minY': 'أدنى ارتفاع مسموح (Y)',
    'movement.maxY': 'أعلى ارتفاع مسموح (Y)',
    'movement.teleportEmote': 'تشغيل إيموت بعد الانتقال',
    'movement.teleportEmoteId': 'إيموت الانتقال',
    'movement.upTarget': 'هدف الصعود (فوق)',
    'movement.downTarget': 'هدف النزول (تحت)'
  };
  // الحقول التي لها خانات ثابتة جاهزة في اللوحة (لا نكرّرها في قائمة الإضافة)
  const BOT_FIELD_FIXED = {
    'bot.name': 1, 'bot.roomId': 1, 'bot.token': 1, 'bot.ownerUsername': 1, 'bot.helpTitle': 1, 'bot.welcomeMessage': 1,
    'settings.prefix': 1, 'settings.replyMode': 1, 'settings.cooldownMs': 1, 'settings.helpWords': 1, 'settings.stopWords': 1,
    'settings.danceListWords': 1, 'settings.ignoreWhispers': 1, 'settings.logPayloads': 1, 'settings.welcomeOnJoin': 1,
    'settings.welcomeWhisper': 1, 'settings.farewellOnLeave': 1, 'settings.botAdmins': 1, 'settings.managers': 1,
    'settings.vipUsers': 1, 'settings.managerPerms': 1, 'settings.allowedUsers': 1, 'settings.userPermissions': 1,
    'settings.customFields': 1, 'movement.enabled': 1, 'movement.relative': 1, 'movement.stepY': 1, 'movement.upWords': 1,
    'movement.downWords': 1, 'movement.upReply': 1, 'movement.downReply': 1, 'movement.roles': 1, 'movement.access': 1
  };
  function isFixedFieldPath(path) {
    if (BOT_FIELD_FIXED[path]) return true;
    if (/^settings\._/.test(path)) return true;
    if (/^settings\.actionCommands(\.|$)/.test(path)) return true;
    if (/^settings\.(welcome|farewell)(Owner|RoomOwner|Admin|Manager|Vip|Public)$/.test(path)) return true;
    return false;
  }
  function fieldGroupOf(path) {
    if (/^bot\.welcome/i.test(path)) return 'welcome';
    if (/^bot\./.test(path)) return 'bot';
    if (/^movement\./.test(path)) return 'move';
    if (/^settings\.(welcome|farewell)/i.test(path)) return 'welcome';
    if (/^settings\.custom\./.test(path) || /^settings\.extra\./.test(path)) return 'custom';
    if (/^settings\.(.*Words|.*Aliases|prefix|replyMode|cooldownMs|teleportReply|danceRepeatMs)$/.test(path)) return 'replies';
    if (/^settings\./.test(path)) return 'settings';
    return 'misc';
  }
  function fieldLabelOf(path) { return BOT_FIELD_LABELS[path] || path; }
  function clearPath(obj, path) {
    const keys = String(path || '').split('.');
    let cur = obj;
    for (let i = 0; i < keys.length - 1; i++) { if (!cur || typeof cur !== 'object') return; cur = cur[keys[i]]; }
    if (cur && typeof cur === 'object') delete cur[keys[keys.length - 1]];
  }
  async function loadBotOriginals() {
    let main = null;
    try {
      const r = await api('/api/bots/config?id=main');
      if (r && r.ok && r.config) main = r.config;
    } catch (e) {}
    botPanel.originals = { main: main || {}, defaults: (window.DEFAULT_CONFIG ? clone(window.DEFAULT_CONFIG) : {}) };
  }
  function flatOriginalFields(obj, source, out) {
    ['bot', 'settings', 'movement'].forEach(function (sec) {
      const o = obj && obj[sec];
      if (!o || typeof o !== 'object') return;
      Object.keys(o).forEach(function (k) {
        const v = o[k], path = sec + '.' + k;
        if (v === null || typeof v === 'object') return; // المصفوفات/الكائنات لها خاناتها الخاصة
        if (isFixedFieldPath(path)) return;
        if (!out[path]) out[path] = { path: path, values: {}, value: v, chosen: source };
        out[path].values[source] = v;
        if (source === 'main' || out[path].chosen === source) { out[path].chosen = source; out[path].value = v; }
      });
    });
    return out;
  }
  function buildBotFieldCatalog() {
    const out = {};
    const defaults = window.DEFAULT_CONFIG ? clone(window.DEFAULT_CONFIG) : {};
    flatOriginalFields(defaults, 'defaults', out);
    const main = (botPanel.originals && botPanel.originals.main) || null;
    if (main) flatOriginalFields(main, 'main', out);
    return out;
  }
  function fieldValueForSource(cat, path, src) {
    const e = cat[path];
    if (!e) return undefined;
    if (e.values[src] !== undefined) return clone(e.values[src]);
    if (e.values.main !== undefined) return clone(e.values.main);
    if (e.values.defaults !== undefined) return clone(e.values.defaults);
    return clone(e.value);
  }
  function originalValueForField(path) {
    const main = (botPanel.originals && botPanel.originals.main) || null;
    const d = window.DEFAULT_CONFIG || null;
    const mv = main ? getPath(main, path) : undefined;
    if (mv !== undefined) return clone(mv);
    const dv = d ? getPath(d, path) : undefined;
    if (dv !== undefined) return clone(dv);
    return undefined;
  }
  function ensureCustomFields(cfg) {
    cfg.settings.customFields = Array.isArray(cfg.settings.customFields) ? cfg.settings.customFields : [];
    return cfg.settings.customFields;
  }
  // تُطبَّق الخانات المضافة على إعدادات هذا البوت قبل الحفظ: المفعّلة تأخذ قيمتها، والمعطّلة تعود لقيمة الأصل
  function applyCustomFieldsToCfg(cfg) {
    const list = Array.isArray(cfg.settings.customFields) ? cfg.settings.customFields : [];
    list.forEach(function (cf) {
      if (!cf || !cf.key) return;
      if (cf.enabled === false) {
        const orig = originalValueForField(cf.key);
        if (orig !== undefined) setPath(cfg, cf.key, orig);
        else clearPath(cfg, cf.key);
      } else {
        setPath(cfg, cf.key, clone(cf.value));
      }
    });
  }
  function renderBotAddFields() {
    const box = $('#botpAddFieldList'); if (!box || !botPanel.cfg) return;
    const cat = buildBotFieldCatalog();
    const added = ensureCustomFields(botPanel.cfg);
    const addedKeys = {};
    added.forEach(function (cf) { if (cf && cf.key) addedKeys[cf.key] = true; });
    const src = $('#botpAddFieldSource') ? $('#botpAddFieldSource').value : 'main';
    const allKeys = Object.keys(cat);
    const groupSel = $('#botpAddFieldGroup');
    if (groupSel) {
      const prev = groupSel.value;
      const groups = [];
      allKeys.forEach(function (k) { const g = fieldGroupOf(k); if (groups.indexOf(g) === -1) groups.push(g); });
      groupSel.innerHTML = '<option value="">كل الأقسام (' + allKeys.length + ')</option>' + groups.map(function (g) { return '<option value="' + g + '">' + esc(BOT_FIELD_GROUPS[g] || g) + '</option>'; }).join('');
      groupSel.value = groups.indexOf(prev) !== -1 ? prev : '';
    }
    const group = groupSel ? groupSel.value : '';
    const q = normalize($('#botpAddFieldSearch') ? $('#botpAddFieldSearch').value : '');
    const qRev = Array.from(q).reverse().join('');
    const keys = allKeys.filter(function (k) {
      if (group && fieldGroupOf(k) !== group) return false;
      if (!q) return true;
      const hay = normalize(fieldLabelOf(k) + ' ' + k + ' ' + String(cat[k].value == null ? '' : cat[k].value).slice(0, 90));
      return hay.indexOf(q) !== -1 || hay.indexOf(qRev) !== -1;
    });
    const availCount = keys.filter(function (k) { return !addedKeys[k]; }).length;
    const cnt = $('#botpAddFieldCount');
    if (cnt) cnt.textContent = 'الخانات الأصلية المتاحة: ' + keys.length + ' (غير مضافة بعد: ' + availCount + ')' + (added.length ? ' · مضافة ومفعّلة عند هذا البوت: ' + added.length : '') + ' — اختر ما تريد ثم اضغط «إضافة الخانات المحددة إلى هذا البوت».';
    const chkAll = $('#btnBotpAddFieldAll');
    if (chkAll) chkAll.textContent = '☑️ تحديد كل المعروض (' + availCount + ')';
    if (!keys.length) { box.innerHTML = '<div class="bot-muted-note">لا توجد خانات أصلية مطابقة لبحثك. جرّب كلمة أخرى، أو أضف خانة جديدة باسم وقيمة من عندك من الأسفل.</div>'; return; }
    box.innerHTML = keys.map(function (k) {
      const e = cat[k];
      const val = fieldValueForSource(cat, k, src);
      const isAdded = !!addedKeys[k];
      const srcBadge = (e.values.main !== undefined && e.values.defaults !== undefined) ? 'الأصلي + الموقع' : (e.values.main !== undefined ? 'البوت الأصلي' : 'الموقع الأصلي');
      return '<label class="bot-cmd-row' + (isAdded ? ' off' : '') + '" style="flex-direction:row;align-items:center;gap:12px;cursor:pointer">' +
        '<input type="checkbox" class="bot-addfield-chk" value="' + esc(k) + '"' + (isAdded ? ' checked disabled' : '') + ' style="width:18px;height:18px;accent-color:var(--pink);flex:0 0 auto" />' +
        '<div style="flex:1;min-width:0">' +
        '<strong>' + esc(fieldLabelOf(k)) + '</strong> <span class="badge">' + esc(BOT_FIELD_GROUPS[fieldGroupOf(k)] || '') + '</span> <span class="badge">' + esc(srcBadge) + '</span>' + (isAdded ? ' <span class="badge badge-green">مضافة ومفعّلة ✓</span>' : '') +
        '<div class="field-help" style="word-break:break-word"><span class="mono" dir="ltr">' + esc(k) + '</span> = ' + esc(String(val == null ? '' : val).slice(0, 90) || '(فارغ)') + '</div>' +
        '</div></label>';
    }).join('');
  }
  function addSelectedBotFields() {
    if (!botPanel.cfg) return;
    const cfg = botPanel.cfg;
    const cat = buildBotFieldCatalog();
    const added = ensureCustomFields(cfg);
    const src = $('#botpAddFieldSource') ? $('#botpAddFieldSource').value : 'main';
    const chosen = $$('.bot-addfield-chk:checked', $('#botpAddFieldList')).filter(function (c) { return !c.disabled; }).map(function (c) { return c.value; });
    if (!chosen.length) { toast('حدّد خانة واحدة على الأقل من القائمة أولاً (أو استخدم «تحديد كل المعروض»)', true); return; }
    let n = 0;
    chosen.forEach(function (path) {
      const e = cat[path]; if (!e) return;
      if (added.some(function (cf) { return cf && cf.key === path; })) return;
      const val = fieldValueForSource(cat, path, src);
      added.push({ id: uid('cf'), key: path, label: fieldLabelOf(path), group: fieldGroupOf(path), enabled: true, value: val, from: e.values.main !== undefined ? 'main' : 'defaults' });
      setPath(cfg, path, clone(val));
      n++;
    });
    markBotDirty();
    renderBotAddFields();
    renderBotCustomFields();
    if (n) toast('✅ أُضيفت ' + n + ' خانة إلى هذا البوت وأصبحت مفعّلة — اضغط «حفظ وتطبيق» لتثبيتها');
  }
  function addNewCustomField() {
    if (!botPanel.cfg) return;
    const nameEl = $('#botpNewFieldName'), valEl = $('#botpNewFieldValue');
    const rawName = nameEl ? nameEl.value.trim() : '';
    if (!rawName) { toast('اكتب اسم الخانة أولاً', true); return; }
    const rawVal = valEl ? valEl.value : '';
    let key;
    if (/^(bot|settings|movement)\.[A-Za-z0-9_.\-]+$/.test(rawName)) key = rawName;
    else key = 'settings.custom.' + rawName.replace(/\s+/g, '_').replace(/\./g, '_');
    const added = ensureCustomFields(botPanel.cfg);
    const exists = added.find(function (cf) { return cf && cf.key === key; });
    let v = rawVal;
    const tv = rawVal.trim();
    if (/^(true|false)$/i.test(tv)) v = /^true$/i.test(tv);
    else if (/^-?\d+(\.\d+)?$/.test(tv)) v = Number(tv);
    if (exists) { exists.label = rawName; exists.value = v; exists.enabled = true; }
    else added.push({ id: uid('cf'), key: key, label: rawName, group: fieldGroupOf(key), enabled: true, value: v, from: 'manual' });
    setPath(botPanel.cfg, key, v);
    if (nameEl) nameEl.value = ''; if (valEl) valEl.value = '';
    markBotDirty(); renderBotAddFields(); renderBotCustomFields();
    toast('✅ أُضيفت الخانة «' + rawName + '» وأصبحت مفعّلة في هذا البوت — اضغط «حفظ وتطبيق»');
  }
  function renderBotCustomFields() {
    const box = $('#botpCustomFields'); if (!box || !botPanel.cfg) return;
    const cfg = botPanel.cfg;
    const added = ensureCustomFields(cfg);
    if (!added.length) { box.innerHTML = '<div class="bot-muted-note">لا توجد خانات مضافة لهذا البوت بعد — اختر من القائمة أعلاه أو أضف خانة جديدة، وستظهر هنا وتكون مفعّلة.</div>'; return; }
    box.innerHTML = added.map(function (cf, i) {
      const v = cf.value, t = typeof v;
      const fromLabel = cf.from === 'main' ? 'منسوخة من البوت الأصلي' : cf.from === 'defaults' ? 'منسوخة من الموقع الأصلي' : 'مضافة من عندك';
      let input;
      if (t === 'boolean') input = '<label class="bot-check"><input type="checkbox" data-cf="value"' + (v ? ' checked' : '') + ' /> مفعّلة (true)</label>';
      else if (t === 'number') input = '<input type="number" step="any" data-cf="value" value="' + esc(v) + '" />';
      else if (String(v == null ? '' : v).length > 70) input = '<textarea rows="3" data-cf="value">' + esc(v == null ? '' : v) + '</textarea>';
      else input = '<input type="text" data-cf="value" value="' + esc(v == null ? '' : v) + '" />';
      return '<div class="bot-cmd-row' + (cf.enabled === false ? ' off' : '') + '" data-cf-idx="' + i + '">' +
        '<div class="bot-cmd-top"><strong>🧩 ' + esc(cf.label || cf.key) + '</strong>' +
        '<span class="badge">' + esc(fromLabel) + '</span>' +
        '<span class="field-help mono" dir="ltr">' + esc(cf.key) + '</span><span style="flex:1"></span>' +
        '<label class="bot-check"><input type="checkbox" data-cf="enabled"' + (cf.enabled !== false ? ' checked' : '') + ' /> مفعّلة في هذا البوت</label>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-cf-del="' + i + '">🗑 حذف الخانة</button></div>' +
        '<div class="form-row" style="margin:0"><label>قيمة الخانة (تُطبَّق على هذا البوت وحده)</label>' + input + '</div>' +
        '</div>';
    }).join('');
    $$('[data-cf-idx]', box).forEach(function (row) {
      const cf = added[Number(row.dataset.cfIdx)]; if (!cf) return;
      const en = $('input[data-cf="enabled"]', row);
      if (en) en.addEventListener('change', function () {
        cf.enabled = en.checked; row.classList.toggle('off', !en.checked);
        if (cf.enabled) setPath(cfg, cf.key, clone(cf.value));
        else { const orig = originalValueForField(cf.key); if (orig !== undefined) setPath(cfg, cf.key, orig); }
        markBotDirty();
      });
      const inp = $('[data-cf="value"]', row);
      if (inp) {
        const handler = function () {
          let nv;
          if (inp.type === 'checkbox') nv = inp.checked;
          else if (typeof cf.value === 'number') { nv = Number(inp.value); if (!isFinite(nv)) nv = 0; }
          else nv = inp.value;
          cf.value = nv;
          if (cf.enabled !== false) setPath(cfg, cf.key, clone(nv));
          markBotDirty();
        };
        inp.addEventListener('input', handler);
        inp.addEventListener('change', handler);
      }
      const del = $('[data-cf-del]', row);
      if (del) del.addEventListener('click', function () {
        if (!confirm('حذف الخانة «' + (cf.label || cf.key) + '» من هذا البوت؟ (سيعود الأمر لقيمة الأصل عند الحفظ)')) return;
        const orig = originalValueForField(cf.key);
        if (orig !== undefined) setPath(cfg, cf.key, clone(orig));
        else clearPath(cfg, cf.key);
        added.splice(Number(row.dataset.cfIdx), 1);
        markBotDirty(); renderBotCustomFields(); renderBotAddFields();
      });
    });
  }

  async function saveBotPanel() {
    if (!botPanel.id || !botPanel.cfg) { toast('افتح بوتاً أولاً', true); return; }
    const btn = $('#btnBotpSave'); if (btn) btn.disabled = true;
    try {
      applyBotPanelStatic();
      applyCustomFieldsToCfg(botPanel.cfg);
      const cfg = clone(botPanel.cfg);
      const id = botPanel.id;
      const name = (($('#botpName') ? $('#botpName').value.trim() : '') || botPanel.data.name || id);
      const room = ($('#botpRoom') ? $('#botpRoom').value.trim() : '');
      const tok = ($('#botpToken') ? $('#botpToken').value.trim() : '');
      let last = null;
      if (id === 'main') {
        if (room) cfg.bot.roomId = room;
        if (tok) cfg.bot.token = tok;
        last = await api('/api/bots/config', { id: 'main', config: cfg });
        if (!last || !last.ok) throw new Error((last && last.error) || 'تعذّر حفظ إعدادات البوت الرئيسي');
      } else {
        last = await api('/api/bots/config', { id: id, name: name, config: cfg });
        if (!last || !last.ok) throw new Error((last && last.error) || 'تعذّر حفظ إعدادات البوت');
        const patch = { id: id };
        let needUpdate = false;
        if (name !== (botPanel.data.name || '')) { patch.name = name; needUpdate = true; }
        if (room && room !== (botPanel.data.roomId || '')) { patch.roomId = room; needUpdate = true; }
        if (tok) { patch.token = tok; needUpdate = true; }
        const auto = $('#botpAutoStart') ? $('#botpAutoStart').checked : true;
        if (auto !== (botPanel.data.autoStart !== false)) { patch.autoStart = auto; needUpdate = true; }
        if (needUpdate) {
          const u = await api('/api/bots/update', patch);
          if (!u || !u.ok) throw new Error((u && u.error) || 'حُفظت الإعدادات لكن تعذّر تحديث بيانات البوت');
          if (u.bots) renderBotList(u.bots);
          if (u.state) applyLiveState(u.state);
        }
      }
      if (last.bots) renderBotList(last.bots);
      if (last.state) applyLiveState(last.state);
      toast('✅ حُفظت كل تعديلات البوت «' + name + '» وطُبّقت فوراً');
      await reloadBotPanel(true);
      const d = $('#botpDirtyHint'); if (d) d.textContent = '✓ محفوظ ومطبَّق';
      if (id === 'main') await reloadServerConfig(true);
    } catch (e) { toast('❌ ' + e.message, true); }
    finally { if (btn) btn.disabled = false; }
  }

  function renderBotPanelAll() {
    renderBotCommands();
    renderBotDestinations();
    renderBotDances();
    renderBotAddFields();
    renderBotCustomFields();
  }

  function renderBotCommands() {
    const box = $('#botpCmdList'); if (!box || !botPanel.cfg) return;
    const cfg = botPanel.cfg;
    const q = normalize($('#botpCmdSearch') ? $('#botpCmdSearch').value : '');
    const qRev = Array.from(q).reverse().join('');
    const filter = $('#botpCmdFilter') ? $('#botpCmdFilter').value : 'all';
    let items = [];
    if (filter === 'all' || filter === 'system') {
      ['fetch', 'return', 'hit', 'take', 'freeze', 'unfreeze', 'jail'].forEach(function (k) {
        if (!cfg.settings.actionCommands[k]) cfg.settings.actionCommands[k] = { words: '', access: 'public', enabled: true };
        items.push({ type: 'action', key: k, ref: cfg.settings.actionCommands[k] });
      });
    }
    if (filter === 'all' || filter === 'custom') {
      (cfg.customCommands || []).forEach(function (c, i) { items.push({ type: 'custom', idx: i, ref: c }); });
    }
    if (filter === 'all' || filter === 'dest') {
      (cfg.destinations || []).forEach(function (d, i) { items.push({ type: 'dest', idx: i, ref: d }); });
    }
    items = items.filter(function (it) {
      if (!q) return true;
      const title = it.type === 'action' ? (ACTION_LABELS_CLIENT[it.key] || it.key) : (it.ref.name || '');
      const hay = normalize(title + ' ' + (it.ref.words || '') + ' ' + it.type + ' ' + (it.ref.emoteId || ''));
      return hay.indexOf(q) !== -1 || hay.indexOf(qRev) !== -1;
    });
    const cntEl = $('#botpCmdCount'); if (cntEl) cntEl.textContent = items.length + ' أمر معروض';
    if (!items.length) { box.innerHTML = '<div class="bot-muted-note">لا توجد أوامر مطابقة للبحث.</div>'; return; }
    box.innerHTML = items.map(function (it, n) {
      const r = it.ref, roles = rolesOfItem(r), t = it.type;
      let title = '', badge = '', desc = '', extraField = '<div></div>';
      if (t === 'action') { title = ACTION_LABELS_CLIENT[it.key] || it.key; badge = 'إجراء'; desc = ACTION_DESCS_CLIENT[it.key] || ''; }
      else if (t === 'custom') {
        title = '💬 ' + (r.name || 'أمر مخصص'); badge = 'مخصص'; desc = 'أمر مخصص برد نصي';
        extraField = '<div class="form-row" style="margin:0"><label>الرد</label><input type="text" data-f="reply" value="' + esc(r.reply || '') + '" /></div>';
      } else {
        title = '📍 ' + (r.name || 'انتقال'); badge = 'انتقال'; desc = 'إحداثيات (' + [r.x, r.y, r.z].join(', ') + ')';
      }
      return '<div class="bot-cmd-row' + (r.enabled === false ? ' off' : '') + '" data-cmd-idx="' + n + '">' +
        '<div class="bot-cmd-top"><strong>' + esc(title) + '</strong><span class="badge">' + badge + '</span>' +
        (desc ? '<span class="field-help">' + esc(desc) + '</span>' : '') + '<span style="flex:1"></span>' +
        '<label class="bot-check"><input type="checkbox" data-f="enabled"' + (r.enabled !== false ? ' checked' : '') + ' /> مفعّل</label></div>' +
        '<div class="bot-cmd-fields">' +
        (t === 'action' ? '' : '<div class="form-row" style="margin:0"><label>الاسم</label><input type="text" data-f="name" value="' + esc(r.name || '') + '" /></div>') +
        '<div class="form-row" style="margin:0"><label>الكلمات (افصل بفاصلة)</label><input type="text" data-f="words" value="' + esc(r.words || '') + '" /></div>' +
        extraField + '</div>' +
        '<div class="bot-role-line"><small>لمن هذا الأمر؟</small><div class="role-checks" data-f="roles">' + roleChecksHtml(roles) + '</div></div>' +
        '</div>';
    }).join('');
    $$('.bot-cmd-row', box).forEach(function (row) {
      const it = items[Number(row.dataset.cmdIdx)]; if (!it) return;
      const r = it.ref;
      const en = $('input[data-f="enabled"]', row);
      if (en) en.addEventListener('change', function () { r.enabled = en.checked; row.classList.toggle('off', !r.enabled); markBotDirty(); });
      $$('input[type="text"]', row).forEach(function (inp) {
        inp.addEventListener('input', function () {
          const f = inp.dataset.f;
          if (f === 'name') r.name = inp.value;
          else if (f === 'words') r.words = inp.value;
          else if (f === 'reply') r.reply = inp.value;
          markBotDirty();
        });
      });
      const rc = $('[data-f="roles"]', row);
      if (rc) wireRoleChecks(rc, function (roles) { r.roles = roles; r.access = accessOfRoles(roles); markBotDirty(); });
    });
  }

  function renderBotDestinations() {
    const box = $('#botpDestList'); if (!box || !botPanel.cfg) return;
    const cfg = botPanel.cfg;
    if (!cfg.destinations.length) { box.innerHTML = '<div class="bot-muted-note">لا توجد انتقالات بعد — اضغط «إضافة انتقال جديد».</div>'; return; }
    const FACINGS = ['FrontRight', 'FrontLeft', 'BackRight', 'BackLeft'];
    box.innerHTML = cfg.destinations.map(function (d, i) {
      const roles = rolesOfItem(d);
      return '<div class="bot-cmd-row bot-dest-row' + (d.enabled === false ? ' off' : '') + '" data-dest-idx="' + i + '">' +
        '<div class="bot-cmd-top"><strong>📍 ' + esc(d.name || 'انتقال') + '</strong>' +
        '<span class="field-help">(' + esc([d.x, d.y, d.z].join(', ')) + ') · ' + esc(d.facing || 'FrontRight') + '</span><span style="flex:1"></span>' +
        '<label class="bot-check"><input type="checkbox" data-f="enabled"' + (d.enabled !== false ? ' checked' : '') + ' /> مفعّل</label>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-dest-del="' + i + '">🗑 حذف</button></div>' +
        '<div class="bot-cmd-fields">' +
        '<div class="form-row" style="margin:0"><label>الاسم</label><input type="text" data-f="name" value="' + esc(d.name || '') + '" /></div>' +
        '<div class="form-row" style="margin:0"><label>الكلمات (افصل بفاصلة)</label><input type="text" data-f="words" value="' + esc(d.words || '') + '" /></div>' +
        '<div class="form-row" style="margin:0"><label>X</label><input type="number" step="0.1" data-f="x" value="' + esc(d.x != null ? d.x : 0) + '" /></div>' +
        '<div class="form-row" style="margin:0"><label>Y</label><input type="number" step="0.1" data-f="y" value="' + esc(d.y != null ? d.y : 0) + '" /></div>' +
        '<div class="form-row" style="margin:0"><label>Z</label><input type="number" step="0.1" data-f="z" value="' + esc(d.z != null ? d.z : 0) + '" /></div>' +
        '<div class="form-row" style="margin:0"><label>الاتجاه</label><select data-f="facing">' + FACINGS.map(function (f) { return '<option value="' + f + '"' + ((d.facing || 'FrontRight') === f ? ' selected' : '') + '>' + f + '</option>'; }).join('') + '</select></div>' +
        '</div>' +
        '<div class="bot-role-line"><small>لمن هذا الانتقال؟</small><div class="role-checks" data-f="roles">' + roleChecksHtml(roles) + '</div></div>' +
        '</div>';
    }).join('');
    $$('.bot-dest-row', box).forEach(function (row) {
      const d = cfg.destinations[Number(row.dataset.destIdx)]; if (!d) return;
      const en = $('input[data-f="enabled"]', row);
      if (en) en.addEventListener('change', function () { d.enabled = en.checked; row.classList.toggle('off', !d.enabled); markBotDirty(); });
      $$('input[type="text"], input[type="number"]', row).forEach(function (inp) {
        inp.addEventListener('input', function () {
          const f = inp.dataset.f;
          if (f === 'name') d.name = inp.value;
          else if (f === 'words') d.words = inp.value;
          else if (f === 'x' || f === 'y' || f === 'z') d[f] = Number(inp.value) || 0;
          markBotDirty();
        });
      });
      const fs = $('select[data-f="facing"]', row);
      if (fs) fs.addEventListener('change', function () { d.facing = fs.value; markBotDirty(); });
      const rc = $('[data-f="roles"]', row);
      if (rc) wireRoleChecks(rc, function (roles) { d.roles = roles; d.access = accessOfRoles(roles); markBotDirty(); });
      const del = $('[data-dest-del]', row);
      if (del) del.addEventListener('click', function () {
        if (!confirm('حذف الانتقال «' + (d.name || '') + '» نهائياً؟')) return;
        cfg.destinations.splice(Number(row.dataset.destIdx), 1);
        markBotDirty(); renderBotDestinations(); renderBotCommands();
      });
    });
  }
  function addBotDestination() {
    if (!botPanel.cfg) return;
    botPanel.cfg.destinations.push({ id: uid('t'), name: 'انتقال جديد', words: 'انتقال جديد', x: 0, y: 0, z: 0, facing: 'FrontRight', access: 'public', roles: ['public'], enabled: true });
    markBotDirty(); renderBotDestinations(); renderBotCommands();
    const box = $('#botpDestList');
    if (box && box.lastElementChild) box.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  function renderBotDances() {
    const box = $('#botpDanceList'); if (!box || !botPanel.cfg) return;
    const cfg = botPanel.cfg;
    const q = normalize($('#botpDanceSearch') ? $('#botpDanceSearch').value : '');
    const qRev = Array.from(q).reverse().join('');
    const items = [];
    cfg.dances.forEach(function (d, i) {
      if (q) {
        const hay = normalize((d.words || '') + ' ' + (d.name || '') + ' ' + (d.emoteId || ''));
        if (hay.indexOf(q) === -1 && hay.indexOf(qRev) === -1) return;
      }
      items.push({ d: d, i: i });
    });
    const cntEl = $('#botpDanceCount');
    if (cntEl) cntEl.textContent = 'عرض ' + Math.min(items.length, botDanceLimit) + ' من ' + items.length + ' رقصة (إجمالي رقصات هذا البوت: ' + cfg.dances.length + ')';
    const shown = items.slice(0, botDanceLimit);
    if (!shown.length) { box.innerHTML = '<div class="bot-muted-note">لا توجد رقصات مطابقة للبحث.</div>'; return; }
    box.innerHTML = shown.map(function (o) {
      const d = o.d, roles = rolesOfItem(d);
      const label = String(d.words || '').split(/[،,]/)[0].trim() || String(o.i + 1);
      return '<div class="bot-cmd-row' + (d.enabled === false ? ' off' : '') + '" data-dance-idx="' + o.i + '">' +
        '<div class="bot-cmd-top"><strong>🎵 ' + esc(label) + ' — ' + esc(d.name || '') + '</strong>' +
        '<span class="badge">' + esc(d.emoteId || '') + '</span><span style="flex:1"></span>' +
        '<label class="bot-check"><input type="checkbox" data-f="enabled"' + (d.enabled !== false ? ' checked' : '') + ' /> مفعّل</label></div>' +
        '<div class="bot-cmd-fields">' +
        '<div class="form-row" style="margin:0"><label>الاسم</label><input type="text" data-f="name" value="' + esc(d.name || '') + '" /></div>' +
        '<div class="form-row" style="margin:0"><label>الكلمات (رقم الرقصة وكلمات إضافية)</label><input type="text" data-f="words" value="' + esc(d.words || '') + '" /></div>' +
        '<div></div></div>' +
        '<div class="bot-role-line"><small>من يستطيع استخدامها؟</small><div class="role-checks" data-f="roles">' + roleChecksHtml(roles) + '</div></div>' +
        '</div>';
    }).join('') + (items.length > shown.length ? '<div style="text-align:center;padding:8px"><button type="button" class="btn btn-soft" id="btnBotpDanceMore">عرض المزيد (' + (items.length - shown.length) + ' متبقٍ)</button></div>' : '');
    $$('.bot-cmd-row', box).forEach(function (row) {
      const d = cfg.dances[Number(row.dataset.danceIdx)]; if (!d) return;
      const en = $('input[data-f="enabled"]', row);
      if (en) en.addEventListener('change', function () { d.enabled = en.checked; row.classList.toggle('off', !d.enabled); markBotDirty(); });
      $$('input[type="text"]', row).forEach(function (inp) {
        inp.addEventListener('input', function () {
          const f = inp.dataset.f;
          if (f === 'name') d.name = inp.value;
          else if (f === 'words') d.words = inp.value;
          markBotDirty();
        });
      });
      const rc = $('[data-f="roles"]', row);
      if (rc) wireRoleChecks(rc, function (roles) { d.roles = roles; d.access = accessOfRoles(roles); markBotDirty(); });
    });
    const more = $('#btnBotpDanceMore', box);
    if (more) more.addEventListener('click', function () { botDanceLimit += 120; renderBotDances(); });
  }
  function renderAll() {
    bindInputs();
    renderDances();
    renderNamedDances();
    renderDestinations();
    renderCustom();
    renderPermissions();
    updateSidebar();
    updateSimChips();
    updateCodePreview();
    simChatInit();
  }

  let simDanceTimer = null;
  let simDanceEmote = '';
  let simDancePeriod = 0;
  const simSavedDests = {};
  let simPendingDest = null;

  function simChatInit() {
    const box = $('#simChat');
    box.innerHTML = '<div class="sim-msg"><span class="sys">أهلاً في المحاكي! اكتب أي أمر لترى ماذا سيفعل البوت 👇</span></div>';
    $('#simPayload').textContent = 'اكتب أمراً في المحاكي لعرض الحزم التي ستنفّذها اللعبة...';
    simStopDance();
    simPendingDest = null;
  }

  function simStopDance() {
    if (simDanceTimer) { clearTimeout(simDanceTimer); simDanceTimer = null; }
    simDanceEmote = '';
    const av = $('#simAvatar');
    if (av) av.classList.remove('dancing');
  }
  function simEmoteDurationMs(emoteId) {
    let sec = Number((config.emoteDurations || {})[emoteId]) || 0;
    if (!sec) {
      const d = (config.dances || []).find(function (x) { return x && x.emoteId === emoteId && Number(x.duration) > 0; });
      if (d) sec = Number(d.duration) || 0;
    }
    if (sec >= 0.5) return Math.max(700, Math.round(sec * 1000));
    return 3200;
  }
  function simDanceIntervalMs(emoteId) {
    // نفس منطق المحرك الحقيقي: إعادة إرسال EmoteRequest قبل نهاية الحركة بـ 250ms حتى لا تظهر فجوة توقف
    const custom = Number((config.settings || {}).danceRepeatMs);
    if (Number.isFinite(custom) && custom >= 1000) return Math.round(custom);
    return Math.max(500, simEmoteDurationMs(emoteId) - 250);
  }
  function simStartDance(emoteId) {
    simStopDance();
    const av = $('#simAvatar');
    if (av) av.classList.add('dancing');
    simDanceEmote = emoteId;
    simDancePeriod = simDanceIntervalMs(emoteId);
    const tick = function () {
      if (!simDanceTimer) return;
      // في اللعبة الحقيقية: يرسل البوت EmoteRequest جديدة بنفس الرقصة تلقائياً قبل انتهاء مدتها حتى «توقف» — بلا أي Teleport وبلا نهاية
      simDanceTimer = setTimeout(tick, simDancePeriod);
    };
    simDanceTimer = setTimeout(tick, simDancePeriod);
    return simDancePeriod;
  }
  function simChunks(text, limit) {
    const lim = limit || 245;
    const raw = String(text || '').trim();
    if (!raw) return [];
    if (raw.length <= lim) return [raw];
    const out = [];
    let rest = raw;
    while (rest.length > lim) {
      let cut = rest.lastIndexOf('\n', lim);
      if (cut < Math.floor(lim * 0.4)) cut = rest.lastIndexOf(' ', lim);
      if (cut <= 0) cut = lim;
      out.push(rest.slice(0, cut).trim());
      rest = rest.slice(cut).trim();
    }
    if (rest) out.push(rest);
    return out;
  }

  function appendSimMsg(who, text, isBot) {
    const box = $('#simChat');
    const div = document.createElement('div');
    div.className = 'sim-msg' + (isBot ? ' bot' : '');
    div.innerHTML = '<span class="who">' + esc(who) + ':</span> ' + esc(text).replace(/\n/g, '<br>');
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }

  function updateSimChips() {
    const chips = [];
    if (config.movement.enabled !== false) {
      chips.push(wordsArray(config.movement.upWords)[0]);
      chips.push(wordsArray(config.movement.downWords)[0]);
    }
    config.dances.slice(0, 4).forEach(function (d) { chips.push(wordsArray(d.words)[0]); });
    config.destinations.slice(0, 3).forEach(function (d) { chips.push(wordsArray(d.words)[0]); });
    chips.push(wordsArray(config.settings.helpWords)[0] || 'مساعدة');
    chips.push('توقف');
    $('#simChips').innerHTML = chips.filter(Boolean).map(function (c) {
      return '<button class="chip" data-cmd="' + esc(c) + '">' + esc(c) + '</button>';
    }).join('');
    $$('#simChips .chip').forEach(function (b) {
      b.addEventListener('click', function () { simulateMessage(b.dataset.cmd, $('#simName').value.trim() || 'تستر'); });
    });
  }

  function simNorm(text) {
    let s = String(text == null ? '' : text);
    try { s = s.normalize('NFKC'); } catch (e) {}
    return s
      .replace(/[\u064B-\u065F\u0670\u0640\u200B-\u200F\u202A-\u202E]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); })
      .replace(/[^\p{L}\p{N}]+/gu, ' ').trim().toLowerCase();
  }
  function simVariants(text) {
    const b = String(text || '').trim();
    const revC = function (x) { return Array.from(x).reverse().join(''); };
    const list = [b, revC(b), b.split(/\s+/).reverse().join(' '), revC(b.split(/\s+/).reverse().join(' '))].map(simNorm);
    return list.filter(function (x, i) { return x && list.indexOf(x) === i; });
  }
  function simCanon(n) {
    return String(n || '').split(' ').filter(Boolean).map(function (w) { return (w.length >= 4 && w.indexOf('ال') === 0) ? w.slice(2) : w; }).join(' ');
  }
  function simWords(str) {
    return String(str || '').split(/[،,؛;\n|/]+/).map(simNorm).filter(Boolean);
  }
  function simMatchWord(text, word) {
    const ws = simWords(word);
    if (!ws.length) return false;
    const vars = simVariants(text);
    for (const v of vars) {
      for (const w of ws) {
        if (v === w || (simCanon(v) && simCanon(v) === simCanon(w))) return true;
      }
    }
    return false;
  }

  function matchSim(text) {
    const prefix = String(config.settings.prefix || '');
    let body = String(text || '').trim();
    if (prefix) {
      if (simNorm(body).indexOf(simNorm(prefix)) !== 0) return null;
      body = simNorm(body).slice(simNorm(prefix).length).trim();
    }
    const st = config.settings || {};
    const sw = simWords(st.stopWords || '').concat(['توقف', 'فقوت', 'stop', '0', 'وقف', 'اوقف', 'ايقاف', 'كفو', 'خلاص', 'halt', 'cancel']);
    const hw = simWords(st.helpWords || '').concat(['اوامر', 'رماوا', 'مساعدة', 'help', 'commands', 'قائمة الاوامر', 'menu']);
    const dlw = simWords(st.danceListWords || '').concat(['قائمة الرقصات', 'قائمة رقصات', 'قائمه الرقصات', 'رقصات', 'dance list', 'dances list', 'dances']);
    if (sw.some(function (w) { return simMatchWord(body, w); })) return { kind: 'stop', sensitive: false };
    if (hw.some(function (w) { return simMatchWord(body, w); })) return { kind: 'help', sensitive: false };
    if (dlw.some(function (w) { return simMatchWord(body, w); })) return { kind: 'danceList', sensitive: false };

    const ac = st.actionCommands || {};
    const acts = [
      { key: 'fetch', def: 'جلب, اجلب, جيب, اجلب, جلب لاعب, هات, هاته, fetch, bring' },
      { key: 'return', def: 'ارجاع, ارجع, رجع, رجعه, رجوع, return, back' },
      { key: 'hit', def: 'ضرب, اضرب, صفعة, صفعه, اصفعه, اضربه, slap, hit, punch' },
      { key: 'take', def: 'خذ, خذوا, ودي, اودي, نقل, انقل, take, move' },
      { key: 'freeze', def: 'تثبيت, ثبت, اثبت, فريز, freeze, fix' },
      { key: 'unfreeze', def: 'فك, فك التثبيت, فك تثبيت, فك السجن, فك سجن, حرر, unfreeze, unfix, release' },
      { key: 'jail', def: 'سجن, احبس, اسجن, حبس, سجنه, jail, prison' }
    ];
    for (const a of acts) {
      const cfgA = ac[a.key] || {};
      if (cfgA.enabled === false) continue;
      const aliases = simWords(cfgA.words || a.def).sort(function (x, y) { return y.length - x.length; });
      for (const al of aliases) {
        for (const v of simVariants(body)) {
          if (v === al) return { kind: a.key, arg: '', ref: cfgA, access: cfgA.access || 'public', roles: rolesOfItem(cfgA), sensitive: false };
          if (v.indexOf(al + ' ') === 0) {
            let arg = v.slice(al.length + 1).trim();
            if (a.key !== 'take' && arg.indexOf('لاعب ') === 0) arg = arg.slice(6).trim();
            return { kind: a.key, arg: arg, text: body, ref: cfgA, access: cfgA.access || 'public', roles: rolesOfItem(cfgA), sensitive: false };
          }
        }
      }
    }

    if (config.movement && config.movement.enabled !== false) {
      const m = config.movement;
      const upW = simWords(m.upWords || 'فوق, up').concat(['فوق', 'قوف', 'اطلع', 'ارفعني', 'up', 'rise', 'subir', 'monte']);
      const downW = simWords(m.downWords || 'تحت, down').concat(['تحت', 'ثت', 'انزلني', 'down', 'lower', 'bajar']);
      if (upW.some(function (w) { return simMatchWord(body, w); })) return { kind: 'up', words: upW, ref: m, sensitive: !!m.sensitive, access: m.access || 'public' };
      if (downW.some(function (w) { return simMatchWord(body, w); })) return { kind: 'down', words: downW, ref: m, sensitive: !!m.sensitive, access: m.access || 'public' };
    }

    for (const c of (config.customCommands || [])) {
      if (c.enabled !== false && simWords(c.words).some(function (w) { return simMatchWord(body, w); })) {
        return { kind: 'custom', words: simWords(c.words), ref: c, sensitive: !!c.sensitive, access: c.access || 'public' };
      }
    }

    const vars = simVariants(body);
    for (const v of vars) {
      if (/^\d{1,3}$/.test(v)) {
        const n = Number(v);
        const byAlias = config.dances.find(function (d) { return d.enabled !== false && simWords(d.words).some(function (w) { return /^\d+$/.test(w) && Number(w) === n; }); });
        const d = byAlias || config.dances.filter(function (x) { return x.enabled !== false; })[n - 1];
        if (d) return { kind: 'dance', ref: d, sensitive: !!d.sensitive, access: d.access || 'public' };
      }
    }

    const danceAl = simWords(config.settings.danceAliases || 'رقصة, رقص, dance').concat(['رقصة', 'رقص', 'dance']);
    const tpAl = simWords(config.settings.teleportAliases || 'انتقال, انتقل, اذهب, tp, go, روح').concat(['روح', 'انتقل', 'اذهب', 'tp', 'go', 'انتقال']);
    const simDests = function () { return config.destinations.concat(Object.keys(simSavedDests).map(function (k) { return simSavedDests[k]; })); };
    for (const v of vars) {
      const sp = v.split(' ');
      if (sp.length >= 2) {
        const first = sp[0], rest = v.slice(first.length + 1);
        if (danceAl.indexOf(first) !== -1 || danceAl.indexOf(simCanon(first)) !== -1) {
          for (const d of config.dances) {
            if (d.enabled === false) continue;
            const names = simWords(d.words).concat([simNorm(d.name)]);
            if (names.some(function (w) { return w && (w === rest || simCanon(w) === simCanon(rest)); })) return { kind: 'dance', ref: d, sensitive: !!d.sensitive, access: d.access || 'public' };
          }
        }
        if (tpAl.indexOf(first) !== -1 || tpAl.indexOf(simCanon(first)) !== -1) {
          for (const dest of simDests()) {
            if (dest.enabled === false) continue;
            const ws = simWords(dest.words).concat([simNorm(dest.name)]);
            if (ws.some(function (w) { return w && (w === rest || simCanon(w) === simCanon(rest)); })) return { kind: 'teleport', ref: dest, sensitive: false, access: dest.access || 'public' };
          }
        }
      }
      for (const d of config.dances) {
        if (d.enabled === false) continue;
        const ws = simWords(d.words);
        if (ws.some(function (w) { return w === v || simCanon(w) === simCanon(v); })) return { kind: 'dance', ref: d, sensitive: !!d.sensitive, access: d.access || 'public' };
        const nm = simNorm(d.name);
        if (nm && (nm === v || simCanon(nm) === simCanon(v))) return { kind: 'dance', ref: d, sensitive: !!d.sensitive, access: d.access || 'public' };
      }
      for (const dest of simDests()) {
        if (dest.enabled === false) continue;
        const ws = simWords(dest.words).concat([simNorm(dest.name)]);
        if (ws.some(function (w) { return w && (w === v || simCanon(w) === simCanon(v)); })) return { kind: 'teleport', ref: dest, sensitive: false, access: dest.access || 'public' };
      }
    }
    return null;
  }

  function moveAvatar(x, y, z, dance) {
    const av = $('#simAvatar');
    simX = Math.max(0, Number(x) || 0);
    simY = Math.max(0, Number(y) || 0);
    simZ = Math.max(0, Number(z) || 0);
    av.style.bottom = (26 + Math.min(simY, 10) * 12) + 'px';
    $('#simAvatarLabel').textContent = 'Y = ' + simY;
    av.classList.remove('dancing');
    if (dance) {
      void av.offsetWidth;
      av.classList.add('dancing');
      clearTimeout(moveAvatar._t);
      moveAvatar._t = setTimeout(function () { if (!simDanceTimer) av.classList.remove('dancing'); }, 1800);
    }
  }

  function simulateMessage(text, username) {
    if (!text || !text.trim()) return;
    const user = username || 'تستر';
    appendSimMsg(user, text, false);
    const payloads = [];
    const replyMode = config.settings.replyMode || 'smart';
    function addReply(msg, sensitive) {
      if (!msg || replyMode === 'off') return;
      const asWhisper = replyMode === 'smart' ? !!sensitive : replyMode === 'whisper';
      const p = { _type: 'ChatRequest', message: String(msg) };
      if (asWhisper) p.whisper_target_id = '<user_id>';
      payloads.push(p);
      appendSimMsg(config.bot.name || 'البوت', (asWhisper ? '[همس] ' : '[شات الروم] ') + msg, true);
    }
    function sayRoom(msg) { if (msg) payloads.push({ _type: 'ChatRequest', message: String(msg) }); }
    function sayWhisper(msg) { if (msg) { payloads.push({ _type: 'ChatRequest', message: String(msg), whisper_target_id: '<user_id>' }); appendSimMsg(config.bot.name || 'البوت', '[همس] ' + msg, true); } }

    // ===== محاكاة أوامر الإدارة: حفظ موقع الانتقال / حفظ <اسم> =====
    const vars = simVariants(text);
    const parseSimRoles = function (str) {
      const s = simNorm(str); if (!s) return [];
      const out = [];
      const parts = s.split(/\s+/);
      parts.forEach(function (w) {
        if (/^(?:owner|المالك|مالك)$/.test(w) && out.indexOf('owner') === -1) out.push('owner');
        else if (/^(?:manager|اداري|الاداري|اداريين|مدير)$/.test(w) && out.indexOf('manager') === -1) out.push('manager');
        else if (/^(?:moderator|admin|مشرف|مشرفين|المشرفين|مشرفون|ادمن)$/.test(w) && out.indexOf('moderator') === -1) out.push('moderator');
        else if (/^(?:vip|مميز|مميزين|خاص)$/.test(w) && out.indexOf('vip') === -1) out.push('vip');
        else if (/^(?:public|عام|عامه|عامة|الكل|everyone|all|عادي|عاديين)$/.test(w) && out.indexOf('public') === -1) out.push('public');
      });
      if (/المالك\s*فقط|owner\s*only/.test(s)) return ['owner'];
      if (out.indexOf('public') !== -1) return ['public'];
      return out;
    };
    // «ضع انتقال <اسم> <رتب...>» — يدعم أكثر من رتبة (مثل: المشرفين + vip)
    const mPut = String(text || '').trim().match(/^(?:ضع|سجل|حفظ|احفظ|اضف|ضيف|اضافه|add|save|set)\s+(?:انتقال|نقطه|نقط|مكان|موقع|tp|teleport|spot|point)\s+(.+)$/i);
    let directPut = null;
    if (mPut) {
      const rest = String(mPut[1] || '').trim();
      const tailMatch = rest.match(/\s+((?:(?:المالك|مالك|owner|اداري|الاداري|مدير|manager|مشرفين|المشرفين|مشرف|moderator|admin|vip|مميز|عام|عامة|public|الكل|everyone|all|فقط|only)\s*(?:\+|و|and|,|،)?\s*)+)$/i);
      let nm = rest, roleTxt = '';
      if (tailMatch) { nm = rest.slice(0, rest.length - tailMatch[0].length).trim(); roleTxt = tailMatch[1]; }
      nm = nm.replace(/\s+هنا$/, '').trim();
      if (nm) directPut = { name: nm, roles: parseSimRoles(roleTxt) };
    }
    const saveNow = function (nm, acc, rolesIn) {
      const name = String(nm || '').trim();
      if (!name) return false;
      let roles = Array.isArray(rolesIn) && rolesIn.length ? rolesIn : null;
      if (!roles) {
        if (/^(?:vip|خاص|مميز)$/i.test(String(acc || ''))) roles = ['vip'];
        else if (/^(?:owner|المالك)$/i.test(String(acc || ''))) roles = ['owner'];
        else roles = ['public'];
      }
      const access = accessOfRoles(roles);
      const roleNames = roles.map(function (r) { const d = ROLE_DEFS.find(function (x) { return x.id === r; }); return d ? d.label : r; }).join(' + ');
      simSavedDests[name] = { name: name, words: name, x: simX, y: simY, z: simZ, facing: 'FrontRight', access: access, roles: roles, enabled: true, reply: 'تم نقلك إلى ' + name + ' ✅' };
      const msg = '✅ تم حفظ الانتقال "' + name + '" عند (' + simX + ',' + simY + ',' + simZ + ') — لمن: ' + roleNames + ' — اكتب «' + name + '»' + (name !== 'الانتقال' ? ' أو «اذهب ' + name + '»' : '') + ' للانتقال المباشر الفوري';
      payloads.push({ _type: 'ChatRequest', message: msg, whisper_target_id: '<owner_id>' });
      appendSimMsg(config.bot.name || 'البوت', '[همس] ' + msg, true);
      appendSimMsg('النظام', '💾 حفظ انتقال إداري (محاكاة): «' + name + '» عند (' + simX + ',' + simY + ',' + simZ + '). جرّب الآن «' + name + '» أو «اذهب ' + name + '» — سترى TeleportRequest واحدة فقط إلى نفس الإحداثيات بلا صعود/هبوط تدريجي.', true);
      return true;
    };
    // رد على سؤال «هذا المكان لمن بالضبط؟» بعد «ضع انتقال <اسم>» بلا رتبة
    if (simPendingDest) {
      const nm = simPendingDest;
      simPendingDest = null;
      const roleTxt2 = String(text || '').replace(/^(?:هو|هي|لـ|ل)\s+/, '').trim();
      if (/^(?:الغاء|الغي|إلغاء|cancel|لا|لاغي)$/i.test(simNorm(roleTxt2))) {
        appendSimMsg('النظام', 'تم إلغاء حفظ الانتقال.', true);
        $('#simPayload').textContent = JSON.stringify(payloads, null, 2) || 'لا توجد حزم مرسلة';
        return;
      }
      const rl = parseSimRoles(roleTxt2);
      if (rl.length) {
        saveNow(nm, '', rl);
        $('#simPayload').textContent = JSON.stringify(payloads, null, 2);
        return;
      }
      // لم تُفهم الرتبة: أعد السؤال
      simPendingDest = nm;
      const q = 'هذا المكان لمن بالضبط؟ هل هو للمالك او المشرف او vip او عامة (اكتب مثلاً: المشرفين + vip) — أو «الغاء» للإلغاء';
      payloads.push({ _type: 'ChatRequest', message: q, whisper_target_id: '<owner_id>' });
      appendSimMsg(config.bot.name || 'البوت', '[همس] ' + q, true);
      $('#simPayload').textContent = JSON.stringify(payloads, null, 2);
      return;
    }
    let adminHandled = false;
    for (const v of vars) {
      if (/^(?:حفظ|احفظ|سجل|سجل|save)\s+(?:موقع\s+|مكان\s+|نقطه\s+|نقط\s+)?الانتقال(?:\s+هنا)?$/.test(v)) { adminHandled = saveNow('الانتقال', 'public'); break; }
    }
    if (!adminHandled && directPut && directPut.name) {
      if (directPut.roles.length) adminHandled = saveNow(directPut.name, '', directPut.roles);
      else {
        simPendingDest = directPut.name;
        const q = 'هذا المكان لمن بالضبط؟ هل هو للمالك او المشرف او vip او عامة (اكتب مثلاً: المشرفين + vip) — أو «الغاء» للإلغاء';
        payloads.push({ _type: 'ChatRequest', message: q, whisper_target_id: '<owner_id>' });
        appendSimMsg(config.bot.name || 'البوت', '[همس] ' + q, true);
        appendSimMsg('النظام', '💾 سيُحفظ الانتقال «' + directPut.name + '» عند (' + simX + ',' + simY + ',' + simZ + ') بعد أن تكتب لمن بالضبط في الرسالة التالية.', true);
        $('#simPayload').textContent = JSON.stringify(payloads, null, 2);
        return;
      }
    }
    if (adminHandled) {
      $('#simPayload').textContent = JSON.stringify(payloads, null, 2);
      return;
    }

    const cmd = matchSim(text);
    if (!cmd) {
      appendSimMsg('النظام', 'لم يتطابق — الأمر لا يعمل إلا عند كتابته وحدها أو مع اسم اللاعب فقط ⚠️', true);
    } else if (cmd.kind === 'stop') {
      simStopDance();
      // إيقاف فوري حقيقي: إرسال EmoteRequest(emote_id='idle') يجعل اللاعب يعود لوضع الوقوف في الحال بلا انتظار انتهاء مدة الرقصة
      payloads.push({ _type: 'EmoteRequest', emote_id: 'idle', target_user_id: '<user_id>' });
      payloads.push({ _type: 'ChatRequest', message: '⏹️ توقفت الرقصة ✅', whisper_target_id: '<user_id>' });
      appendSimMsg('النظام', '⏹ توقفت الرقصة فوراً: أُلغي مؤقت التكرار، وأُرسل EmoteRequest(emote_id=\'idle\') للاعب فأوقف الحركة الجارية في الحال بلا انتظار انتهاء مدتها — لا Teleport.', true);
      appendSimMsg(config.bot.name || 'البوت', '[همس] ⏹️ توقفت الرقصة ✅', true);
    } else if (cmd.kind === 'help') {
      const lines = ['📋 أوامر البوت — عرض للرتبة: ' + user];
      lines.push('⏹ توقف (أو 0) · ↕ فوق · تحت');
      lines.push('💃 الرقص: رقم (1-' + config.dances.filter(function (d) { return d.enabled !== false; }).length + ') أو رقصة <الاسم>');
      lines.push('📍 الأماكن: ' + config.destinations.filter(function (d) { return d.enabled !== false; }).map(function (d) { return simWords(d.words)[0] || d.name; }).join(' · '));
      lines.push('🎯 أوامر اللاعبين: جلب <الاسم> (إلى مكانك بالضبط) · ارجاع · ضرب <الاسم> · خذ <اسم1> إلى <اسم2>');
      addReply(lines.join('\n'), false);
    } else if (cmd.kind === 'danceList') {
      const active = config.dances.filter(function (d) { return d.enabled !== false && rolesOfItem(d).indexOf('public') !== -1; });
      const lines = ['💃 قائمة الرقصات المتاحة (' + active.length + ') — اكتب الرقم أو الاسم وحدَه للتكرار، واكتب «توقف» للإيقاف:'];
      active.forEach(function (d) {
        const n = String(d.words || '').split(/[،,]/)[0].trim();
        lines.push('#' + (n || simWords(d.words)[0] || d.name || '') + ' ' + (d.name || d.emoteId || ''));
      });
      const chunks = simChunks(lines.join('\n'), 245);
      chunks.forEach(function (ch) { payloads.push({ _type: 'ChatRequest', message: ch, whisper_target_id: '<user_id>' }); });
      appendSimMsg('النظام', '📋 قائمة الرقصات (' + active.length + ' رقصة) أُرسلت همساً للاعب في ' + chunks.length + ' رسالة ✅', true);
    } else if (cmd.kind === 'fetch') {
      appendSimMsg('النظام', cmd.arg ? ('📥 نقل اللاعب «' + cmd.arg + '» إلى نفس مكانك بالضبط — نفس الإحداثيات (x=' + simX + ', y=' + simY + ', z=' + simZ + ') ونفس الاتجاه (TeleportRequest للاعب الهدف فقط — أنت لا تنتقل)، وحفظ مكانه القديم للإرجاع.') : 'اكتب اسم اللاعب: جلب <الاسم>', true);
      if (cmd.arg) payloads.push({ _type: 'TeleportRequest', user_id: '<target_id>', destination: { x: simX, y: simY, z: simZ, facing: 'FrontRight' } });
      addReply(cmd.arg ? ('📥 جلبت ' + cmd.arg + ' إلى مكانك بالضبط ✅') : 'اكتب اسم الشخص الذي تريد جلبه مثل: جلب AmjedKd', false);
    } else if (cmd.kind === 'take') {
      const rawArg = String(cmd.arg || '').trim();
      const mTo = rawArg.match(/^(.+?)\s+(?:الى|إلى|الي|إلي|على|علي|عند|لـ|ل|to|into)\s+(.+)$/);
      const fromName = mTo ? mTo[1].trim() : '', toName = mTo ? mTo[2].trim() : '';
      if (fromName && toName) {
        payloads.push({ _type: 'TeleportRequest', user_id: '<from_id>', destination: { x: simX, y: simY, z: simZ, facing: 'FrontRight' } });
        appendSimMsg('النظام', '🚚 «خذ»: نقل اللاعب «' + fromName + '» إلى مكان اللاعب «' + toName + '» بالضبط — TeleportRequest واحدة للاعب الأول إلى نفس إحداثيات اللاعب الثاني واتجاهه، مع حفظ مكانه السابق لأمر «ارجاع».', true);
        payloads.push({ _type: 'ChatRequest', message: '🚚 ' + user + ' نقلك إلى مكان ' + toName + ' — اكتب «ارجاع» للعودة إلى مكانك السابق', whisper_target_id: '<from_id>' });
        appendSimMsg(config.bot.name || 'البوت', '[همس] 🚚 ' + user + ' نقلك إلى مكان ' + toName, true);
      } else {
        appendSimMsg('النظام', 'اكتب الأمر بالشكل: خذ <اسم الشخص> إلى <اسم الشخص الثاني> — مثال: خذ AmjedKd إلى bos3adi', true);
        addReply('✍️ الصيغة: خذ <اسم1> إلى <اسم2> — مثال: خذ AmjedKd إلى bos3adi', false);
      }
    } else if (cmd.kind === 'return') {
      appendSimMsg('النظام', cmd.arg ? ('↩️ إرجاع «' + cmd.arg + '» إلى موقعه المحفوظ قبل الجلب') : '↩️ إرجاع آخر شخص تم جلبه إلى موقعه القديم', true);
      addReply('↩️ رجّعت اللاعب إلى مكانه السابق ✅', false);
    } else if (cmd.kind === 'hit') {
      const ac = cmd.ref || {};
      const aEm = ac.actorEmoteId || 'emote-slap', vEm = ac.victimEmoteId || 'emote-deathdrop';
      if (cmd.arg) {
        simStopDance();
        payloads.push({ _type: 'EmoteRequest', emote_id: aEm, target_user_id: '<caller_id>' });
        payloads.push({ _type: 'EmoteRequest', emote_id: vEm, target_user_id: '<target_id>' });
        appendSimMsg('النظام', '💥 «' + user + '» يؤدي ' + aEm + ' في مكانه تماماً بلا أي انتقال (لا TeleportRequest)، واللاعب «' + cmd.arg + '» يؤدي رقصة السقوط ' + vEm + ' 👊', true);
        payloads.push({ _type: 'ChatRequest', message: '💥 ' + user + ' ضرب ' + cmd.arg + ' 👊', whisper_target_id: '<caller_id>' });
        appendSimMsg(config.bot.name || 'البوت', '[همس] 💥 ' + user + ' ضرب ' + cmd.arg + ' 👊', true);
        moveAvatar(simX, simY, simZ, true);
      } else {
        appendSimMsg('النظام', 'اكتب اسم الشخص: ضرب <الاسم>', true);
        addReply('اكتب اسم الشخص الذي تريد ضربه مثل: ضرب AmjedKd 👊', false);
      }
    } else if (cmd.kind === 'dance') {
      payloads.push({ _type: 'EmoteRequest', emote_id: cmd.ref.emoteId, target_user_id: '<user_id>' });
      const period = simStartDance(cmd.ref.emoteId);
      appendSimMsg('النظام', '💃 اللاعب يؤدي «' + (cmd.ref.name || cmd.ref.emoteId) + '» (' + cmd.ref.emoteId + ') ثم تتكرر تلقائياً كل ' + (period / 1000).toFixed(1) + ' ثانية حتى «توقف» — بلا أي Teleport.', true);
      addReply(cmd.ref.reply, !!cmd.ref.sensitive);
    } else if (cmd.kind === 'teleport') {
      const dest = { x: Number(cmd.ref.x) || 0, y: Number(cmd.ref.y) || 0, z: Number(cmd.ref.z) || 0, facing: cmd.ref.facing || 'FrontRight' };
      simStopDance();
      payloads.push({ _type: 'TeleportRequest', user_id: '<user_id>', destination: dest });
      appendSimMsg('النظام', '📍 انتقال مباشر فوري إلى «' + (cmd.ref.name || cmd.ref.words || '') + '» (' + dest.x + ', ' + dest.y + ', ' + dest.z + ') بحزمة TeleportRequest واحدة فقط — بلا صعود/هبوط تدريجي وبلا رقصة إضافية.', true);
      moveAvatar(dest.x, dest.y, dest.z, false);
      if (cmd.ref.reply && config.settings.teleportReply !== false) addReply(cmd.ref.reply, false);
    } else if (cmd.kind === 'up' || cmd.kind === 'down') {
      const m = config.movement;
      const step = Number(m.stepY != null ? m.stepY : 2);
      const minY = Number(m.minY != null ? m.minY : 0);
      const maxY = Number(m.maxY != null ? m.maxY : 60);
      let dest;
      if (m.relative === false) {
        const fixed = cmd.kind === 'up' ? (m.upTarget || {}) : (m.downTarget || {});
        dest = { x: Number(fixed.x) || 0, y: Math.max(minY, Math.min(maxY, Number(fixed.y) || 0)), z: Number(fixed.z) || 0, facing: fixed.facing || 'FrontRight' };
      } else {
        dest = { x: simX, y: Math.max(minY, Math.min(maxY, simY + (cmd.kind === 'up' ? step : -step))), z: simZ, facing: 'FrontRight' };
      }
      simStopDance();
      payloads.push({ _type: 'TeleportRequest', user_id: '<user_id>', destination: dest });
      appendSimMsg('النظام', (cmd.kind === 'up' ? '⬆️ رفع اللاعب' : '⬇️ إنزال اللاعب') + ' إلى Y = ' + dest.y, true);
      moveAvatar(dest.x, dest.y, dest.z, false);
    } else if (cmd.kind === 'custom') {
      const c = cmd.ref;
      if (c.emoteId) { payloads.push({ _type: 'EmoteRequest', emote_id: c.emoteId, target_user_id: '<user_id>' }); simStartDance(c.emoteId); appendSimMsg('النظام', '💃 رقصة مخصصة ' + c.emoteId + ' تتكرر حتى «توقف».', true); }
      if (c.reaction) payloads.push({ _type: 'ReactionRequest', target_user_id: '<user_id>', reaction: c.reaction });
      if (c.roomId) payloads.push({ _type: 'MoveUserToRoomRequest', user_id: '<user_id>', room_id: c.roomId });
      if (c.x !== '' && c.x != null) {
        const dest = { x: Number(c.x) || 0, y: Number(c.y) || 0, z: Number(c.z) || 0, facing: 'FrontRight' };
        simStopDance();
        payloads.push({ _type: 'TeleportRequest', user_id: '<user_id>', destination: dest });
        moveAvatar(dest.x, dest.y, dest.z, false);
      }
      addReply(c.reply, cmd.sensitive);
    }
    $('#simPayload').textContent = payloads.length ? JSON.stringify(payloads, null, 2) : 'لا توجد حزم مرسلة (رد صامت أو لا يوجد تطابق)';
  }

  /* ============ التوليد والتصدير ============ */
  function generateBotSource(cfg) {
    const runtimeSrc = window.createHighriseBot.toString();
    return '/* ============================================================\n' +
      ' * Highrise Room Bot — ملف مولّد من Highrise Bot Builder\n' +
      ' * البوت: ' + String(cfg.bot.name || 'بوت الروم') + '\n' +
      ' * التشغيل: node bot.js   (Node 22+ بلا تثبيت، أو npm i ثم node bot.js)\n' +
      ' * ============================================================ */\n' +
      "'use strict';\n\n" +
      'const CONFIG = ' + JSON.stringify(cfg, null, 2) + ';\n\n' +
      'const bot = (' + runtimeSrc + ')(CONFIG);\n' +
      'if (typeof module !== \'undefined\' && module.exports) module.exports = bot;\n';
  }

  function generatePackageJson() {
    return JSON.stringify({
      name: 'highrise-room-bot',
      version: '1.0.0',
      private: true,
      description: 'بوت مخصص لروم Highrise',
      main: 'bot.js',
      scripts: { start: 'node bot.js' },
      dependencies: { ws: '^8.18.0' }
    }, null, 2) + '\n';
  }

  function updateCodePreview() {
    $('#codePreview').textContent = generateBotSource(config);
  }

  function download(name, content, mime) {
    const blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  /* ============ التنقل ============ */
  function switchTab(tab) {
    if (!window.__isOwner && (tab === 'catalog' || tab === 'doctor' || tab === 'smartadd' || tab === 'multibot')) return;
    $$('.nav-item').forEach(function (b) { b.classList.toggle('active', b.dataset.tab === tab); });
    $$('.tab-panel').forEach(function (p) { p.classList.toggle('active', p.id === 'tab-' + tab); });
    $('#pageTitle').textContent = (TAB_INFO[tab] || ['', ''])[0];
    $('#pageSubtitle').textContent = (TAB_INFO[tab] || ['', ''])[1];
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ============ التشغيل المباشر عبر خادم الموقع ============ */
  async function api(path, body) {
    if (!IS_SERVER) throw new Error('النسخة المحلية لا تدعم التشغيل المباشر');
    const res = await fetch(path, {
      method: body ? 'POST' : 'GET',
      credentials: 'same-origin',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined
    });
    if (res.status === 401) {
      window.location.href = '/login';
      throw new Error('انتهت الجلسة — أعد تسجيل الدخول');
    }
    return res.json();
  }

  function syncToServer() {
    if (!IS_SERVER || !liveReady) return;
    clearTimeout(syncToServer._t);
    syncPending = true;
    syncToServer._t = setTimeout(flushSync, 180);
  }

  function flushSync() {
    if (!IS_SERVER || !liveReady || !syncPending) return;
    clearTimeout(syncToServer._t);
    syncPending = false;
    const snapshot = clone(config);
    syncChain = syncChain.then(function () {
      return api('/api/config', { config: snapshot }).then(function (r) {
        if (r && r.ok !== false) {
          const pill = $('#savedPill');
          if (pill) pill.textContent = '✓ محفوظ على السيرفر';
        } else throw new Error((r && r.error) || 'لم يتم الحفظ');
      }).catch(function (err) {
        syncPending = true;
        toast('تعذّرت مزامنة الإعدادات: ' + err.message, true);
      });
    });
    return syncChain;
  }

  async function reloadServerConfig(silent) {
    if (!IS_SERVER || !liveReady) return;
    try {
      await flushSync();
      const data = await api('/api/state');
      if (data && data.config) {
        config = data.config;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
        renderAll();
        loadCatalog();
      }
      if (!silent) toast('✅ تم تحديث الإعدادات من السيرفر');
    } catch (e) { if (!silent) toast('تعذّر التحديث: ' + e.message, true); }
  }

  function applyTunnelState(t) {
    if (!t) return;
    const url = t.url || '';
    const box = $('#publicUrlBox');
    const link = $('#publicUrlLink');
    if (box) box.hidden = !url;
    if (link) { link.hidden = !url; if (url) link.href = url; }
    if (url) {
      $('#publicUrlText').value = url;
      $('#btnOpenPublic').href = url;
    }
  }

  function applyWatchdogState(state) {
    if (!state) return;
    if ($('#chkWatchdog')) $('#chkWatchdog').checked = state.watchdog !== false;
    const t = state.tunnel || {};
    if ($('#chkAutoTunnel')) $('#chkAutoTunnel').checked = t.auto !== false;
  }

  function renderManualSteps(steps) {
    const box = $('#manualSteps');
    if (!box || !Array.isArray(steps) || !steps.length) return;
    box.innerHTML = steps.map(function (s) {
      return '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.title) + ' ↗</a>' +
        (s.detail ? '<br><small class="field-help">' + esc(s.detail) + '</small>' : '') + '</li>';
    }).join('');
  }

  const deployStepMap = {};
  function renderDeploySteps(ev) {
    const box = $('#deploySteps');
    if (!box || !ev) return;
    let el = deployStepMap[ev.step];
    if (!el) {
      el = document.createElement('div');
      el.className = 'deploy-step';
      el.innerHTML = '<span class="n">' + esc(ev.step) + '</span><span class="t"></span><small></small>';
      deployStepMap[ev.step] = el;
      Object.keys(deployStepMap).map(Number).sort(function (a, b) { return a - b; })
        .forEach(function (n) { box.appendChild(deployStepMap[n]); });
    }
    el.classList.remove('ok', 'fail');
    if (String(ev.status).indexOf('✅') !== -1) el.classList.add('ok');
    else if (String(ev.status).indexOf('فشل') !== -1 || String(ev.status).indexOf('يحتاج') !== -1) el.classList.add('fail');
    el.querySelector('.t').innerHTML = '<strong>' + esc(ev.title) + '</strong> — ' + esc(ev.status);
    el.querySelector('small').textContent = ev.detail || '';
  }

  function clearDeploySteps() {
    Object.keys(deployStepMap).forEach(function (k) { delete deployStepMap[k]; });
    if ($('#deploySteps')) $('#deploySteps').innerHTML = '<div class="field-help">جاري التنفيذ...</div>';
  }

  async function runAutoDeploy(btn) {
    if (btn) btn.disabled = true;
    clearDeploySteps();
    try {
      const data = await api('/api/autodeploy', {});
      if (data.state) { applyLiveState(data.state); applyWatchdogState(data.state); }
      if (data.tunnel) applyTunnelState(data.tunnel);
      if (data.manualSteps) renderManualSteps(data.manualSteps);
      toast(data.ok ? 'تم تجهيز التشغيل شبه الدائم 🌐' : 'تعذّر الإكمال — راجع الخطوات بالأسفل', !data.ok);
    } catch (err) {
      toast('تعذّر التنفيذ: ' + err.message, true);
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function appendBroadcast(text, target) {
    const box = $('#broadcastHistory');
    if (!box) return;
    const empty = box.querySelector('.field-help');
    if (empty) empty.remove();
    const div = document.createElement('div');
    div.className = 'bc-item';
    div.innerHTML = '<small>' + (target ? '🤫 همس للاعب' : '📢 شات الروم') + ' · ' + esc(new Date().toLocaleTimeString('ar')) + '</small>' + esc(text);
    box.insertBefore(div, box.firstChild);
    while (box.children.length > 40) box.removeChild(box.lastChild);
  }

  function appendLiveLog(entry) {
    const box = $('#liveLogBox');
    const div = document.createElement('div');
    div.className = 'log-line' + (entry.level === 'error' ? ' error' : '');
    div.innerHTML = '<span class="ts">' + esc(entry.time || '') + '</span>' + esc(entry.text || '');
    box.appendChild(div);
    while (box.children.length > 100) box.removeChild(box.firstChild);
    box.scrollTop = box.scrollHeight;
  }

  function applyLiveState(state) {
    if (!state) return;
    liveRunning = !!state.running;
    const st = state.status || {};
    const bar = $('#liveBar');
    const dotLabel = $('#liveStatus');
    const hint = $('#liveHint');
    const btn = $('#btnLiveToggle');
    bar.classList.remove('online', 'error');
    if (st.error) {
      bar.classList.add('error');
      dotLabel.textContent = 'تحتاج إعداداً أو حدث خطأ';
      hint.textContent = st.error;
    } else if (st.connected) {
      bar.classList.add('online');
      dotLabel.textContent = '🟢 البوت متصل ويشتغل في رومك الآن';
      hint.textContent = 'Bot ID: ' + (st.botUserId || '...') + ' · عدّل أي زر أو كلمة وسيُطبّق مباشرة';
    } else if (liveRunning) {
      bar.classList.add('online');
      dotLabel.textContent = '🟡 البوت قيد التشغيل (جاري الاتصال...)';
      hint.textContent = 'يتم الاتصال بـ Highrise، وسيظهر «متصل» خلال ثوانٍ';
    } else {
      dotLabel.textContent = 'البوت غير مشغّل';
      hint.textContent = 'أدخل API Token و Room ID من الإعدادات العامة ثم اضغط تشغيل — كل تعديل يُطبّق لحظياً';
    }
    btn.textContent = liveRunning ? '■ إيقاف البوت' : '▶ تشغيل البوت الآن';
    btn.classList.toggle('btn-danger', liveRunning);
    btn.classList.toggle('btn-primary', !liveRunning);
    if (Array.isArray(state.bots) && window.__isOwner) renderBotList(state.bots);
  }

  function initLive() {
    $('#btnToggleLogs').addEventListener('click', function () {
      const box = $('#liveLogBox');
      box.hidden = !box.hidden;
      if (!box.hidden) box.scrollTop = box.scrollHeight;
    });

    $('#btnLiveToggle').addEventListener('click', async function () {
      if (!IS_SERVER) {
        switchTab('export');
        toast('افتح الموقع من الرابط السحابي (أو شغّل server.js) لتشغيل البوت مباشرة من المتصفح', true);
        return;
      }
      const btn = this;
      btn.disabled = true;
      try {
        const data = liveRunning ? await api('/api/stop', {}) : await api('/api/start', { config: config });
        applyLiveState(data.state);
        toast(liveRunning ? 'تم إيقاف البوت ■' : 'تم إرسال أمر التشغيل 🚀');
      } catch (err) {
        toast('تعذّر التنفيذ: ' + err.message, true);
      } finally {
        btn.disabled = false;
      }
    });

    if (!IS_SERVER) {
      $('#liveStatus').textContent = 'وضع المعاينة المحلية (ملف HTML)';
      $('#liveHint').textContent = 'للتشغيل المباشر من المتصفح افتح الرابط السحابي للموقع أو شغّل server.js';
      $('#btnLiveToggle').textContent = '📦 كيف أشغّله؟';
      return;
    }

    api('/api/me').then(function (me) {
      if (me && me.username) $('#userPill').textContent = '👤 ' + me.username + (me.isOwner ? ' 👑' : '');
      window.__isOwner = !!(me && me.isOwner);
      $$('.owner-only').forEach(function (el) { el.hidden = !window.__isOwner; });
      if (!window.__isOwner) {
        const rc = $('#accountRequestsCard'); if (rc) rc.style.display = 'none';
      } else {
        refreshRequests();
        loadCatalog();
        api('/api/bots').then(function (r) {
          if (r && r.ok && Array.isArray(r.bots)) renderBotList(r.bots);
        }).catch(function () {});
      }
    }).catch(function () {});

    api('/api/state').then(async function (data) {
      liveReady = true;
      if (data.config) {
        config = data.config;
        // إعدادات السيرفر هي المرجع الدائم دائماً — لا ندفع نسخاً قديمة من المتصفح فوقها تلقائياً
        renderAll();
      }
      (data.logs || []).forEach(function (e) { if (!e.ownerOnly || window.__isOwner) appendLiveLog(e); });
      if (data.commandLog) renderCommandLog(data.commandLog);
      applyLiveState(data);
      applyTunnelState(data.tunnel);
      applyWatchdogState(data);
      renderManualSteps(data.manualSteps);
      refreshCommandLog();
      try {
        const es = new EventSource('/api/logs');
        es.addEventListener('log', function (e) { const ev = JSON.parse(e.data); if (!ev.ownerOnly || window.__isOwner) appendLiveLog(ev); });
        es.addEventListener('status', function (e) {
          const s = JSON.parse(e.data);
          const st = s.state || s;
          applyLiveState(st);
          if (st.config && !syncPending && !document.activeElement?.closest('input,textarea,select')) {
            // تحديث خفيف عند تغييرات من داخل اللعبة (دون الكتابة فوق تعديلات قيد الإدخال)
            config = st.config;
            renderAll();
          }
          if (s.tunnel || st.tunnel) applyTunnelState(s.tunnel || st.tunnel);
          if (s.watchdog !== undefined || st.watchdog !== undefined) applyWatchdogState(st);
        });
        es.addEventListener('tunnel', function (e) { applyTunnelState(JSON.parse(e.data)); });
        es.addEventListener('deploy', function (e) { renderDeploySteps(JSON.parse(e.data)); });
        es.addEventListener('command', function (e) { if (!window.__isOwner) return; refreshCommandLog(); });
        es.addEventListener('commands', function (e) { if (!window.__isOwner) return; renderCommandLog(JSON.parse(e.data)); });
        es.addEventListener('signup', function (e) {
          if (!window.__isOwner) return;
          const d = JSON.parse(e.data);
          refreshRequests();
          toast('🔔 طلب تفعيل حساب جديد من «' + (d.username || 'لاعب') + '» — راجع طلبات الموافقة');
        });
        es.onerror = function () {
          $('#liveHint').textContent = 'انقطع بث السجلات — جاري إعادة المحاولة...';
        };
      } catch (e) {}
    }).catch(function (err) {
      $('#liveStatus').textContent = 'تعذّر الاتصال بالخادم';
      $('#liveHint').textContent = err.message;
    });
  }

  /* ============ تهيئة الأحداث ============ */
  function init() {
    initEmoteCatalog();
    renderAll();
    initLive();
    initOwnerPanels();

    // لا نفقد آخر تعديل عند إغلاق الصفحة أو تبديل التبويب بسرعة
    window.addEventListener('pagehide', function () {
      if (!IS_SERVER || !syncPending) return;
      try {
        navigator.sendBeacon('/api/config', new Blob([JSON.stringify({ config: config })], { type: 'application/json' }));
      } catch (e) {}
    });
    document.addEventListener('focusout', function (e) {
      if (e.target && e.target.closest && e.target.closest('input,textarea,select') && !syncPending) renderAll();
    });

    $$('.nav-item').forEach(function (b) { b.addEventListener('click', function () { switchTab(b.dataset.tab); }); });
    $('#btnQuickSim').addEventListener('click', function () { switchTab('simulator'); });
    $('#btnQuickExport').addEventListener('click', function () { switchTab('export'); });

    // الحساب والرابط العام والمراقبة
    $('#btnLogout').addEventListener('click', async function () {
      try { await api('/api/logout', {}); } catch (e) {}
      window.location.href = '/login';
    });
    $('#btnQuickAuto').addEventListener('click', function () {
      switchTab('autodeploy');
      runAutoDeploy(this);
    });
    $('#btnAutoDeploy').addEventListener('click', function () { runAutoDeploy(this); });
    $('#btnCopyPublic').addEventListener('click', function () {
      const v = $('#publicUrlText').value;
      if (!v) return;
      navigator.clipboard.writeText(v).then(function () { toast('تم نسخ الرابط العام ✅'); })
        .catch(function () { $('#publicUrlText').select(); toast('اضغط Ctrl+C لنسخ الرابط'); });
    });
    function updateWatchdog() {
      api('/api/watchdog', {
        enabled: $('#chkWatchdog').checked,
        autoTunnel: $('#chkAutoTunnel').checked
      }).then(function (d) { applyWatchdogState(d.state || d); })
        .catch(function (e) { toast('تعذّر تحديث المراقبة: ' + e.message, true); });
    }
    $('#chkWatchdog').addEventListener('change', updateWatchdog);
    $('#chkAutoTunnel').addEventListener('change', updateWatchdog);

    // استيراد 150+ رقصة والبحث
    $('#btnImport150').addEventListener('click', import150Dances);
    $('#danceGridSearch').addEventListener('input', renderDances);

    // قائمة اللاعبين والتقاط الإحداثيات
    $('#btnRefreshPlayers').addEventListener('click', function () { fetchPlayers(false); });
    $('#btnRefreshPlayersTab').addEventListener('click', function () { fetchPlayers(false); });
    $('#btnRefreshDestPlayers').addEventListener('click', function () { fetchPlayers(false); });
    $('#destPlayerPick').addEventListener('change', captureSelectedPlayer);

    // صلاحيات الأوامر
    // مشرفو البوت و VIP
    const btnAddAdmin = $('#btnAddAdmin');
    if (btnAddAdmin) btnAddAdmin.addEventListener('click', function(){
      const name = ($('#adminNameInput').value || '').trim(); if(!name) return;
      config.settings.botAdmins = Array.isArray(config.settings.botAdmins) ? config.settings.botAdmins : [];
      if (config.settings.botAdmins.map(function(x){return normalize(x);}).indexOf(normalize(name)) === -1) config.settings.botAdmins.push(name);
      $('#adminNameInput').value=''; save(); renderAdminsVips(); toast('تمت إضافة المشرف ✅');
    });
    const btnAddVip = $('#btnAddVip');
    if (btnAddVip) btnAddVip.addEventListener('click', function(){
      const name = ($('#vipNameInput').value || '').trim(); if(!name) return;
      config.settings.vipUsers = Array.isArray(config.settings.vipUsers) ? config.settings.vipUsers : [];
      if (config.settings.vipUsers.map(function(x){return normalize(x);}).indexOf(normalize(name)) === -1) config.settings.vipUsers.push(name);
      $('#vipNameInput').value=''; save(); renderAdminsVips(); toast('تمت إضافة VIP ⭐');
    });
    const btnRefreshReq = $('#btnRefreshRequests');
    if (btnRefreshReq) btnRefreshReq.addEventListener('click', refreshRequests);
    const btnOpenReq = $('#btnOpenRequests');
    if (btnOpenReq) btnOpenReq.addEventListener('click', function () { switchTab('permissions'); refreshRequests(); });

$('#btnPermEveryone').addEventListener('click', function () {
      config.settings.permissionsMode = 'everyone';
      const sel = $('[data-bind="settings.permissionsMode"]');
      if (sel) sel.value = 'everyone';
      save();
      toast('السماح للجميع مفعّل 👥');
    });
    $('#btnAddPermOpen').addEventListener('click', function () { openPermEditor(null); });
    $('#btnCancelPerm').addEventListener('click', function () { $('#permEditorCard').hidden = true; window._editingPerm = null; });
    $('#btnSavePerm').addEventListener('click', savePerm);
    $('#permAll').addEventListener('change', togglePermBox);

    // إرسال رسائل البوت
    $('#btnBroadcast').addEventListener('click', async function () {
      const text = $('#broadcastText').value.trim();
      if (!text) { toast('اكتب رسالة أولاً', true); return; }
      const btn = this;
      btn.disabled = true;
      try {
        const botSel = $('#broadcastBot');
        const botId = botSel ? (botSel.value || 'main') : 'main';
        const data = await api('/api/broadcast', { text: text, targetUserId: $('#broadcastTarget').value || null, botId: botId });
        if (!data.ok) { toast(data.error || 'تعذّر الإرسال', true); return; }
        appendBroadcast(text, $('#broadcastTarget').value || null);
        $('#broadcastText').value = '';
        toast('✅ تم إرسال الرسالة فعلياً عبر «' + (data.botName || 'البوت') + '» إلى الروم 🚀');
      } catch (err) { toast('تعذّر الإرسال: ' + err.message, true); }
      finally { btn.disabled = false; }
    });
    $('#btnClearBroadcast').addEventListener('click', function () {
      $('#broadcastHistory').innerHTML = '<div class="field-help">لا توجد رسائل مرسلة بعد.</div>';
    });

    $('#btnToggleToken').addEventListener('click', function () {
      const inp = $('#tokenInput');
      inp.type = inp.type === 'password' ? 'text' : 'password';
    });

    // أزرار الرقصات
    $('#btnAddDanceOpen').addEventListener('click', function () { openDanceEditor(null); });
    $('#btnCancelDance').addEventListener('click', function () { $('#danceEditorCard').hidden = true; editingDance = null; });
    $('#btnSaveDance').addEventListener('click', saveDance);
    $('#btnAutoDances').addEventListener('click', function () {
      if (config.dances.length && !confirm('سيتم استبدال أزرار الرقصات الحالية بـ 10 أرقام جاهزة، هل تريد المتابعة؟')) return;
      config.dances = [
        ['1', 'Macarena', 'dance-macarena'], ['2', 'Floss', 'dance-floss'],
        ['3', 'Gangnam Style', 'emote-gangnam'], ['4', 'Breakdance', 'dance-breakdance'],
        ['5', 'Harlem Shake', 'emote-harlemshake'], ['6', 'Moonwalk', 'emote-gordonshuffle'],
        ['7', 'Dab', 'emote-dab'], ['8', 'TikTok Dance', 'dance-tiktok4'],
        ['9', 'Robot', 'emote-robot'], ['10', 'Happy', 'emote-happy']
      ].map(function (x, i) {
        return { id: uid('d'), words: String(i + 1), name: x[1], emoteId: x[2], reply: '', enabled: true };
      });
      save(); renderDances(); updateSimChips(); toast('تم تجهيز أزرار 1–10 ⚡');
    });

    // الوجهات
    $('#btnAddDestOpen').addEventListener('click', function () { openDestEditor(null); });
    $('#btnCancelDest').addEventListener('click', function () { $('#destEditorCard').hidden = true; editingDest = null; });
    $('#btnSaveDest').addEventListener('click', saveDest);
    ['#destX', '#destY', '#destZ', '#destFacing'].forEach(function (s) {
      $(s).addEventListener('input', updateDestPreview);
      $(s).addEventListener('change', updateDestPreview);
    });

    // الأوامر المخصصة
    $('#btnAddCustomOpen').addEventListener('click', function () { openCustomEditor(null); });
    $('#btnCancelCustom').addEventListener('click', function () { $('#customEditorCard').hidden = true; editingCustom = null; });
    $('#btnSaveCustom').addEventListener('click', saveCustom);

    // المحاكي
    $('#btnSimSend').addEventListener('click', function () {
      simulateMessage($('#simInput').value, $('#simName').value.trim() || 'تستر');
      $('#simInput').value = '';
    });
    $('#simInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('#btnSimSend').click(); });
    $('#btnSimClear').addEventListener('click', simChatInit);

    const btnRealRun = $('#btnRealRun');
    if (btnRealRun) btnRealRun.addEventListener('click', async function () {
      const text = ($('#realCmdText').value || '').trim();
      const username = ($('#realCmdUser').value || '').trim() || 'AmjedKd';
      if (!text) { toast('اكتب أمرًا أولاً', true); return; }
      const out = $('#realCmdResult');
      try {
        const res = await api('/api/exec', { action: 'run', text, username });
        if (res && res.ok === false) throw new Error(res.error || 'تعذّر تنفيذ الأمر على البوت الحقيقي');
        const replies = (res && Array.isArray(res.replies)) ? res.replies.filter(Boolean) : [];
        if (out) {
          out.style.display = 'block';
          out.textContent = replies.length
            ? ('📨 نتيجة تنفيذ «' + text + '»:\n' + replies.join('\n'))
            : ('✅ نُفّذ الأمر «' + text + '» على البوت الحقيقي — راجع سجل الأوامر أدناه (وبعض الأوامر مثل جلب/ارجاع/ضرب لا تُرجع نصاً فورياً).');
        }
        $('#realCmdText').value = '';
        toast(replies.length ? ('رد البوت: ' + replies[0].slice(0, 80)) : 'تم إرسال الأمر للبوت الحقيقي ✅');
        refreshCommandLog();
      } catch (e) { if (out) { out.style.display = 'block'; out.textContent = '❌ ' + e.message; } toast(e.message, true); }
    });
    const btnRealRefresh = $('#btnRealRefresh');
    if (btnRealRefresh) btnRealRefresh.addEventListener('click', refreshCommandLog);

    // التصدير
    $('#btnDownloadBot').addEventListener('click', function () {
      download('bot.js', generateBotSource(config), 'application/javascript;charset=utf-8');
      toast('تم تحميل bot.js ✅ ضعه في مجلد وشغّله بـ node bot.js');
    });
    $('#btnDownloadConfig').addEventListener('click', function () {
      download('config.json', JSON.stringify(config, null, 2), 'application/json;charset=utf-8');
    });
    $('#btnDownloadPackage').addEventListener('click', function () {
      download('package.json', generatePackageJson(), 'application/json;charset=utf-8');
    });
    $('#btnCopyCode').addEventListener('click', function () {
      navigator.clipboard.writeText(generateBotSource(config)).then(function () { toast('تم نسخ الكود ✅'); })
        .catch(function () { toast('تعذّر النسخ، استخدم زر التحميل', true); });
    });
    $('#fileImport').addEventListener('change', function (e) {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function () {
        try {
          const obj = JSON.parse(reader.result);
          if (!obj || !obj.bot || !Array.isArray(obj.dances)) throw new Error('صيغة غير صالحة');
          config = obj;
          renderAll();
          save();
          toast('تم استيراد الإعدادات ✅');
        } catch (err) { toast('ملف الإعدادات غير صالح', true); }
      };
      reader.readAsText(file);
      e.target.value = '';
    });
    $('#btnReset').addEventListener('click', function () {
      if (!confirm('استعادة الإعدادات الافتراضية؟ سيتم مسح تعديلاتك.')) return;
      config = clone(window.DEFAULT_CONFIG);
      renderAll(); save();
      toast('تمت الاستعادة ✅');
    });
  }

  /* ============ لوحات المالك فقط: محرر كل الأوامر + الطبيب الذكي ============ */
  let catalogItems = [];
  let catalogEditing = null;

  async function loadCatalog() {
    if (!window.__isOwner || !IS_SERVER) return;
    try {
      const r = await api('/api/commands/catalog');
      catalogItems = r.commands || [];
      renderCatalog();
    } catch (e) {
      const body = $('#catalogBody');
      if (body) body.innerHTML = '<tr><td colspan="6" class="empty">تعذّر التحميل: ' + esc(e.message) + '</td></tr>';
    }
  }

  function renderCatalog() {
    const body = $('#catalogBody'); if (!body) return;
    const q = String($('#catalogSearch')?.value || '').trim().toLowerCase();
    const qRev = Array.from(q).reverse().join('');
    const filterSel = $('#catalogFilter');
    if (filterSel) {
      const prevCat = filterSel.value;
      const cats = [];
      catalogItems.forEach(function (c) { if (c.category && cats.indexOf(c.category) === -1) cats.push(c.category); });
      filterSel.innerHTML = '<option value="">الكل</option>' + cats.map(function (k) { return '<option value="' + esc(k) + '">' + esc(k) + '</option>'; }).join('');
      filterSel.value = cats.indexOf(prevCat) !== -1 ? prevCat : '';
    }
    const cat = filterSel ? filterSel.value : '';
    const nq = simNorm(q), nqRev = simNorm(qRev), cq = simCanon(nq);
    const items = catalogItems.filter(function (c) {
      if (cat && c.category !== cat) return false;
      if (!q) return true;
      if (nq) {
        const blob = simNorm((c.name || '') + ' ' + (c.words || '') + ' ' + (c.description || '') + ' ' + (c.category || ''));
        if (blob.indexOf(nq) !== -1 || simCanon(blob).indexOf(cq) !== -1 || blob.indexOf(nqRev) !== -1) return true;
      }
      const hay = [c.name, c.words, c.description, c.emoteId, c.category, c.id].join(' ').toLowerCase();
      return hay.indexOf(q) !== -1 || hay.indexOf(qRev) !== -1;
    });
    $('#catalogCount').textContent = items.length + ' / ' + catalogItems.length;
    if (!items.length) {
      body.innerHTML = '<tr><td colspan="6" class="empty">لا توجد أوامر مطابقة للبحث</td></tr>';
      return;
    }
    body.innerHTML = items.map(function (c, i) {
      const idx = catalogItems.indexOf(c);
      return '<tr>' +
        '<td>' + esc(c.category || '') + '</td>' +
        '<td><b>' + esc(c.name || '') + '</b>' + (c.rolesLabel && !(Array.isArray(c.roles) && c.roles.length === 1 && c.roles[0] === 'public') ? ' <span class="badge">' + esc(c.rolesLabel) + '</span>' : '') + '</td>' +
        '<td dir="auto">' + esc(String(c.words || '').slice(0, 110)) + '</td>' +
        '<td class="muted">' + esc(String(c.description || '').slice(0, 90)) + '</td>' +
        '<td>' + (c.enabled !== false ? '<span class="badge badge-green">مفعّل</span>' : '<span class="badge">معطّل</span>') + '</td>' +
        '<td><button class="btn btn-soft" data-cat-edit="' + idx + '">✏️ تعديل</button> ' +
        '<button class="btn btn-soft" data-cat-toggle="' + idx + '">' + (c.enabled !== false ? '⏸️ تعطيل' : '▶️ تفعيل') + '</button></td>' +
        '</tr>';
    }).join('');

    $$('[data-cat-edit]', body).forEach(function (b) {
      b.addEventListener('click', function () { openCatalogEditor(catalogItems[Number(b.dataset.catEdit)]); });
    });
    $$('[data-cat-toggle]', body).forEach(function (b) {
      b.addEventListener('click', async function () {
        const item = catalogItems[Number(b.dataset.catToggle)];
        if (!item) return;
        await saveCatalogItem(item, { enabled: item.enabled === false });
      });
    });
  }

  function openCatalogEditor(item) {
    if (!item) return;
    catalogEditing = item;
    $('#catalogEditorCard').hidden = false;
    $('#catKindBadge').textContent = item.category || 'أمر';
    $('#catName').value = item.name || '';
    $('#catWords').value = item.words || '';
    $('#catEnabled').checked = item.enabled !== false;
    const rc = $('#catRoles');
    if (rc) { rc.innerHTML = roleChecksHtml(rolesOfItem(item)); wireRoleChecks(rc); }
    $('#catalogEditorCard').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  async function saveCatalogItem(item, patch) {
    try {
      const body = Object.assign({ kind: item.kind, id: item.id, settingsKey: item.settingsKey }, patch);
      const r = await api('/api/commands/update', body);
      if (!r.ok) throw new Error(r.error || 'تعذّر الحفظ');
      toast('✅ تم الحفظ وتطبيق الأمر فوراً على البوت');
      await reloadServerConfig(true);
    } catch (e) { toast('❌ ' + e.message, true); }
  }

  function initOwnerPanels() {
    if (!$('#catalogSearch')) return;
    $('#catalogSearch').addEventListener('input', renderCatalog);
    $('#catalogFilter').addEventListener('change', renderCatalog);
    $('#btnCatSave').addEventListener('click', function () {
      if (!catalogEditing) return;
      saveCatalogItem(catalogEditing, {
        name: $('#catName').value.trim(),
        words: $('#catWords').value.trim(),
        enabled: $('#catEnabled').checked,
        roles: readRolesFrom($('#catRoles'))
      }).then(function () { $('#catalogEditorCard').hidden = true; });
    });
    $('#btnCatCancel').addEventListener('click', function () { $('#catalogEditorCard').hidden = true; });

    async function doctorRun(problem) {
      const out = $('#doctorReport');
      out.textContent = '⏳ جاري الفحص والتنفيذ...';
      try {
        const r = await api('/api/doctor', { problem: problem || '' });
        const lines = [r.smart ? '🪄 تنفيذ الفكرة فوراً' : '🩺 تقرير الطبيب الذكي', '──────────────────────────────'];
        if (r.report && r.report.length) r.report.forEach(function (l) { lines.push(l); });
        else if (r.error) lines.push('❌ ' + r.error);
        else lines.push('✅ لم يتم العثور على مشكلة تحتاج إصلاحاً — الإعدادات سليمة.');
        lines.push('──────────────────────────────');
        lines.push('البوت: ' + (r.connected ? 'متصل ✅' : (r.applied ? 'تُطبّقت الإعدادات حياً ✅' : 'غير متصل ⚠️')));
        out.textContent = lines.join('\n');
        // تحديث config من السيرفر مباشرة قبل أي مزامنة كي لا نكتب فوق ما أضافه السيرفر
        if (r.state && r.state.config) applyServerStateConfig(r.state);
        toast(r.applied ? ('✅ نُفّذ فوراً: ' + ((r.fixes && r.fixes[0]) || 'تم التحديث')) : ((r.fixes && r.fixes.length) ? ('✅ تم تطبيق ' + r.fixes.length + ' إصلاح') : '✅ الفحص مكتمل — كل شيء سليم'), !!r.error);
        if (window.__isOwner && !r.state) { refreshRequests(); await reloadServerConfig(true); }
      } catch (e) { out.textContent = '❌ ' + e.message; toast(e.message, true); }
    }
    initNamedDanceAndSmartUI();
    initMultiBotUI();

    $('#btnDoctorRun').addEventListener('click', function () { doctorRun($('#doctorProblem').value); });
    $('#btnDoctorFull').addEventListener('click', function () { $('#doctorProblem').value = 'فحص شامل وإصلاح كل المشاكل'; doctorRun('فحص شامل'); });
    $('#btnDoctorRestart').addEventListener('click', function () { doctorRun('إعادة تشغيل البوت وفحص الاتصال'); });
    $$('[data-doc]').forEach(function (b) {
      b.addEventListener('click', function () { $('#doctorProblem').value = b.dataset.doc; doctorRun(b.dataset.doc); });
    });
  }

  init();
})();
