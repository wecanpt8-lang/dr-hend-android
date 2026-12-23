const $ = id => document.getElementById(id);
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// الحقول: [المفتاح، الاسم، النوع]
const FORMS = {
  c: ['الاسم وعبارة الترحيب', [['name','اسم الدكتورة'],['welcome','عبارة الترحيب','area'],['sub','السطر التاني','area']]],
  p: ['مريض', [['name','اسم المريض'],['phone','الموبايل','tel'],['age','السن','number'],['gender','النوع',['أنثى','ذكر']],['job','الوظيفة'],['address','العنوان'],['doctor','الطبيب المحوِّل'],
    ['alert','تحذيرات وموانع','area'],['diagnosis','التشخيص','area'],['complaint','الشكوى الرئيسية','area'],['history','التاريخ المرضي والعمليات','area'],['meds','الأدوية','area'],['pain','درجة الألم (0-10)','number'],
    ['rom','المدى الحركي','area'],['mmt','قوة العضلات (0-5)','area'],['tests','الاختبارات الخاصة والقوام والمشي','area'],['goals','أهداف العلاج','area'],['plan','خطة العلاج','area'],['total','عدد الجلسات المقررة','number'],['state','حالة المريض',['تحت العلاج','انتهى العلاج','متوقف']]]],
  s: ['جلسة', [['date','التاريخ','date'],['before','الألم قبل (0-10)','number'],['after','الألم بعد (0-10)','number'],['subjective','كلام المريض (S)','area'],['objective','الفحص والقياسات (O)','area'],['assessment','التقييم (A)','area'],['treatment','العلاج المستخدم (P)','area'],['home','تمارين البيت','area'],['paid','المدفوع','number']]],
  a: ['موعد', [['date','التاريخ','date'],['time','الساعة','time'],['note','ملاحظة']]]
};
let S = { records: {}, url: '' };
const DEFAULTS = { name: 'د. هند السطوحي', welcome: 'مرحبا زوجتي غاليتي ♥️♥️', sub: 'منورة تطبيقك يا دكتورة، وربنا يجعل الشفا على إيديكي' };
const config = () => ({ ...DEFAULTS, ...S.records.config });
const all = type => Object.values(S.records).filter(r => r.type === type && !r.del);
const sessions = pid => all('s').filter(s => s.pid === pid).sort((a, b) => b.date.localeCompare(a.date));
const patient = id => all('p').find(p => p.id === id);

const DB = new Promise((ok, no) => { const r = indexedDB.open('drhend', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const idb = async (mode, fn) => { const db = await DB; return new Promise((ok, no) => { const t = db.transaction('kv', mode), r = fn(t.objectStore('kv')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); };
const store = () => idb('readwrite', o => o.put(S, 'state'));
async function commit() { try { await store(); } catch { alert('البيانات متحفظتش!'); } scheduleSync(); }

const link = (href, text, cls = 'item') => `<a class="${cls}" href="${href}">${text}</a>`;
const pLink = p => link('#file/' + encodeURIComponent(p.id), `<b>${esc(p.name)}</b> <small>${esc(p.diagnosis)}</small>`);
const apptList = list => list.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).map(a => { const p = patient(a.pid); return p ? `<li><span><b>${esc(p.name)}</b> <small>${esc(a.date)} ${esc(a.time)} ${esc(a.note)}</small></span><button data-open="${esc(p.id)}">الملف</button><button data-del="${esc(a.id)}">حذف</button></li>` : ''; }).join('') || '<li>مفيش مواعيد.</li>';
const details = (type, r) => '<dl>' + FORMS[type][1].filter(([k]) => r[k]).map(([k, label]) => `<dt>${label}</dt><dd>${esc(r[k])}</dd>`).join('') + '</dl>';

const PAGES = {
  home: () => `<dl class="welcome"><dd>${esc(config().welcome)}</dd><dt>${esc(config().sub)}</dt></dl><h2>النهارده</h2><ul>${apptList(all('a').filter(a => a.date === today()))}</ul>
    <dl><dt>المرضى</dt><dd>${all('p').length} (تحت العلاج: ${all('p').filter(p => p.state === 'تحت العلاج').length})</dd><dt>جلسات الشهر</dt><dd>${all('s').filter(s => s.date.startsWith(today().slice(0, 7))).length}</dd>
    <dt>تحصيل الشهر</dt><dd>${all('s').filter(s => s.date.startsWith(today().slice(0, 7))).reduce((n, s) => n + (Number(s.paid) || 0), 0)} ج.م</dd></dl>${link('#form/p', '+ مريض جديد', 'item main')}`,
  patients: () => `<input id="q" type="search" placeholder="ابحثي بالاسم أو الموبايل أو التشخيص"><div id="found"></div>${link('#form/p', '+ مريض جديد', 'item main')}`,
  appts: () => `<h2>المواعيد الجاية</h2><ul>${apptList(all('a').filter(a => a.date >= today()))}</ul><p>لإضافة موعد افتحي ملف المريض.</p>`,
  file: id => {
    const p = patient(id); if (!p) return '<p>الملف مش موجود.</p>';
    const ss = sessions(id), i = encodeURIComponent(id), phone = String(p.phone || '').replace(/[^\d+]/g, '');
    return `<h2>${esc(p.name)}</h2>${p.alert ? `<dl class="warn"><dt>تحذير</dt><dd>${esc(p.alert)}</dd></dl>` : ''}
      <p>الجلسات: ${ss.length}${p.total ? ' من ' + esc(p.total) : ''}${ss.length ? ` | الألم من ${esc(ss.at(-1).before)} إلى ${esc(ss[0].after)}` : ''}</p>
      ${link(`#form/s/new/${i}`, '+ جلسة جديدة', 'item main')}${link(`#form/a/new/${i}`, '+ موعد')}${link(`#form/p/${i}`, 'تعديل البيانات')}
      ${phone ? link('tel:' + phone, 'اتصال') + link('https://wa.me/' + phone.replace(/^0/, '20').replace('+', ''), 'واتساب') : ''}
      ${details('p', p)}<h2>الجلسات</h2>${ss.map(s => details('s', s) + link(`#form/s/${encodeURIComponent(s.id)}/${i}`, 'تعديل الجلسة')).join('')}
      <button data-xl="${esc(id)}">تقرير المريض Excel</button><button data-del="${esc(id)}">حذف المريض</button>`;
  },
  form: (type, id, pid) => {
    const [title, fields] = FORMS[type] || FORMS.p, r = type === 'c' ? config() : S.records[id] || { date: today() };
    return `<h2>${title}</h2><form id="f" data-type="${esc(type)}" data-id="${esc(id && id !== 'new' ? id : '')}" data-pid="${esc(pid)}">` + fields.map(([k, label, kind = 'text']) => {
      const v = esc(r[k]), req = k === 'name' || k === 'date' ? 'required' : '';
      const input = Array.isArray(kind) ? `<select name="${k}">${kind.map(o => `<option${o === r[k] ? ' selected' : ''}>${o}</option>`).join('')}</select>`
        : kind === 'area' ? `<textarea name="${k}" rows="2">${v}</textarea>` : `<input name="${k}" type="${kind}" value="${v}" ${req}>`;
      return `<label>${label}${input}</label>`;
    }).join('') + '<button>حفظ</button></form>';
  },
  more: () => [['form/c/config','الاسم وعبارة الترحيب'],['themes','الشكل'],['security','الأمان'],['backup','النسخ الاحتياطي و Excel'],['server','المزامنة']].map(([h, t]) => link('#' + h, t)).join(''),
  themes: () => `<h2>الشكل</h2><select id="theme">${[['gold','أسود وذهبي'],['green','أخضر'],['navy','كحلي'],['light','أبيض فاتح']].map(([v, t]) => `<option value="${v}"${v === document.documentElement.dataset.theme ? ' selected' : ''}>${t}</option>`).join('')}</select>`,
  security: () => `<h2>الأمان</h2><label class="check">قفل التطبيق بالبصمة <input id="lock" type="checkbox"${window.Android && Android.lockEnabled() ? ' checked' : ''}></label>`,
  backup: () => '<h2>النسخ الاحتياطي</h2><button id="bk">تنزيل نسخة احتياطية</button><label>استرجاع من ملف <input id="rs" type="file" accept=".json"></label><button data-xl="">كل البيانات Excel</button>',
  server: () => `<h2>المزامنة</h2><input id="url" type="url" placeholder="https://..." value="${esc(S.url)}"><input id="key" type="password" placeholder="كلمة سر السيرفر" value="${esc(localStorage.getItem('serverKey'))}"><button id="link">حفظ وربط ومزامنة</button><button id="unlink">إيقاف المزامنة</button><p id="status"></p>`
};

function route() {
  const [name, ...args] = location.hash.slice(1).split('/');
  const page = PAGES[name] ? name : 'home';
  $('view').innerHTML = PAGES[page](...args.map(decodeURIComponent));
  document.querySelector('header').hidden = page !== 'home';
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('on', a.hash === '#' + (['home','patients','appts'].includes(page) ? page : page === 'file' ? 'patients' : 'more')));
  if (page === 'patients') search('');
  document.querySelector('header p').textContent = `${config().name} — علاج طبيعي`;
}
function search(q) {
  const norm = s => String(s || '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
  $('found').innerHTML = all('p').filter(p => norm([p.name, p.phone, p.diagnosis].join(' ')).includes(norm(q))).sort((a, b) => a.name.localeCompare(b.name, 'ar')).map(pLink).join('') || '<p>مفيش نتايج.</p>';
}
function remove(id) { S.records[id] = { id, type: S.records[id].type, del: 1, u: Date.now() }; }

function save(name, base64, mime) {
  if (window.Android) return Android.save(name, base64, mime);
  const a = document.createElement('a'); a.href = `data:${mime};base64,${base64}`; a.download = name; a.click();
}
function excel(pid) {
  if (!window.XLSX) return alert('مكتبة Excel مش موجودة');
  const wb = XLSX.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] };
  const ps = all('p').filter(p => !pid || p.id === pid);
  const sheet = (title, type, list) => XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['المريض', ...FORMS[type][1].map(f => f[1])], ...list.map(r => [patient(r.pid || r.id)?.name, ...FORMS[type][1].map(f => r[f[0]] || '')])]), title);
  sheet('المرضى', 'p', ps); sheet('الجلسات', 's', all('s').filter(s => ps.some(p => p.id === s.pid)));
  save(`drhend-${today()}.xlsx`, XLSX.write(wb, { type: 'base64', bookType: 'xlsx' }), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}

// المزامنة: لكل سجل وقت تعديل، والأحدث يكسب
const valid = r => r && typeof r.id === 'string' && FORMS[r.type];
function merge(records) { let changed = false; for (const r of Object.values(records || {})) if (valid(r) && (!S.records[r.id] || r.u > S.records[r.id].u)) { S.records[r.id] = { ...r, date: String(r.date || ''), name: String(r.name || '') }; changed = true; } return changed; }
let syncing = false, again = false, timer;
const status = m => { if ($('status')) $('status').textContent = m; };
function scheduleSync() { clearTimeout(timer); timer = setTimeout(syncNow, 800); }
async function syncNow() {
  const key = localStorage.getItem('serverKey'), url = S.url;
  if (!url || !key) return status('المزامنة مش مفعلة');
  if (syncing) { again = true; return; }
  syncing = true; status('جاري المزامنة...');
  try {
    const headers = { Authorization: 'Bearer ' + key };
    const r = await fetch(url, { headers, cache: 'no-store', signal: AbortSignal.timeout(20000) });
    if (!r.ok && r.status !== 404) throw Error(r.status);
    const remote = r.status === 404 ? { records: {} } : await r.json();
    if (!remote.records) throw Error('السيرفر ده مش بتاع التطبيق');
    if (url !== S.url) return;
    if (merge(remote.records)) { await store(); if (!$('f') && !$('q')) route(); }
    if (Object.values(S.records).some(x => !remote.records[x.id] || x.u > remote.records[x.id].u)) {
      const p = await fetch(url, { method: 'PUT', headers, body: JSON.stringify({ records: S.records }), signal: AbortSignal.timeout(20000) });
      if (!p.ok) throw Error(p.status);
    }
    status('تمت المزامنة ' + new Date().toLocaleTimeString('ar-EG'));
  } catch (e) { status('فشلت المزامنة: ' + e.message); }
  finally { syncing = false; if (again) { again = false; scheduleSync(); } }
}

document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, { type, pid } = f.dataset, id = f.dataset.id || crypto.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2);
  S.records[id] = { ...Object.fromEntries(new FormData(f)), id, type, pid: pid || undefined, u: Date.now() };
  await commit(); location.replace(type === 'c' ? '#home' : '#file/' + encodeURIComponent(pid || id));
});
document.addEventListener('click', async e => {
  const t = e.target, d = t.dataset;
  if ('open' in d) location.hash = 'file/' + encodeURIComponent(d.open);
  if ('xl' in d) excel(d.xl);
  if (d.del && confirm('تأكيد الحذف؟')) {
    const isPatient = S.records[d.del].type === 'p';
    if (isPatient) Object.values(S.records).filter(r => r.pid === d.del && !r.del).forEach(r => remove(r.id));
    remove(d.del); await commit(); isPatient ? location.replace('#patients') : route();
  }
  if (t.id === 'bk') save(`drhend-backup-${today()}.json`, btoa(Array.from(new TextEncoder().encode(JSON.stringify({ records: S.records })), x => String.fromCharCode(x)).join('')), 'application/json');
  if (t.id === 'link') {
    const url = $('url').value.trim(), key = $('key').value;
    if (!url.startsWith('https://') || !key) return alert('اكتبي رابط https وكلمة السر');
    S.url = url; localStorage.setItem('serverKey', key); await commit();
  }
  if (t.id === 'unlink') { S.url = ''; localStorage.removeItem('serverKey'); await commit(); route(); }
});
function paint() {
  if (!window.Android) return;
  const css = getComputedStyle(document.documentElement), v = n => { const c = css.getPropertyValue(n).trim(); return c.length === 4 ? '#' + [...c.slice(1)].map(x => x + x).join('') : c; };
  Android.paint(v('--head'), v('--bg'), v('--card'), v('--accent'), v('--onaccent'), document.documentElement.dataset.theme === 'light');
}
window.lockState = on => { if ($('lock')) $('lock').checked = on; };
document.addEventListener('input', e => { if (e.target.id === 'q') search(e.target.value); });
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'theme') { document.documentElement.dataset.theme = t.value; localStorage.setItem('theme', t.value); paint(); }
  if (t.id === 'lock') { const on = t.checked; t.checked = !on; window.Android ? Android.setLock(on) : alert('القفل في تطبيق أندرويد بس'); }
  if (t.id === 'rs' && t.files[0]) try {
    const list = Object.values(JSON.parse(await t.files[0].text()).records).filter(valid);
    if (confirm(`استرجاع ${list.length} سجل؟`)) { merge(Object.fromEntries(list.map(r => [r.id, { ...r, u: Date.now() }]))); await commit(); alert('تم الاسترجاع'); }
  } catch { alert('الملف مش نسخة صحيحة'); }
});
(async () => {
  try { S = await idb('readonly', o => o.get('state')) || S; } catch { return alert('مش قادر أفتح قاعدة البيانات'); }
  addEventListener('hashchange', route); route(); paint(); syncNow();
  addEventListener('online', scheduleSync); setInterval(() => { if (!document.hidden) syncNow(); }, 30000);
})();
