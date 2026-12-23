// مركز التغذية الذكي: يضيف على نفس السجلات ونفس قاعدة البيانات
FORMS.p[1].push(['target','الوزن المستهدف','number'], ['cond','حالة تحتاج إشراف طبي',['لا يوجد','حمل أو رضاعة','كلى','سكري','حالة أخرى']]);
FORMS.w[1].splice(-1, 0, ['belly','البطن (سم)','number'], ['hip','الأرداف (سم)','number'], ['muscle','الكتلة العضلية (كجم)','number']);
FORMS.n[1].push(['pre','وجبة قبل التمرين','area'], ['post','وجبة بعد التمرين','area']);
FORMS.c[1].push(['clinic','اسم العيادة'], ['address','عنوان العيادة'], ['cphone','تليفون العيادة']);
const FOOD_KEYS = ['kcal','p','c','f','fiber','sugar'];
FORMS.f = ['صنف غذائي (لكل 100 جم)', [['name','اسم الصنف'], ...['السعرات','البروتين','الكربوهيدرات','الدهون','الألياف','السكريات'].map((l, i) => [FOOD_KEYS[i], l, 'number'])]];
FORMS.m = ['وجبة محفوظة', [['name','اسم الوجبة'], ['items','المكونات','area'], ['kcal','السعرات']]];
// قيم تقريبية لكل 100 جم
const BASE = `عيش بلدي|250|9|51|1.5|7|2
عيش أبيض|265|9|49|3.2|2.7|5
أرز أبيض مطبوخ|130|2.7|28|0.3|0.4|0
مكرونة مسلوقة|157|5.8|31|0.9|1.8|0.6
شوفان|389|17|66|7|11|1
بطاطس مسلوقة|87|1.9|20|0.1|1.8|0.9
بطاطا مشوية|90|2|21|0.2|3.3|6.5
فول مدمس|110|7.6|19.6|0.4|5.4|1.8
عدس مطبوخ|116|9|20|0.4|7.9|1.8
حمص مسلوق|164|8.9|27|2.6|7.6|4.8
طعمية|333|13|32|18|5|2
كشري|160|5|30|2.5|3|2
محشي كرنب|150|3|22|6|2.5|3
ملوخية مطبوخة|55|3|5|3|2.5|0.5
شاورما فراخ|215|20|8|11|1|2
بيتزا|266|11|33|10|2.3|3.6
صدور فراخ مشوية|165|31|0|3.6|0|0
لحم بقري قليل الدهن|217|26|0|12|0|0
كبدة|175|27|5|5|0|0
سمك بلطي مشوي|128|26|0|2.7|0|0
تونة مصفاة في مية|116|26|0|0.8|0|0
بيض مسلوق|155|13|1.1|11|0|1.1
لبن كامل الدسم|61|3.2|4.8|3.3|0|5
زبادي|61|3.5|4.7|3.3|0|4.7
زبادي يوناني خالي الدسم|59|10|3.6|0.4|0|3.2
جبنة قريش|98|11|3.4|4.3|0|2.7
جبنة بيضاء|264|14|4|21|0|4
خيار|15|0.7|3.6|0.1|0.5|1.7
طماطم|18|0.9|3.9|0.2|1.2|2.6
خس|15|1.4|2.9|0.2|1.3|0.8
جزر|41|0.9|10|0.2|2.8|4.7
تفاح|52|0.3|14|0.2|2.4|10
موز|89|1.1|23|0.3|2.6|12
برتقال|47|0.9|12|0.1|2.4|9
جوافة|68|2.6|14|1|5.4|9
بلح|282|2.5|75|0.4|8|63
لوز|579|21|22|50|12.5|4.4
سوداني|567|26|16|49|8.5|4.7
عين جمل|654|15|14|65|6.7|2.6
زيت زيتون|884|0|0|100|0|0
طحينة|595|17|21|54|9|0.5
واي بروتين|400|80|8|6|0|4`.split('\n').map((l, i) => { const [name, ...v] = l.split('|'); return { id: 'food-' + i, type: 'f', name, ...Object.fromEntries(FOOD_KEYS.map((k, j) => [k, +v[j]])) }; });
const foods = () => [...BASE.filter(b => !S.records[b.id]), ...all('f')].sort((a, b) => a.name.localeCompare(b.name, 'ar'));
let meal = [];
const totals = () => FOOD_KEYS.map(k => meal.reduce((n, x) => n + (Number(x.food[k]) || 0) * x.g / 100, 0));
const sum = t => `${Math.round(t[0])} سعر | بروتين ${t[1].toFixed(1)} | كارب ${t[2].toFixed(1)} | دهون ${t[3].toFixed(1)} | ألياف ${t[4].toFixed(1)}`;
const opt = list => list.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('');
const num = (name, label, min, max, req = 'required') => `<label>${label}<input name="${name}" type="number" step="any" min="${min}" max="${max}" ${req}></label>`;
const sel = (name, label, items) => `<label>${label}<select name="${name}">${opt(items)}</select></label>`;

Object.assign(PAGES, {
  center: () => `<h2>مركز التغذية الذكي</h2><div class="grid">${go('#tools', '🧮', 'كل الحاسبات')}${go('#foods', '🍎', 'قاعدة الأغذية', foods().length)}${go('#meal', '🍽️', 'حاسبة الوجبات')}${go('#plans', '🥗', 'أنظمة المرضى')}</div>`,
  tools: () => `<h2>الحاسبات</h2><form id="tf">${num('age','السن',2,110)}${sel('sex','النوع',[['f','أنثى'],['m','ذكر']])}${num('h','الطول (سم)',80,250)}${num('w','الوزن (كجم)',15,350)}
    ${sel('act','النشاط',[[1.2,'قليل'],[1.375,'خفيف'],[1.55,'متوسط'],[1.725,'عالي'],[1.9,'رياضي محترف']])}${sel('cond','حالة خاصة',[['','لا يوجد'],['1','حمل / رضاعة / كلى / سكري / مرض مزمن']])}${sel('sport','رياضي؟',[['','لا'],['1','نعم']])}
    ${num('neck','محيط الرقبة (سم) لنسبة الدهون',20,70,'')}${num('waist','الوسط (سم)',40,220,'')}${num('hip','الأرداف (سم) للسيدات',50,220,'')}
    ${sel('met','نشاط رياضي',[[3.5,'مشي'],[4.3,'مشي سريع'],[8,'جري'],[7,'عجلة'],[6,'سباحة'],[5,'حديد']])}${num('min','مدة التمرين (دقيقة)',0,600,'')}<button>احسبي</button></form><div id="result"></div>`,
  foods: () => `<h2>قاعدة الأغذية</h2>${link('#form/f', '+ صنف جديد', 'item main')}<input id="fq" type="search" placeholder="ابحثي باسم الطعام"><ul id="foodList"></ul><p><small>القيم لكل 100 جم وتقريبية، راجعيها قبل الاعتماد عليها.</small></p>`,
  meal: () => `<h2>حاسبة الوجبات</h2><select id="mfood">${opt(foods().map(x => [x.id, x.name]))}</select><input id="mg" type="number" min="1" max="3000" value="100" aria-label="جرام"><button id="madd">إضافة للوجبة (جرام)</button><ul id="mealList"></ul>
    <input id="mname" placeholder="اسم الوجبة"><button id="msave">حفظ الوجبة</button><select id="mpatient">${opt(all('p').map(p => [p.id, p.name]))}</select><select id="mslot">${opt(FORMS.n[1].filter(f => /^(m\d|pre|post)$/.test(f[0])).map(f => [f[0], f[1].split(' (')[0]]))}</select><button id="mplan">إضافة لنظام المريض</button>
    <h2>وجبات محفوظة</h2>${all('m').map(m => `<dl><dt>${esc(m.name)} — ${esc(m.kcal)} سعر</dt><dd>${esc(m.items)}</dd></dl><button data-del="${esc(m.id)}">حذف</button>`).join('')}`
});

function drawFoods(q = '') {
  $('foodList').innerHTML = foods().filter(x => x.name.includes(q)).map(x => `<li><span><b>${esc(x.name)}</b> <small>${esc(x.kcal)} سعر | ب ${esc(x.p)} ك ${esc(x.c)} د ${esc(x.f)} ألياف ${esc(x.fiber)} سكر ${esc(x.sugar)}</small></span><button data-fedit="${esc(x.id)}">تعديل</button><button data-fdel="${esc(x.id)}">حذف</button></li>`).join('');
}
function drawMeal() {
  $('mealList').innerHTML = meal.map((x, i) => `<li><span>${esc(x.food.name)} ${x.g} جم</span><button data-mx="${i}">حذف</button></li>`).join('') + `<li><b>${sum(totals())}</b></li>`;
}
function tools(d) {
  const w = +d.w, h = +d.h, age = +d.age, male = d.sex === 'm', bmi = w / (h / 100) ** 2;
  const row = (label, value, how) => `<dl><dt>${label}</dt><dd><b>${value}</b></dd><dt>${how}</dt></dl>`;
  let out = row('مؤشر كتلة الجسم', age < 18 ? bmi.toFixed(1) + ' (يقيم بمنحنيات النمو)' : bmi.toFixed(1), 'الوزن ÷ مربع الطول بالمتر');
  if (age < 18 || d.cond) return out + '<p class="warn">الحالة دي محتاجة تقييم المختص، فمفيش توصيات آلية.</p>';
  const bmr = 10 * w + 6.25 * h - 5 * age + (male ? 5 : -161), tdee = bmr * d.act, r = Math.round, floor = male ? 1500 : 1200;
  const lose = Math.max(floor, tdee - 500), prot = d.sport ? [1.4, 2] : [1, 1.4];
  out += row('الحرق الأساسي BMR', r(bmr) + ' سعر', 'Mifflin-St Jeor: 10×الوزن + 6.25×الطول − 5×السن ' + (male ? '+ 5' : '− 161'))
    + row('الاحتياج اليومي TDEE', r(tdee) + ' سعر', 'BMR × معامل النشاط')
    + row('تخسيس / تثبيت / زيادة', `${r(lose)} / ${r(tdee)} / ${r(tdee + 300)}`, 'تقريبًا −500 للتخسيس (بحد أدنى) و +300 للزيادة')
    + row('البروتين', `${r(w * prot[0])} - ${r(w * prot[1])} جم`, `${prot[0]} إلى ${prot[1]} جم لكل كجم`)
    + row('دهون / كارب (للتثبيت)', `${r(tdee * .28 / 9)} / ${r((tdee * .72 - w * prot[0] * 4) / 4)} جم`, 'دهون 28% والكارب هو الباقي بعد البروتين')
    + row('الوزن الصحي', `${(18.5 * (h / 100) ** 2).toFixed(1)} - ${(24.9 * (h / 100) ** 2).toFixed(1)} كجم`, 'BMI من 18.5 إلى 24.9')
    + row('المية', `${(w * .03).toFixed(1)} - ${(w * .035).toFixed(1)} لتر`, '30 إلى 35 مل لكل كجم، وتزيد مع التمرين والحر');
  const girth = male ? d.waist - d.neck : +d.waist + +d.hip - d.neck;
  if (d.neck && d.waist && (male || d.hip) && girth > 0) out += row('نسبة الدهون', (495 / (male ? 1.0324 - .19077 * Math.log10(girth) + .15456 * Math.log10(h) : 1.29579 - .35004 * Math.log10(girth) + .221 * Math.log10(h)) - 450).toFixed(1) + '%', 'معادلة البحرية الأمريكية (تقديرية)');
  if (+d.min) out += row('سعرات التمرين', r(d.met * w * d.min / 60) + ' سعر', 'MET × الوزن × الساعات');
  return out + '<p><small>النتائج تقديرية وليست تشخيصًا طبيًا.</small></p>';
}
// المرضى أصحاب الحالات الخاصة: من غير أرقام آلية
const baseCalc = calc;
calc = p => p.cond && p.cond !== 'لا يوجد' ? `<p class="warn">${esc(p.cond)}: النظام يتحدد بمراجعة المختص، من غير توصيات آلية.</p>` : baseCalc(p);

function chart(list, key, label) {
  const pts = list.filter(x => +x[key] > 0).reverse(); if (pts.length < 2) return '';
  const v = pts.map(x => +x[key]), min = Math.min(...v), span = Math.max(...v) - min || 1;
  return `<dl><dt>${label}: من ${v[0]} إلى ${v.at(-1)}</dt><svg viewBox="0 0 300 90" width="100%" direction="ltr"><polyline fill="none" stroke="var(--accent)" stroke-width="3" points="${v.map((n, i) => `${10 + i * 280 / (v.length - 1)},${80 - (n - min) / span * 70}`).join(' ')}"/></svg></dl>`;
}
function pdf(pid, plan) {
  const p = patient(pid), cf = config(), ws = of('w', pid), n = plan ? S.records[plan] : of('n', pid)[0];
  const table = (type, list) => { const cols = FORMS[type][1].filter(f => list.some(x => x[f[0]])); return `<table><tr>${cols.map(c => `<th>${c[1]}</th>`).join('')}</tr>${list.map(x => `<tr>${cols.map(c => `<td>${esc(x[c[0]])}</td>`).join('')}</tr>`).join('')}</table>`; };
  const html = `<html dir="rtl"><head><meta charset="utf-8"><style>body{font-family:sans-serif;color:#143c30}h1{color:#0f4d3a;border-bottom:3px solid #c9a227}h2{color:#0f4d3a;font-size:15px}table{width:100%;border-collapse:collapse;font-size:11px}td,th{border:1px solid #c9a227;padding:4px}dd{white-space:pre-wrap;margin:0 0 6px}dt{color:#666}</style></head><body>
    <h1>${esc(cf.name)}</h1><p>${esc([cf.clinic, cf.address, cf.cphone].filter(Boolean).join(' — '))}</p><p><b>${esc(p.name)}</b> | السن ${esc(p.age)} | الطول ${esc(p.height)} | الوزن ${esc(p.weight)} | المستهدف ${esc(p.target || '—')} | ${today()}</p>
    ${plan ? '' : `<h2>التقييم والاحتياجات</h2>${calc(p).replace(/<i>.*?<\/i>/g, '').replaceAll('class="tile"', '')}<h2>القياسات (الأحدث أولًا)</h2>${table('w', ws)}${ws.length ? `<p>تغير الوزن عن البداية: ${(ws[0].weight - (p.weight || ws.at(-1).weight)).toFixed(1)} كجم</p>` : ''}`}
    ${n ? `<h2>النظام الغذائي ${esc(n.date)} ${n.kcal ? '— ' + esc(n.kcal) + ' سعر' : ''}</h2><dd>${esc(planText(n).replaceAll('*', ''))}</dd>` : ''}<p><small>الحسابات تقديرية وليست تشخيصًا طبيًا.</small></p></body></html>`;
  if (window.Android) return Android.printHtml(`${p.name}-${today()}`, html);
  const win = open(''); win.document.write(html); win.print();
}
const baseFile = PAGES.file, baseCard = planCard;
planCard = (n, p, phone) => baseCard(n, p, phone) + `<button data-pdf="${esc(p.id)}" data-plan="${esc(n.id)}">النظام PDF</button>`;
PAGES.file = id => { const ws = of('w', id); return baseFile(id) + (patient(id) ? chart(ws, 'weight', 'الوزن') + chart(ws, 'waist', 'الوسط') + chart(ws, 'muscle', 'العضلات') + `<button data-pdf="${esc(id)}">تقرير المتابعة PDF</button>` : ''); };

document.addEventListener('submit', e => { if (e.target.id === 'tf') { e.preventDefault(); $('result').innerHTML = tools(Object.fromEntries(new FormData(e.target))); } });
document.addEventListener('input', e => { if (e.target.id === 'fq') drawFoods(e.target.value.trim()); });
document.addEventListener('click', async e => {
  const t = e.target, d = t.dataset;
  if (d.pdf) pdf(d.pdf, d.plan);
  if (d.fedit) location.hash = 'form/f/' + encodeURIComponent(d.fedit);
  if (d.fdel && confirm('حذف الصنف؟')) { S.records[d.fdel] = { id: d.fdel, type: 'f', del: 1, u: Date.now() }; await commit(); drawFoods($('fq').value); }
  if (t.id === 'madd') { const food = foods().find(x => x.id === $('mfood').value), g = +$('mg').value; if (!food || !(g > 0 && g <= 3000)) return alert('اكتبي وزن صحيح'); meal.push({ food, g }); drawMeal(); }
  if (d.mx) { meal.splice(+d.mx, 1); drawMeal(); }
  if (t.id === 'msave' || t.id === 'mplan') {
    if (!meal.length) return alert('ضيفي أصناف الأول');
    const items = meal.map(x => `${x.food.name} ${x.g}جم`).join(' + '), kcal = Math.round(totals()[0]), name = $('mname').value.trim(), id = 'r' + Date.now();
    if (t.id === 'msave') { if (!name) return alert('اكتبي اسم الوجبة'); S.records[id] = { id, type: 'm', name, items, kcal, date: today(), u: Date.now() }; await commit(); route(); return; }
    const pid = $('mpatient').value, slot = $('mslot').value; if (!pid) return alert('ضيفي مريض الأول');
    const n = of('n', pid)[0] || { id, type: 'n', pid, date: today() };
    S.records[n.id] = { ...n, ...Object.fromEntries(SECTIONS.map(([k]) => [k, options(n, k).join('\n\n')])), v: 2, [slot]: [...options(n, slot), `${name ? name + ': ' : ''}${items} (${kcal} سعر)`].join('\n\n'), u: Date.now() };
    await commit(); alert('اتضافت لنظام المريض');
  }
});
window.afterRoute = () => { if ($('foodList')) drawFoods(); if ($('mealList')) drawMeal(); };

// صورة النظام الغذائي للإرسال للمريض
async function planImage(planId) {
  const n = S.records[planId], p = patient(n.pid), cf = config(), W = 1080, pad = 60;
  const c = document.createElement('canvas'), x = c.getContext('2d'), lines = [];
  const add = (text, size = 34, color = '#17393b', bold = false, gap = 10) => {
    x.font = `${bold ? 'bold ' : ''}${size}px sans-serif`;
    let line = '';
    const push = () => { lines.push({ line, size, color, bold, h: size * 1.45 }); line = ''; };
    for (const word of String(text).split(/\s+/).filter(Boolean)) {
      if (line && x.measureText(line + ' ' + word).width > W - pad * 2) push();
      line = line ? line + ' ' + word : word;
    }
    if (line) push();
    if (lines.length) lines.at(-1).h += gap;
  };
  add(cf.name, 52, '#c9226f', true);
  add([cf.clinic, cf.address, cf.cphone].filter(Boolean).join(' — '), 28, '#5f7c7e');
  add(`النظام الغذائي: ${p.name}`, 44, '#17393b', true);
  add(`${n.date}${n.kcal ? '  |  ' + n.kcal + ' سعر في اليوم' : ''}`, 34, '#2e8c90', true, 30);
  for (const [k, label] of MEALS()) {
    if (!n[k]) continue;
    add(label.split(' (')[0], 42, '#2e8c90', true);
    String(n[k]).split('\n').filter(t => t.trim()).forEach((t, i, all) => add(all.length > 1 && k !== 'tips' ? `اختيار ${i + 1}: ${t}` : t));
    if (lines.length) lines.at(-1).h += 24;
  }
  let logo = null;
  if (window.Android) { logo = new Image(); logo.src = 'data:image/png;base64,' + Android.logo(); await logo.decode().catch(() => logo = null); }
  const top = logo ? 260 : 60;
  c.width = W; c.height = Math.ceil(lines.reduce((s, l) => s + l.h, top + 60));
  if (c.height > 12000) return alert('النظام طويل جدًا على صورة واحدة، قسميه لنظامين');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, c.height);
  x.fillStyle = '#f24493'; x.fillRect(0, 0, W, 16); x.fillStyle = '#3ba7aa'; x.fillRect(0, c.height - 16, W, 16);
  if (logo) x.drawImage(logo, (W - 200) / 2, 40, 200, 200);
  x.direction = 'rtl'; x.textAlign = 'right'; x.textBaseline = 'top';
  let y = top;
  for (const l of lines) { x.font = `${l.bold ? 'bold ' : ''}${l.size}px sans-serif`; x.fillStyle = l.color; x.fillText(l.line, W - pad, y); y += l.h; }
  const name = `diet-${p.name}-${n.date}.png`.replace(/[\\/:*?"<>|]/g, '-'), data = c.toDataURL('image/png').split(',')[1];
  if (window.Android) Android.saveImage(name, data); else save(name, data, 'image/png');
}
const cardWithPdf = planCard;
planCard = (n, p, phone) => cardWithPdf(n, p, phone) + `<button data-pic="${esc(n.id)}">حفظ النظام كصورة</button>`;
document.addEventListener('click', e => { if (e.target.dataset.pic) planImage(e.target.dataset.pic).catch(() => alert('الصورة متحفظتش')); });
