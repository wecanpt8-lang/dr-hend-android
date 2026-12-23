// تقرير المريض كصورة، وخانة لكل عنصر فيه
const TIPS = 'شرب 2 – 2.5 لتر مياه يوميًا.\nالنوم من 7 – 9 ساعات يوميًا.\nالالتزام بمواعيد وكميات الوجبات المحددة.\nالبدء بالبروتين والسلطة في كل وجبة.\nالمضغ ببطء، مع مراعاة وجود كوب مياه مع الوجبة.\nتقليل الملح والسكريات.\nالمشي لمدة 30 دقيقة يوميًا حسب القدرة.';
const SECTIONS = [['m1','الإفطار','☀️'],['m2','سناك 1','🍎'],['m3','الغداء','🥗'],['m4','سناك 2','🍎'],['m5','العشاء','🌙'],['pre','قبل التمرين','💪'],['post','بعد التمرين','🥤']];
FORMS.n[1].push(['labs','التحاليل المطلوبة (كل تحليل في سطر)','area']);
FORMS.c[1].push(['slogan','الشعار أعلى التقرير'], ['footer','الجملة أسفل التقرير']);
// النسخة 2: البدائل مفصولة بسطر فاضي، والأنظمة القديمة كل سطر بديل
const options = (n, k) => String(n[k] || '').split(n.v ? /\n\s*\n/ : /\n/).map(t => t.trim()).filter(Boolean);
planText = n => SECTIONS.filter(([k]) => n[k]).map(([k, label]) => `*${label}*\n` + options(n, k).map((o, i) => `${i + 1}) ${o.split('\n').join('، ')}`).join('\n')).join('\n\n')
  + (n.tips ? `\n\n*التعليمات*\n${n.tips}` : '') + (n.labs ? `\n\n*التحاليل المطلوبة*\n${n.labs}` : '');

const basicForm = PAGES.form;
PAGES.form = (type, id, pid) => {
  if (type !== 'n') return basicForm(type, id, pid);
  const old = S.records[id], n = old || { ...of('n', pid)[0], date: today() };
  const meals = SECTIONS.map(([k, label, icon]) => {
    const list = options(n, k), count = Math.max(5, list.length);
    return `<details${k === 'm1' ? ' open' : ''}><summary class="item">${icon} ${label}</summary><input type="hidden" name="${k}" value="${esc(list.join('\n\n')).replace(/\n/g, '&#10;')}">${Array.from({ length: count }, (_, i) => `<label>اختيار ${i + 1}<textarea rows="3" data-m="${k}" placeholder="كل صنف في سطر">${esc(list[i])}</textarea></label>`).join('')}</details>`;
  }).join('');
  return `<h2>النظام الغذائي</h2><form id="f" data-type="n" data-id="${esc(old ? id : '')}" data-pid="${esc(pid)}"><input type="hidden" name="v" value="2">
    <label>التاريخ<input name="date" type="date" value="${esc(n.date)}" required></label><label>السعرات المستهدفة (اختياري)<input name="kcal" type="number" min="0" value="${esc(n.kcal)}"></label>${meals}
    <label>التعليمات العامة (كل تعليمة في سطر)<textarea name="tips" rows="7">${esc(n.tips ?? TIPS)}</textarea></label>
    <label>التحاليل المطلوبة (كل تحليل في سطر)<textarea name="labs" rows="4" placeholder="CBC">${esc(n.labs)}</textarea></label><button>حفظ</button></form>`;
};
document.addEventListener('input', e => {
  const k = e.target.dataset.m; if (!k) return;
  // السطر الفاضي جوه الاختيار بيتشال عشان ما يتقسمش لاختيارين
  $('f').elements[k].value = [...document.querySelectorAll(`[data-m="${k}"]`)].map(t => t.value.replace(/\n\s*\n+/g, '\n').trim()).filter(Boolean).join('\n\n');
});

async function planImage(planId) {
  const n = S.records[planId], p = patient(n.pid), cf = config(), W = 1080, G = '#24502b', O = '#8a9a2b', Y = '#d99a1e';
  const logo = new Image(); logo.src = REPORT_LOGO; await logo.decode();
  const c = document.createElement('canvas'), x = c.getContext('2d');
  const font = (s, b) => x.font = `${b ? 'bold ' : ''}${s}px sans-serif`;
  const text = (t, px, y, size, color = G, bold = false, align = 'center') => { font(size, bold); x.fillStyle = color; x.textAlign = align; x.direction = 'rtl'; x.fillText(t, px, y); };
  const box = (l, t, w, h, fill, stroke = O, r = 16) => { x.beginPath(); x.roundRect(l, t, w, h, r); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = 2; x.stroke(); } };
  const wrap = (t, width, size) => { font(size); const out = []; let line = ''; for (const w of t.split(/\s+/)) { if (line && x.measureText(line + ' ' + w).width > width) { out.push(line); line = w; } else line = line ? line + ' ' + w : w; } return out.concat(line || []); };
  const bullets = (t, width, size) => String(t || '').split('\n').filter(s => s.trim()).flatMap(s => wrap(s.trim(), width - 26, size).map((l, i) => [l, !i]));
  const drawBullets = (lines, right, y, size) => lines.forEach(([l, first], i) => { if (first) text('•', right, y + i * size * 1.45, size, G, true, 'right'); text(l, right - 24, y + i * size * 1.45, size, '#16251a', false, 'right'); });

  // حساب ارتفاع كل صف قبل الرسم
  const rows = [];
  for (const [k, label, icon] of SECTIONS) {
    const list = options(n, k);
    for (let i = 0; i < list.length; i += 5) {
      const group = list.slice(i, i + 5), cols = Math.max(group.length, 1), width = 880 / cols, size = 19;
      const cells = group.map(o => bullets(o, width - 14, size));
      rows.push({ label, icon, cells, width, size, start: i, h: Math.max(140, 100 + Math.max(...cells.map(q => q.length)) * size * 1.45) });
    }
  }
  const tips = bullets(n.tips, n.labs ? 620 : 960, 21), labs = bullets(n.labs, 300, 23);
  const bottom = Math.max(tips.length * 30, labs.length * 34) + 90;
  c.width = W; c.height = Math.ceil(470 + rows.reduce((s, r) => s + r.h + 12, 0) + bottom + 90);
  if (c.height > 9000) return alert('النظام طويل جدًا على صورة واحدة، قسميه لنظامين');
  x.textBaseline = 'middle';
  x.fillStyle = '#fffefa'; x.fillRect(0, 0, W, c.height);
  const corner = (cx, cy, sx, sy) => { x.save(); x.translate(cx, cy); x.scale(sx, sy); for (const [col, s] of [[Y, 1], [G, .85]]) { x.fillStyle = col; x.beginPath(); x.moveTo(0, 0); x.lineTo(250 * s, 0); x.quadraticCurveTo(50 * s, 50 * s, 0, 260 * s); x.fill(); }
    x.fillStyle = O; for (let i = 0; i < 6; i++) { x.beginPath(); x.ellipse(90 + i * 22, 75 + i * 9 + (i % 2 ? 22 : -10), 24, 9, i % 2 ? .9 : -.5, 0, 7); x.fill(); } x.restore(); };
  corner(0, 0, 1, 1); corner(W, 0, -1, 1);
  box(8, 8, W - 16, c.height - 16, null, Y, 28);
  x.drawImage(logo, 400, 14, 280, 239);
  text(`• ${cf.slogan || 'حركة أفضل .. تغذية أذكى .. حياة صحية'} •`, W / 2, 292, 26, G, true);
  const [yy, mm, dd] = n.date.split('-');
  box(620, 320, 420, 60, '#fff'); box(40, 320, 360, 60, '#fff');
  text(`اسم المريض : ${p.name}`, 830, 351, 30, G, true); text(`📅 التاريخ : ${dd}/${mm}/${yy}`, 220, 351, 28, G, true);
  text(`🌿 النظام الغذائي${n.kcal ? ` (${n.kcal} سعر)` : ''} 🌿`, W / 2, 425, 42, G, true);
  let y = 465;
  const male = p.gender === 'ذكر';
  for (const r of rows) {
    box(20, y, 1040, r.h, '#fdfcf3');
    box(28, y + 8, 128, r.h - 16, '#eef0d8', null);
    text(r.icon, 92, y + r.h / 2 - 25, 46); text(r.label, 92, y + r.h / 2 + 35, 26, G, true);
    box(700, y, 360, 36, G, null, 12);
    text(`${male ? 'اختار' : 'اختاري'} ${r.label.startsWith('سناك') ? 'اختيارًا واحدًا:' : 'وجبة واحدة يوميًا'}`, 880, y + 19, 21, '#fff', true);
    r.cells.forEach((cell, i) => {
      const right = 1048 - i * r.width, mid = right - r.width / 2;
      x.fillStyle = O; x.beginPath(); x.arc(mid, y + 58, 17, 0, 7); x.fill();
      text(String(r.start + i + 1), mid, y + 59, 22, '#fff', true);
      drawBullets(cell, right - 4, y + 94, r.size);
      if (i) { x.strokeStyle = '#d5d9b0'; x.beginPath(); x.moveTo(right, y + 44); x.lineTo(right, y + r.h - 10); x.stroke(); }
    });
    y += r.h + 12;
  }
  const panel = (l, w, title, lines, size, step) => { box(l, y, w, bottom, '#fff'); box(l + 10, y + 8, w - 20, 44, G, null, 22); text(title, l + w / 2, y + 31, 26, '#fff', true);
    lines.forEach((q, i) => drawBullets([q], l + w - 18, y + 76 + i * step, size)); };
  if (n.labs) { panel(380, 680, '🌿 التعليمات العامة', tips, 21, 30); panel(20, 345, '🧪 التحاليل المطلوبة', labs, 23, 34); }
  else panel(20, 1040, '🌿 التعليمات العامة', tips, 21, 30);
  text(`💛 ${cf.footer || 'صحتك هدفنا .. والتزامك هو الطريق'} 💛`, W / 2, y + bottom + 40, 28, G, true);
  const name = `diet-${p.name}-${n.date}.png`.replace(/[\\/:*?"<>|]/g, '-'), data = c.toDataURL('image/png').split(',')[1];
  if (window.Android) Android.saveImage(name, data); else save(name, data, 'image/png');
}
