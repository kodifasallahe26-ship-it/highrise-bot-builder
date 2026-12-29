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
        const maxNum = nums.length ? Math.max.apply(null, nums) : 428;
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
    const box = $('#botListBox'); if (!box) return;
    box.innerHTML = bots.map(function (b) {
      const pill = b.connected ? '<span class="badge badge-green">🟢 متصل</span>' : (b.running ? '<span class="badge">🟡 جاري الاتصال</span>' : '<span class="badge">⚪ متوقف</span>');
      const id = esc(b.id || '');
      return '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:12px;margin-bottom:8px;border:1px solid rgba(255,255,255,.14);border-radius:12px">' +
        '<div style="min-width:170px"><strong>' + (b.isMain ? '👑 ' : '🤖 ') + esc(b.name || b.id) + '</strong>' +
        '<div class="field-help">ID: ' + id + ' · Room: ' + esc(b.roomId || '—') + ' · Token: ' + esc(b.tokenPreview || '—') + '</div></div>' +
        pill +
        (b.error ? '<span class="field-help" style="color:#ff8b8b">' + esc(String(b.error).slice(0, 90)) + '</span>' : '') +
        '<span style="flex:1"></span>' +
        '<button class="btn btn-primary btn-sm" data-bot-ctrl="' + id + '" data-act="start">▶ تشغيل</button>' +
        '<button class="btn btn-soft btn-sm" data-bot-ctrl="' + id + '" data-act="restart">🔄 إعادة</button>' +
        '<button class="btn btn-danger btn-sm" data-bot-ctrl="' + id + '" data-act="stop">■ إيقاف</button>' +
        (b.isMain ? '' : '<button class="btn btn-ghost btn-sm" data-bot-ctrl="' + id + '" data-act="delete">🗑 حذف</button>') +
        '</div>';
    }).join('');
    $$('[data-bot-ctrl]', box).forEach(function (btn) {
      btn.addEventListener('click', async function () {
        const id = btn.dataset.botCtrl, act = btn.dataset.act;
        if (act === 'delete' && !confirm('حذف هذا البوت نهائياً؟')) return;
        btn.disabled = true;
        try {
          const r = await api('/api/bots/control', { id: id, action: act });
          if (r && r.bots) renderBotList(r.bots);
          if (r && r.state) applyLiveState(r.state);
          toast('✅ تم ' + (act === 'start' ? 'تشغيل' : act === 'stop' ? 'إيقاف' : act === 'restart' ? 'إعادة تشغيل' : 'حذف') + ' البوت', false);
        } catch (e) { toast(e.message, true); }
        finally { btn.disabled = false; }
      });
    });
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

  function simChatInit() {
    const box = $('#simChat');
    box.innerHTML = '<div class="sim-msg"><span class="sys">أهلاً في المحاكي! اكتب أي أمر لترى ماذا سيفعل البوت 👇</span></div>';
    $('#simPayload').textContent = 'اكتب أمراً في المحاكي لعرض الحزم التي ستنفّذها اللعبة...';
    simStopDance();
  }

  function simStopDance() {
    if (simDanceTimer) { clearTimeout(simDanceTimer); simDanceTimer = null; }
    simDanceEmote = '';
    const av = $('#simAvatar');
    if (av) av.classList.remove('dancing');
  }
  function simEmoteDurationMs(emoteId) {
    const custom = Number((config.settings || {}).danceRepeatMs);
    if (Number.isFinite(custom) && custom >= 1000) return Math.round(custom);
    const sec = Number((config.emoteDurations || {})[emoteId]) || 0;
    if (sec >= 0.8) return Math.max(1100, Math.round(sec * 1000) + 150);
    return 3200;
  }
  function simStartDance(emoteId) {
    simStopDance();
    const av = $('#simAvatar');
    if (av) av.classList.add('dancing');
    simDanceEmote = emoteId;
    simDancePeriod = simEmoteDurationMs(emoteId);
    const tick = function () {
      if (!simDanceTimer) return;
      // في اللعبة الحقيقية: يرسل البوت EmoteRequest جديدة كل مدة الرقصة حتى «توقف» — بلا أي Teleport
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
      { key: 'hit', def: 'ضرب, اضرب, صفعة, صفعه, اصفعه, اضربه, slap, hit, punch' }
    ];
    for (const a of acts) {
      const cfgA = ac[a.key] || {};
      if (cfgA.enabled === false) continue;
      const aliases = simWords(cfgA.words || a.def).sort(function (x, y) { return y.length - x.length; });
      for (const al of aliases) {
        for (const v of simVariants(body)) {
          if (v === al) return { kind: a.key, arg: '', ref: cfgA, access: cfgA.access || 'public', sensitive: false };
          if (v.indexOf(al + ' ') === 0) {
            let arg = v.slice(al.length + 1).trim();
            if (arg.indexOf('لاعب ') === 0) arg = arg.slice(6).trim();
            return { kind: a.key, arg: arg, ref: cfgA, access: cfgA.access || 'public', sensitive: false };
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
    const saveNow = function (nm, acc) {
      const name = String(nm || '').trim();
      if (!name) return false;
      const access = /^(?:vip|خاص|مميز)$/i.test(String(acc || '')) ? 'vip' : 'public';
      simSavedDests[name] = { name: name, words: name, x: simX, y: simY, z: simZ, facing: 'FrontRight', access: access, enabled: true, reply: 'تم نقلك إلى ' + name + ' ✅' };
      const msg = '✅ تم حفظ الانتقال "' + name + '" عند (' + simX + ',' + simY + ',' + simZ + ')' + (access === 'vip' ? ' (VIP فقط ⭐)' : '') + ' — اكتب «' + name + '»' + (name !== 'الانتقال' ? ' أو «اذهب ' + name + '»' : '') + ' للانتقال المباشر الفوري';
      payloads.push({ _type: 'ChatRequest', message: msg, whisper_target_id: '<owner_id>' });
      appendSimMsg(config.bot.name || 'البوت', '[همس] ' + msg, true);
      appendSimMsg('النظام', '💾 حفظ انتقال إداري (محاكاة): «' + name + '» عند (' + simX + ',' + simY + ',' + simZ + '). جرّب الآن «' + name + '» أو «اذهب ' + name + '» — سترى TeleportRequest واحدة فقط إلى نفس الإحداثيات بلا صعود/هبوط تدريجي.', true);
      return true;
    };
    const ACC = '(?:\\s+(vip|خاص|مميز|عام|public|عادي))?';
    let adminHandled = false;
    for (const v of vars) {
      if (/^(?:حفظ|احفظ|سجل|سجل|save)\s+(?:موقع\s+|مكان\s+|نقطه\s+|نقط\s+)?الانتقال(?:\s+هنا)?$/.test(v)) { adminHandled = saveNow('الانتقال', 'public'); break; }
      let m = v.match(new RegExp('^(?:ضع|سجل|حفظ|احفظ|اضف|ضيف|اضافه|add|save|set)\\s+(?:انتقال|نقطه|نقط|مكان|موقع|tp|teleport|spot|point)\\s+(\\S+)(?:\\s+هنا)?' + ACC + '$', 'i'));
      if (m && m[1] && m[1] !== 'هنا') { adminHandled = saveNow(m[1], m[2] || ''); break; }
      m = v.match(new RegExp('^(?:حفظ|احفظ|سجل|سجل|save)\\s+(\\S+)' + ACC + '$', 'i'));
      if (m && !/^(?:مميز|مميزين|vip|مشرف|مشرفين|ادمن|ادمنيه|اداريين|admin|admins)$/i.test(m[1])) { adminHandled = saveNow(m[1], m[2] || ''); break; }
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
      payloads.push({ _type: 'ChatRequest', message: '⏹️ توقفت الرقصة ✅', whisper_target_id: '<user_id>' });
      appendSimMsg('النظام', '⏹ توقفت الرقصة فوراً وأُلغي مؤقت التكرار بلا تأخير — لا Teleport ولا Emote.', true);
      appendSimMsg(config.bot.name || 'البوت', '[همس] ⏹️ توقفت الرقصة ✅', true);
    } else if (cmd.kind === 'help') {
      const lines = ['📋 أوامر البوت — عرض للرتبة: ' + user];
      lines.push('⏹ توقف (أو 0) · ↕ فوق · تحت');
      lines.push('💃 الرقص: رقم (1-' + config.dances.filter(function (d) { return d.enabled !== false; }).length + ') أو رقصة <الاسم>');
      lines.push('📍 الأماكن: ' + config.destinations.filter(function (d) { return d.enabled !== false; }).map(function (d) { return simWords(d.words)[0] || d.name; }).join(' · '));
      lines.push('🎯 أوامر اللاعبين: جلب <الاسم> · ارجاع · ضرب <الاسم>');
      addReply(lines.join('\n'), false);
    } else if (cmd.kind === 'danceList') {
      const active = config.dances.filter(function (d) { return d.enabled !== false && (d.access || 'public') !== 'vip' && (d.access || 'public') !== 'owner'; });
      const lines = ['💃 قائمة الرقصات المتاحة (' + active.length + ') — اكتب الرقم أو الاسم وحدَه للتكرار، واكتب «توقف» للإيقاف:'];
      active.forEach(function (d) {
        const n = String(d.words || '').split(/[،,]/)[0].trim();
        lines.push('#' + (n || simWords(d.words)[0] || d.name || '') + ' ' + (d.name || d.emoteId || ''));
      });
      const chunks = simChunks(lines.join('\n'), 245);
      chunks.forEach(function (ch) { payloads.push({ _type: 'ChatRequest', message: ch, whisper_target_id: '<user_id>' }); });
      appendSimMsg('النظام', '📋 قائمة الرقصات (' + active.length + ' رقصة) أُرسلت همساً للاعب في ' + chunks.length + ' رسالة ✅', true);
    } else if (cmd.kind === 'fetch') {
      appendSimMsg('النظام', cmd.arg ? ('📥 نقل اللاعب «' + cmd.arg + '» ليقف بجانبك (TeleportRequest للاعب الهدف فقط — أنت لا تنتقل)، وحفظ مكانه القديم للإرجاع.') : 'اكتب اسم اللاعب: جلب <الاسم>', true);
      addReply(cmd.arg ? ('📥 جلبت ' + cmd.arg + ' عندك ✅') : 'اكتب اسم الشخص الذي تريد جلبه مثل: جلب AmjedKd', false);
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
        const data = await api('/api/broadcast', { text: text, targetUserId: $('#broadcastTarget').value || null });
        if (!data.ok) { toast(data.error || 'تعذّر الإرسال', true); return; }
        appendBroadcast(text, $('#broadcastTarget').value || null);
        $('#broadcastText').value = '';
        toast('تم إرسال الرسالة عبر البوت 🚀');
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
        '<td><b>' + esc(c.name || '') + '</b>' + (c.access === 'vip' ? ' <span class="badge">VIP</span>' : c.access === 'owner' ? ' <span class="badge">المالك</span>' : '') + '</td>' +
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
    $('#catAccess').value = ['vip', 'owner'].indexOf(item.access) !== -1 ? item.access : 'public';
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
        access: $('#catAccess').value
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
