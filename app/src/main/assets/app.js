const $ = id => document.getElementById(id);
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// الحقول: [المفتاح، الاسم، النوع]
const FORMS = {
  c: ['الاسم وعبارة الترحيب', [['name','اسم الدكتورة'],['welcome','عبارة الترحيب','area'],['sub','السطر التاني','area']]],
  p: ['مريض', [['name','اسم المريض'],['phone','الموبايل','tel'],['age','السن','number'],['gender','النوع',['أنثى','ذكر']],['job','الوظيفة'],['address','العنوان'],['doctor','الطبيب المحوِّل'],
    ['alert','تحذيرات وموانع','area'],['diagnosis','التشخيص','area'],['complaint','الشكوى الرئيسية','area'],['history','التاريخ المرضي والعمليات','area'],['meds','الأدوية','area'],['pain','درجة الألم (0-10)','number'],
    ['rom','المدى الحركي','area'],['mmt','قوة العضلات (0-5)','area'],['tests','الاختبارات الخاصة والقوام والمشي','area'],['goals','أهداف العلاج','area'],['plan','خطة العلاج','area'],['total','عدد الجلسات المقررة','number'],['state','حالة المريض',['تحت العلاج','انتهى العلاج','متوقف']],
    ['weight','الوزن (كجم)','number'],['height','الطول (سم)','number'],['activity','النشاط',['قليل','خفيف','متوسط','عالي']],['aim','الهدف',['تخسيس','تثبيت','زيادة وزن']],['allergy','حساسية وممنوعات','area'],['likes','أكلات يحبها أو يرفضها','area']]],
  n: ['نظام غذائي', [['date','التاريخ','date'],['kcal','السعرات المستهدفة','number'],['m1','الفطار (كل بديل في سطر)','area'],['m2','سناك 1','area'],['m3','الغداء','area'],['m4','سناك 2','area'],['m5','العشاء','area'],['tips','المية والتعليمات','area']]],
  w: ['متابعة وزن', [['date','التاريخ','date'],['weight','الوزن','number'],['waist','الوسط (سم)','number'],['fat','نسبة الدهون %','number'],['note','ملاحظات','area']]],
  s: ['جلسة', [['date','التاريخ','date'],['before','الألم قبل (0-10)','number'],['after','الألم بعد (0-10)','number'],['subjective','كلام المريض (S)','area'],['objective','الفحص والقياسات (O)','area'],['assessment','التقييم (A)','area'],['treatment','العلاج المستخدم (P)','area'],['home','تمارين البيت','area'],['paid','المدفوع','number']]],
  a: ['موعد', [['date','التاريخ','date'],['time','الساعة','time'],['note','ملاحظة']]]
};
let S = { records: {}, url: '' };
const DEFAULTS = { name: 'د. هند السطوحي', welcome: 'مرحبا زوجتي غاليتي ♥️♥️', sub: 'منورة تطبيقك يا دكتورة، وربنا يجعل الشفا على إيديكي' };
const config = () => ({ ...DEFAULTS, ...S.records.config });
const all = type => Object.values(S.records).filter(r => r.type === type && !r.del);
const sessions = pid => all('s').filter(s => s.pid === pid).sort((a, b) => b.date.localeCompare(a.date));
const patient = id => all('p').find(p => p.id === id);

const PHYSIO = ['doctor','complaint','pain','rom','mmt','tests','goals','plan','total'];
const of = (type, pid) => all(type).filter(x => x.pid === pid).sort((a, b) => b.date.localeCompare(a.date) || b.u - a.u);
// معادلة Mifflin-St Jeor للبالغين
function calc(p) {
  const w = Number(of('w', p.id)[0]?.weight || p.weight), h = Number(p.height), age = Number(p.age), male = p.gender === 'ذكر';
  if (!w || !h || !age) return '<p>اكتبي الوزن والطول والسن لحساب السعرات.</p>';
  const bmi = w / (h / 100) ** 2;
  if (age < 18) return '<p class="warn">أقل من 18 سنة: معادلة البالغين مش مناسبة، استخدمي منحنيات النمو.</p>';
  const bmr = 10 * w + 6.25 * h - 5 * age + (male ? 5 : -161);
  const tdee = bmr * ({ 'قليل': 1.2, 'خفيف': 1.375, 'متوسط': 1.55, 'عالي': 1.725 }[p.activity] || 1.2);
  const goal = Math.max(male ? 1500 : 1200, tdee + ({ 'تخسيس': -500, 'زيادة وزن': 300 }[p.aim] || 0)), r = Math.round;
  return `<div class="grid">${stat('📏', 'كتلة الجسم: ' + (bmi < 18.5 ? 'نحافة' : bmi < 25 ? 'طبيعي' : bmi < 30 ? 'وزن زائد' : 'سمنة'), bmi.toFixed(1))}${stat('🎯', 'السعرات المقترحة', r(goal))}
    ${stat('💤', 'الحرق الأساسي', r(bmr))}${stat('🔥', 'الحرق اليومي', r(tdee))}${stat('🍗', 'بروتين (جم)', r(goal * .25 / 4))}${stat('🍞', 'كارب (جم)', r(goal * .45 / 4))}${stat('🥑', 'دهون (جم)', r(goal * .3 / 9))}${stat('💧', 'مية (لتر)', (w * .033).toFixed(1))}</div>
    <p><small>تقدير مبدئي: راجعيه حسب الحالة، خصوصًا الحمل والرضاعة والكلى والسكر.</small></p>`;
}
const MEALS = () => FORMS.n[1].slice(2);
function planText(n) { return MEALS().filter(([k]) => n[k]).map(([k, label]) => `*${label.split(' (')[0]}*\n` + String(n[k]).split('\n').filter(Boolean).map((x, i) => `${i + 1}) ${x}`).join('\n')).join('\n\n'); }
function planCard(n, p, phone) {
  const i = encodeURIComponent(n.id), pid = encodeURIComponent(p.id);
  return `<dl><dt>${esc(n.date)}${n.kcal ? ' — ' + esc(n.kcal) + ' سعر' : ''}</dt><dd>${esc(planText(n).replaceAll('*', ''))}</dd></dl><div class="imgs" data-plan="${esc(n.id)}"></div>
    <label class="item">+ صورة الوجبات<input type="file" accept="image/*" data-img="${esc(n.id)}" hidden></label>${link(`#form/n/${i}/${pid}`, 'تعديل النظام')}
    ${phone ? link(`https://wa.me/${phone}?text=${encodeURIComponent(planText(n))}`, 'إرسال النظام واتساب') : ''}<button data-del="${esc(n.id)}">حذف النظام</button>`;
}
// الصور بتتحفظ على الموبايل بس (مش بتترفع للسيرفر)
const range = prefix => IDBKeyRange.bound(prefix, prefix + '\uffff');
const imgKeys = prefix => idb('readonly', o => o.getAllKeys(range(prefix)));
const getKey = k => idb('readonly', o => o.get(k));
const delImages = id => idb('readwrite', o => o.delete(range(`img:${id}:`)));
async function showImages() {
  for (const box of document.querySelectorAll('.imgs')) for (const k of await imgKeys(`img:${box.dataset.plan}:`)) {
    const img = new Image(); img.src = await getKey(k); img.onclick = () => img.classList.toggle('big');
    const del = document.createElement('button'); del.textContent = 'حذف الصورة';
    del.onclick = async () => { if (confirm('تمسحي الصورة؟')) { await idb('readwrite', o => o.delete(k)); route(); } };
    box.append(img, del);
  }
}
async function addImage(planId, file) {
  const bmp = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = bmp.width * k; c.height = bmp.height * k;
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  await idb('readwrite', o => o.put(c.toDataURL('image/jpeg', .82), `img:${planId}:${Date.now()}`));
  route();
}
async function backup() {
  const images = {}; for (const k of await imgKeys('img:')) images[k] = await getKey(k);
  const reader = new FileReader();
  reader.onload = () => save(`drhend-backup-${today()}.json`, reader.result.split(',')[1], 'application/json');
  reader.readAsDataURL(new Blob([JSON.stringify({ records: S.records, images })]));
}

const DB = new Promise((ok, no) => { const r = indexedDB.open('drhend', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const idb = async (mode, fn) => { const db = await DB; return new Promise((ok, no) => { const t = db.transaction('kv', mode), r = fn(t.objectStore('kv')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); };
const store = () => idb('readwrite', o => o.put(S, 'state'));
async function commit() { try { await store(); } catch { alert('البيانات متحفظتش!'); } scheduleSync(); }

const link = (href, text, cls = 'item') => `<a class="${cls}" href="${href}">${text}</a>`;
const pLink = p => link('#file/' + encodeURIComponent(p.id), `<b>${esc(p.name)}</b> <small>${esc(p.diagnosis)}</small>`);
const apptList = list => list.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).map(a => { const p = patient(a.pid); return p ? `<li><span><b>${esc(p.name)}</b> <small>${esc(a.date)} ${esc(a.time)} ${esc(a.note)}</small></span><button data-open="${esc(p.id)}">الملف</button><button data-del="${esc(a.id)}">حذف</button></li>` : ''; }).join('') || '<li>مفيش مواعيد.</li>';
const details = (type, r) => '<dl>' + FORMS[type][1].filter(([k]) => r[k]).map(([k, label]) => `<dt>${label}</dt><dd>${esc(r[k])}</dd>`).join('') + '</dl>';

const tile = (icon, label, value) => `<i>${icon}</i><b>${value ?? ''}</b><span>${label}</span>`;
const go = (href, icon, label, value) => link(href, tile(icon, label, value), 'tile');
const stat = (icon, label, value) => `<div class="tile">${tile(icon, label, value)}</div>`;
// متأخر في المتابعة: عنده نظام ومفيش متابعة أو نظام جديد من أسبوعين
function late() {
  const limit = new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10);
  return all('p').filter(p => p.state === 'تحت العلاج' && of('n', p.id).length && ![...of('n', p.id), ...of('w', p.id)].some(x => x.date >= limit));
}
const PAGES = {
  late: () => `<h2>محتاجين متابعة</h2>${late().map(pLink).join('') || '<p>كله متابع.</p>'}`,
  plans: () => `<h2>الأنظمة الغذائية</h2>${all('n').sort((a, b) => b.date.localeCompare(a.date)).map(n => { const p = patient(n.pid); return p ? link('#file/' + encodeURIComponent(p.id), `<b>${esc(p.name)}</b> <small>${esc(n.date)} ${n.kcal ? esc(n.kcal) + ' سعر' : ''}</small>`) : ''; }).join('') || '<p>مفيش أنظمة لسه.</p>'}`,
  calc: () => `<h2>حاسبة السعرات</h2><form id="cf">${FORMS.p[1].filter(f => ['age','gender','weight','height','activity','aim'].includes(f[0])).map(([k, label, kind]) => `<label>${label}${Array.isArray(kind) ? `<select name="${k}">${kind.map(o => `<option>${o}</option>`).join('')}</select>` : `<input name="${k}" type="number" step="any" min="1" required>`}</label>`).join('')}<button>احسبي</button></form><div id="result"></div>`,
  home: () => {
    const month = today().slice(0, 7);
    return `<dl class="welcome"><div class="hearts"><i>♥</i><i>♥</i><i class="beat">❤️</i><i>♥</i><i>♥</i></div><dd>${esc(config().welcome)}</dd><dt>${esc(config().sub)}</dt></dl>
    <div class="grid">${go('#center', '🧠', 'مركز التغذية الذكي')}${go('#form/p', '➕', 'مريض جديد')}${go('#patients', '👥', 'المرضى', all('p').length)}${go('#plans', '🥗', 'الأنظمة الغذائية', all('n').length)}${go('#calc', '🔥', 'حاسبة السعرات')}
    ${go('#appts', '📅', 'مواعيد النهارده', all('a').filter(a => a.date === today()).length)}${go('#late', '⏰', 'محتاجين متابعة', late().length)}
    ${stat('⚖️', 'متابعات الشهر', all('w').filter(w => w.date.startsWith(month)).length)}${stat('💰', 'تحصيل الجلسات (ج.م)', all('s').filter(x => x.date.startsWith(month)).reduce((n, x) => n + (Number(x.paid) || 0), 0))}</div>
    <h2>مواعيد النهارده</h2><ul>${apptList(all('a').filter(a => a.date === today()))}</ul>`;
  },
  patients: () => `<input id="q" type="search" placeholder="ابحثي بالاسم أو الموبايل أو التشخيص"><div id="found"></div>${link('#form/p', '+ مريض جديد', 'item main')}`,
  appts: () => `<h2>المواعيد الجاية</h2><ul>${apptList(all('a').filter(a => a.date >= today()))}</ul><p>لإضافة موعد افتحي ملف المريض.</p>`,
  file: id => {
    const p = patient(id); if (!p) return '<p>الملف مش موجود.</p>';
    const ss = sessions(id), i = encodeURIComponent(id), phone = String(p.phone || '').replace(/[^\d+]/g, '');
    const wa = phone.replace(/^0/, '20').replace('+', ''), ws = of('w', id);
    return `<h2>${esc(p.name)}</h2>${p.alert || p.allergy ? `<dl class="warn"><dt>تحذير وحساسية</dt><dd>${esc([p.alert, p.allergy].filter(Boolean).join('\n'))}</dd></dl>` : ''}
      ${phone ? link('tel:' + phone, 'اتصال') + link('https://wa.me/' + wa, 'واتساب') : ''}${link(`#form/p/${i}`, 'تعديل البيانات')}${link(`#form/a/new/${i}`, '+ موعد')}
      <h2>التغذية العلاجية</h2>${calc(p)}${link(`#form/n/new/${i}`, '+ نظام غذائي جديد', 'item main')}${of('n', id).map(n => planCard(n, p, phone && wa)).join('')}
      <h2>متابعة الوزن</h2>${link(`#form/w/new/${i}`, '+ متابعة')}${ws.length ? `<p>التغير: ${(ws[0].weight - (p.weight || ws.at(-1).weight)).toFixed(1)} كجم</p>` : ''}${ws.map(w => details('w', w) + link(`#form/w/${encodeURIComponent(w.id)}/${i}`, 'تعديل')).join('')}
      <details><summary class="item">العلاج الطبيعي (${ss.length}${p.total ? ' من ' + esc(p.total) : ''} جلسة)</summary>${link(`#form/s/new/${i}`, '+ جلسة جديدة', 'item main')}${ss.map(x => details('s', x) + link(`#form/s/${encodeURIComponent(x.id)}/${i}`, 'تعديل الجلسة')).join('')}</details>
      <details><summary class="item">كل البيانات</summary>${details('p', p)}</details>
      <button data-xl="${esc(id)}">تقرير المريض Excel</button><button data-del="${esc(id)}">حذف المريض</button>`;
  },
  form: (type, id, pid) => {
    const [title, fields] = FORMS[type] || FORMS.p, old = S.records[id] || (type === 'f' ? foods().find(x => x.id === id) : null), last = type === 'n' && !old ? of('n', pid)[0] : null,
      r = type === 'c' ? config() : old || { ...last, date: today() };
    return `<h2>${title}</h2><form id="f" data-type="${esc(type)}" data-id="${esc(id && id !== 'new' ? id : '')}" data-pid="${esc(pid)}">` + (list => type !== 'p' ? list(fields) : list(fields.filter(f => !PHYSIO.includes(f[0]))) + `<details><summary class="item">بيانات العلاج الطبيعي</summary>${list(fields.filter(f => PHYSIO.includes(f[0])))}</details>`)(part => part.map(([k, label, kind = 'text']) => {
      const v = esc(r[k]), req = k === 'name' || k === 'date' ? 'required' : '';
      const input = Array.isArray(kind) ? `<select name="${k}">${kind.map(o => `<option${o === r[k] ? ' selected' : ''}>${o}</option>`).join('')}</select>`
        : kind === 'area' ? `<textarea name="${k}" rows="2">${v}</textarea>` : `<input name="${k}" type="${kind}" step="any" min="0" value="${v}" ${req}>`;
      return `<label>${label}${input}</label>`;
    }).join('')) + '<button>حفظ</button></form>';
  },
  more: () => '<div class="grid">' + [['form/c/config','✏️ الاسم والترحيب'],['themes','الشكل'],['security','الأمان'],['backup','النسخ الاحتياطي و Excel'],['server','المزامنة']].map(([h, t]) => go('#' + h, t.split(' ')[0].length < 3 ? t.split(' ')[0] : ({ themes: '🎨', security: '🔒', backup: '💾', server: '☁️' })[h], h.startsWith('form') ? t.slice(t.indexOf(' ') + 1) : t)).join('') + '</div>',
  themes: () => `<h2>الشكل</h2><select id="theme">${[['brand','ألوان اللوجو'],['emerald','أخضر داكن وذهبي'],['gold','أسود وذهبي'],['green','أخضر'],['navy','كحلي'],['light','أبيض فاتح']].map(([v, t]) => `<option value="${v}"${v === document.documentElement.dataset.theme ? ' selected' : ''}>${t}</option>`).join('')}</select>`,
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
  if (page === 'file') showImages();
  window.afterRoute?.();
  document.querySelector('header p').textContent = `${config().name} — تغذية علاجية وعلاج طبيعي`;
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
  sheet('المرضى', 'p', ps); for (const [t, title] of [['n', 'الأنظمة'], ['w', 'المتابعة']]) sheet(title, t, all(t).filter(x => ps.some(p => p.id === x.pid))); sheet('الجلسات', 's', all('s').filter(s => ps.some(p => p.id === s.pid)));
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
  e.preventDefault(); const f = e.target;
  if (f.id !== 'f' && f.id !== 'cf') return;
  if (f.id === 'cf') { $('result').innerHTML = calc({ ...Object.fromEntries(new FormData(f)), id: '' }); return; }
  const { type, pid } = f.dataset, id = f.dataset.id || crypto.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2);
  S.records[id] = { ...Object.fromEntries(new FormData(f)), id, type, pid: pid || undefined, u: Date.now() };
  await commit(); location.replace(type === 'f' ? '#foods' : type === 'c' ? '#home' : '#file/' + encodeURIComponent(pid || id));
});
document.addEventListener('click', async e => {
  const t = e.target, d = t.dataset;
  if ('open' in d) location.hash = 'file/' + encodeURIComponent(d.open);
  if ('xl' in d) excel(d.xl);
  if (d.del && confirm('تأكيد الحذف؟')) {
    const isPatient = S.records[d.del].type === 'p';
    for (const r of Object.values(S.records)) if (r.type === 'n' && !r.del && (r.id === d.del || r.pid === d.del)) await delImages(r.id);
    if (isPatient) Object.values(S.records).filter(r => r.pid === d.del && !r.del).forEach(r => remove(r.id));
    remove(d.del); await commit(); isPatient ? location.replace('#patients') : route();
  }
  if (t.id === 'bk') await backup();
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
  Android.paint(v('--head'), v('--bg'), v('--card'), v('--accent'), v('--onaccent'), ['light', 'brand'].includes(document.documentElement.dataset.theme));
}
window.lockState = on => { if ($('lock')) $('lock').checked = on; };
document.addEventListener('input', e => { if (e.target.id === 'q') search(e.target.value); });
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'theme') { document.documentElement.dataset.theme = t.value; localStorage.setItem('theme', t.value); paint(); }
  if (t.id === 'lock') { const on = t.checked; t.checked = !on; window.Android ? Android.setLock(on) : alert('القفل في تطبيق أندرويد بس'); }
  if (t.dataset.img && t.files[0]) addImage(t.dataset.img, t.files[0]).catch(() => alert('الصورة متحفظتش'));
  if (t.id === 'rs' && t.files[0]) try {
    const data = JSON.parse(await t.files[0].text()), list = Object.values(data.records).filter(valid);
    if (confirm(`استرجاع ${list.length} سجل؟`)) { merge(Object.fromEntries(list.map(r => [r.id, { ...r, u: Date.now() }]))); for (const [k, v] of Object.entries(data.images || {})) if (k.startsWith('img:') && String(v).startsWith('data:image/')) await idb('readwrite', o => o.put(v, k));
      await commit(); alert('تم الاسترجاع'); }
  } catch { alert('الملف مش نسخة صحيحة'); }
});
(async () => {
  try { S = await idb('readonly', o => o.get('state')) || S; } catch { return alert('مش قادر أفتح قاعدة البيانات'); }
  addEventListener('hashchange', route); route(); paint(); syncNow();
  addEventListener('online', scheduleSync); setInterval(() => { if (!document.hidden) syncNow(); }, 30000);
})();
