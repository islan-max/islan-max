// Gera as imagens do README no estilo do GitHub: visão geral, stack, cartões de projeto, atividade e práticas.
import { LOGOS } from './logos.mjs';
import { TOKENS, LANG_FALLBACK, num, pt, width, wrap, icon, text, box, label, doc } from './primer.mjs';

const MES = ['jan.', 'fev.', 'mar.', 'abr.', 'mai.', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];
const MES_LONGO = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const pct1 = (n) => `${n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
const langColor = (name, color) => color || LANG_FALLBACK[name] || '#8b949e';

/** Mês com mais contribuições entre os anos mostrados. */
function peak(D) {
  let best = null;
  for (const yr of [2025, 2026]) (D.monthly[yr] ?? []).forEach((v, m) => { if (v != null && (!best || v > best.v)) best = { v, yr, m }; });
  return best ?? { v: 0, yr: 2026, m: 0 };
}

/* --------------------------------- visão geral --------------------------------- */

function visao(theme, D) {
  const T = TOKENS[theme], W = 800, gap = 12, cw = (W - gap * 3) / 4, ch = 92;
  const s = D.streaks, pk = peak(D);
  const commits = D.repos.reduce((a, r) => a + r.commits, 0), prs = D.repos.reduce((a, r) => a + (r.prs ?? 0), 0);
  const stats = [
    { ic: 'pulse', label: 'Contribuições', big: pt(D.allTotal), sub: 'em todos os anos' },
    { ic: 'flame', label: 'Maior sequência', big: String(s.best), unit: s.best === 1 ? 'dia seguido' : 'dias seguidos', sub: `sequência atual: ${s.current} ${s.current === 1 ? 'dia' : 'dias'}` },
    { ic: 'repo', label: 'Repositórios ativos', big: String(D.repos.length), sub: `${pt(commits)} commits · ${pt(prs)} pull requests` },
    { ic: 'calendar', label: 'Melhor mês', big: pt(pk.v), unit: 'contribuições', sub: `${MES_LONGO[pk.m]} de ${pk.yr}` },
  ];
  let body = '';
  stats.forEach((c, i) => {
    const x = i * (cw + gap);
    body += box(x, 0, cw, ch, T) + icon(c.ic, x + 16, 15, 16, T.muted) + text(c.label, x + 40, 28, { size: 13, weight: 500, fill: T.muted });
    body += text(c.big, x + 16, 64, { size: 28, weight: 600, fill: T.fg });
    if (c.unit) body += text(c.unit, x + 16 + width(c.big, 28) + 6, 64, { size: 13, fill: T.muted });
    body += text(c.sub, x + 16, 82, { size: 12, fill: T.muted });
  });
  // linguagens: barra segmentada e legenda, como na barra de linguagens do GitHub
  const y0 = ch + gap, lh = 92, langs = D.langs.slice(0, 6), total = langs.reduce((a, l) => a + l.pct, 0) || 1;
  body += box(0, y0, W, lh, T) + text('Linguagens', 16, y0 + 30, { size: 14, weight: 600, fill: T.fg });
  body += text('pelos commits dos repositórios públicos', W - 16, y0 + 30, { size: 12, fill: T.muted, anchor: 'end' });
  let x = 16, seg = '';
  const bw = W - 32;
  langs.forEach((l) => { const w = Math.max(3, (l.pct / total) * bw); seg += `<rect x="${num(x)}" y="${y0 + 44}" width="${num(w)}" height="8" fill="${langColor(l.name, l.color)}"/>`; x += w; });
  body += `<clipPath id="lb"><rect x="16" y="${y0 + 44}" width="${bw}" height="8" rx="4"/></clipPath><g clip-path="url(#lb)">${seg}</g>`;
  // legenda em uma linha só, com o espaço que sobra dividido entre os itens
  const legend = langs.map((l) => ({ ...l, p: pct1(l.pct / total * 100) })).map((l) => ({ ...l, w: 16 + width(l.name, 12) + 6 + width(l.p, 12) }));
  const free = Math.min(40, (bw - legend.reduce((a, l) => a + l.w, 0)) / Math.max(1, legend.length - 1));
  let lx = 16;
  legend.forEach((l) => {
    const ly = y0 + 76;
    body += `<circle cx="${num(lx + 5)}" cy="${ly - 4}" r="5" fill="${langColor(l.name, l.color)}"/>${text(l.name, lx + 16, ly, { size: 12, weight: 600, fill: T.fg })}${text(l.p, lx + 16 + width(l.name, 12) + 6, ly, { size: 12, fill: T.muted })}`;
    lx += l.w + free;
  });
  const H = y0 + lh;
  const desc = `${pt(D.allTotal)} contribuições; maior sequência de ${s.best} dias, atual de ${s.current}; ${D.repos.length} repositórios ativos; linguagens: ${langs.map((l) => `${l.name} ${pct1(l.pct / total * 100)}`).join(', ')}.`;
  return doc({ w: W, h: H, title: 'Visão geral', desc, body });
}

/* --------------------------------- cartão de projeto --------------------------------- */

/** `side` 0 = coluna da esquerda, 1 = direita: a folga de 12px fica no meio e as bordas alinham com as outras caixas. */
const CUT_X = 312, CUT_Y = 76; // onde o cartão é fatiado (78% da largura; linha acima do rodapé)
function projeto(theme, p, commits, side, split) {
  const T = TOKENS[theme], W = 400, H = 124, bx = side * 6, by = 0, bw = W - 6, bh = H - 12, inner = bw - 32;
  const edge = p.focus ? T.accent : T.border;
  let body = box(bx, by, bw, bh, { ...T, border: edge });
  body += icon('repo', bx + 16, by + 16, 16, p.focus ? T.accent : T.muted);
  const pub = label('Público', 0, 0, T, p.focus ? T.accent : undefined);
  let name = p.repo.startsWith('islan-max/') ? p.name : p.repo;
  while (width(name, 14) > inner - 24 - pub.w - 8 && name.length > 3) name = name.slice(0, -2) + '…';
  body += text(name, bx + 40, by + 28, { size: 14, weight: 600, fill: T.accent });
  body += `<g transform="translate(${num(bx + bw - 16 - pub.w)} ${by + 14})">${pub.svg}</g>`;
  wrap(p.desc, 12, inner, 2).forEach((ln, i) => { body += text(ln, bx + 16, by + 52 + i * 18, { size: 12, fill: T.muted }); });
  // rodapé: linguagem, licença, commits, estrelas, demo (corta o que não couber)
  const items = [];
  if (p.lang) items.push({ w: 12 + 6 + width(p.lang.name, 12), draw: (x) => `<circle cx="${x + 5}" cy="${by + bh - 21}" r="5" fill="${langColor(p.lang.name, p.lang.color)}"/>${text(p.lang.name, x + 16, by + bh - 17, { fill: T.muted })}` });
  if (p.focus) items.push({ w: 20 + width('em foco', 12), draw: (x) => icon('goal', x, by + bh - 28, 14, T.success) + text('em foco', x + 20, by + bh - 17, { weight: 600, fill: T.success }) });
  if (p.license) items.push({ w: 20 + width(p.license, 12), draw: (x) => icon('law', x, by + bh - 28, 14, T.muted) + text(p.license, x + 20, by + bh - 17, { fill: T.muted }) });
  if (commits) items.push({ w: 20 + width(`${commits} commits`, 12), draw: (x) => icon('git-commit', x, by + bh - 28, 14, T.muted) + text(`${commits} commits`, x + 20, by + bh - 17, { fill: T.muted }) });
  if (p.stars > 0) items.push({ w: 20 + width(String(p.stars), 12), draw: (x) => icon('star', x, by + bh - 28, 14, T.muted) + text(String(p.stars), x + 20, by + bh - 17, { fill: T.muted }) });
  let x = bx + 16;
  for (const it of items) { if (x + it.w > (p.demo ? CUT_X : bx + bw - 12)) break; body += it.draw(x); x += it.w + 16; }
  if (p.demo) { const dx = bx + bw - 16 - 20 - width('demo', 12); body += icon('link-external', dx, by + bh - 28, 14, T.accent) + text('demo', dx + 20, by + bh - 17, { fill: T.accent }); }
  const d = `${p.focus ? 'Em foco. ' : ''}${p.desc} ${p.lang?.name ?? ''} ${p.license ?? ''} ${commits ? `${commits} commits` : ''}`.replace(/\s+/g, ' ').trim();
  const base = { w: W, h: H, title: p.repo, desc: d, body };
  if (!split) return { '': doc(base) };
  // fatias do mesmo desenho: o topo e o rodapé levam ao repositório; o canto do botão, à demo
  const out = { '': doc({ ...base, crop: [0, 0, W, CUT_Y] }), '-pe': doc({ ...base, crop: [0, CUT_Y, p.demo ? CUT_X : W, H - CUT_Y] }) };
  if (p.demo) out['-demo'] = doc({ ...base, title: `Demo de ${p.name}`, desc: p.demo, crop: [CUT_X, CUT_Y, W - CUT_X, H - CUT_Y] });
  return out;
}

/* --------------------------------- atividade --------------------------------- */

const DAY = 86400000;
const utc = (s) => Date.parse(`${s}T00:00:00Z`);
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const nice = (v) => { const e = 10 ** Math.floor(Math.log10(Math.max(v, 1))), f = v / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * e; };

function atividade(theme, D) {
  const T = TOKENS[theme], W = 800, cell = 11, step = 14, cols = 53, gx = 46, gy = 56;
  const last = D.days.at(-1)[0], dow = new Date(utc(last)).getUTCDay(), start = utc(last) - (52 * 7 + dow) * DAY;
  const by = new Map(D.days);
  const grid = [];
  for (let i = 0; i < cols; i++) for (let r = 0; r < 7; r++) { const t = start + (i * 7 + r) * DAY; if (t > utc(last)) continue; grid.push({ i, r, t, n: by.get(iso(t)) ?? 0 }); }
  const nz = grid.map((g) => g.n).filter((n) => n > 0).sort((a, b) => a - b), q = [0.25, 0.5, 0.75].map((p) => nz[Math.min(nz.length - 1, Math.floor(p * nz.length))] ?? 1);
  const level = (n) => (n === 0 ? 0 : n <= q[0] ? 1 : n <= q[1] ? 2 : n <= q[2] ? 3 : 4);
  const totalYear = grid.reduce((a, g) => a + g.n, 0);
  const css = T.heat.map((c, i) => `.c${i}{fill:${c};stroke:${T.cellLine};stroke-width:1}`).join('')
    + '.col{animation:fi .5s backwards;animation-delay:calc(var(--i)*14ms)}@keyframes fi{from{opacity:0}}'
    + '.bar{transform-box:fill-box;transform-origin:50% 100%;animation:gr .7s ease-out backwards;animation-delay:calc(var(--i)*45ms)}@keyframes gr{from{transform:scaleY(0)}}';
  let body = box(0, 0, W, 190, T) + text(`${pt(totalYear)} contribuições no último ano`, 16, 28, { size: 14, weight: 600, fill: T.fg });
  // rótulos dos meses e dos dias da semana
  let lastLabel = -9;
  for (let i = 0; i < cols; i++) {
    const first = grid.find((g) => g.i === i && new Date(g.t).getUTCDate() === 1);
    if (first && i - lastLabel >= 3) { body += text(MES[new Date(first.t).getUTCMonth()].replace('.', ''), gx + i * step, gy - 8, { size: 10, fill: T.muted }); lastLabel = i; }
  }
  [['seg', 1], ['qua', 3], ['sex', 5]].forEach(([n, r]) => { body += text(n, 16, gy + r * step + 9, { size: 10, fill: T.muted }); });
  for (let i = 0; i < cols; i++) {
    const cells = grid.filter((g) => g.i === i).map((g) => `<rect class="c${level(g.n)}" x="${gx + i * step}" y="${gy + g.r * step}" width="${cell}" height="${cell}" rx="2"/>`).join('');
    body += `<g class="col" style="--i:${i}">${cells}</g>`;
  }
  const ly = 178;
  body += text('Menos', W - 16 - 32 - 5 * step - 3, ly, { size: 11, fill: T.muted, anchor: 'end' });
  T.heat.forEach((c, i) => { body += `<rect class="c${i}" x="${W - 16 - 30 - 5 * step + i * step}" y="${ly - 10}" width="${cell}" height="${cell}" rx="2"/>`; });
  body += text('Mais', W - 16, ly, { size: 11, fill: T.muted, anchor: 'end' });

  // contribuições por mês: duas barras por mês (2025 e 2026)
  const y0 = 190 + 12, h2 = 164, px0 = 52, px1 = W - 16, top = y0 + 50, bot = y0 + 132, gw = (px1 - px0) / 12;
  const all = [2025, 2026].flatMap((yr) => (D.monthly[yr] ?? []).filter((v) => v != null)), vmax = nice(Math.max(...all, 1));
  body += box(0, y0, W, h2, T) + text('Contribuições por mês', 16, y0 + 28, { size: 14, weight: 600, fill: T.fg });
  [['2025', T.bar25, W - 16 - 44 - 8 - 44], ['2026', T.bar26, W - 16 - 44]].forEach(([yr, c, lx]) => { body += `<rect x="${lx}" y="${y0 + 18}" width="10" height="10" rx="2" fill="${c}"/>${text(yr, lx + 16, y0 + 28, { size: 12, fill: T.muted })}`; });
  [0, 0.5, 1].forEach((k) => { const gy2 = bot - k * (bot - top); body += `<path d="M${px0} ${num(gy2)}H${px1}" stroke="${T.border}" stroke-width="1"${k ? ' stroke-dasharray="3 3"' : ''}/>${text(pt(vmax * k), px0 - 8, gy2 + 4, { size: 10, fill: T.muted, anchor: 'end' })}`; });
  const pk = peak(D);
  for (let m = 0; m < 12; m++) {
    const gx0 = px0 + m * gw + (gw - 41) / 2;
    [[2025, T.bar25], [2026, T.bar26]].forEach(([yr, c], k) => {
      const v = D.monthly[yr]?.[m];
      if (v == null) return;
      const h = Math.max(2, (v / vmax) * (bot - top)), x = gx0 + k * 21;
      body += `<rect class="bar" style="--i:${m}" x="${num(x)}" y="${num(bot - h)}" width="20" height="${num(h)}" rx="2" fill="${c}"/>`;
      if (yr === pk.yr && m === pk.m) body += text(pt(v), x + 10, bot - h - 6, { size: 11, weight: 600, fill: T.fg, anchor: 'middle' });
    });
    body += text(MES[m].replace('.', ''), px0 + m * gw + gw / 2, bot + 18, { size: 11, fill: T.muted, anchor: 'middle' });
  }
  const H = y0 + h2;
  const m26 = D.monthly[2026] ?? [];
  const desc = `${pt(totalYear)} contribuições nos últimos 12 meses. Melhor mês: ${MES_LONGO[pk.m]} de ${pk.yr}, com ${pt(pk.v)}. Total de 2026 até agora: ${pt(m26.filter((v) => v != null).reduce((a, v) => a + v, 0))}.`;
  return doc({ w: W, h: H, title: 'Atividade', desc, css, body });
}

/* --------------------------------- nome, stack e práticas --------------------------------- */

function nome(theme) {
  const T = TOKENS[theme];
  return doc({ w: 240, h: 48, title: 'bazhish', desc: 'bazhish', body: text('bazhish', 120, 36, { size: 38, weight: 600, fill: T.fg, anchor: 'middle' }) });
}

// Cada caixa tem duas linhas de itens. `grid` alinha em colunas; sem ele, cada linha fica centralizada.
const STACK = [
  { ic: 'globe', title: 'Web', grid: true, rows: [['TypeScript', 'React', 'CSS'], ['JavaScript', 'Next.js', 'Astro']] },
  { ic: 'database', title: 'Back-end e dados', rows: [['Python', 'FastAPI', 'Docker'], ['PostgreSQL', 'Express']] },
  { ic: 'device-desktop', title: 'Desktop e sistemas', rows: [['Rust'], ['PowerShell']] },
];
// Cor de cada logo [claro, escuro]; `under` pinta o vão das letras dos logos quadrados. Sem cor = cor do texto.
const BRAND = {
  TypeScript: { c: ['#3178c6', '#3178c6'], under: '#fff' }, JavaScript: { c: ['#f7df1e', '#f7df1e'], under: '#000' }, CSS: { c: ['#663399', '#8a4fc7'], under: '#fff' },
  React: { c: ['#087ea4', '#58c4dc'] }, Astro: { c: ['#ff5a03', '#ff5a03'] }, Python: { c: ['#3776ab', '#5a9fd4'] }, FastAPI: { c: ['#009688', '#00b3a1'] },
  PostgreSQL: { c: ['#4169e1', '#6f8ff0'] }, Docker: { c: ['#2496ed', '#2496ed'] }, Rust: { c: ['#ce422b', '#f0785a'] }, PowerShell: { c: ['#2f6fce', '#5391fe'] },
};

function logo(name, x, y, size, theme) {
  const b = BRAND[name], fill = b ? b.c[theme === 'dark' ? 1 : 0] : TOKENS[theme].fg, k = size / 24;
  return `<g transform="translate(${num(x)} ${num(y)}) scale(${k.toFixed(4)})">${b?.under ? `<rect x="1" y="1" width="22" height="22" rx="2" fill="${b.under}"/>` : ''}<path d="${LOGOS[name]}" fill="${fill}"/></g>`;
}

function stack(theme) {
  const T = TOKENS[theme], W = 800, gap = 12, H = 104, w1 = 180, w3 = (W - gap * 2 - w1) / 2;
  let body = '', x = 0;
  const iw = (n) => 22 + width(n, 13);
  STACK.forEach((g, k) => {
    const w = k === 2 ? w1 : w3, mid = x + w / 2, tx = mid - (24 + width(g.title, 13)) / 2;
    body += box(x, 0, w, H, T) + icon(g.ic, tx, 15, 16, T.muted) + text(g.title, tx + 24, 28, { size: 13, weight: 600, fill: T.fg });
    const col = g.grid ? g.rows[0].map((_, c) => Math.max(...g.rows.map((r) => iw(r[c])))) : null;
    g.rows.forEach((r, j) => {
      const ws = col ?? r.map(iw), sum = ws.reduce((a, v) => a + v, 0), gapX = r.length > 1 ? Math.min(28, (w - 32 - sum) / (r.length - 1)) : 0;
      if (gapX < 0) throw new Error(`stack: "${g.title}" não cabe na caixa`);
      let ix = mid - (sum + gapX * (r.length - 1)) / 2;
      r.forEach((n, c) => { const iy = 60 + j * 26; body += logo(n, ix, iy - 12.5, 16, theme) + text(n, ix + 22, iy, { size: 13, fill: T.fg }); ix += ws[c] + gapX; });
    });
    x += w + gap;
  });
  return doc({ w: W, h: H, title: 'Stack', desc: STACK.map((g) => `${g.title}: ${g.rows.flat().join(', ')}`).join('. '), body });
}

// Tabela arredondada fatiada em uma imagem por linha, para cada linha poder ter o próprio link no README.
const PRATICAS = [
  { id: 'testes', ic: 'beaker', nome: 'Testes automatizados', repo: 'encaixe', txt: 'mais de 220 testes, incluindo corrida pelo mesmo horário' },
  { id: 'acessibilidade', ic: 'accessibility', nome: 'Acessibilidade', repo: 'encaixe', txt: 'WCAG 2.2 AA conferida com axe a cada alteração' },
  { id: 'ci', ic: 'shield-check', nome: 'CI, segurança e versões', repo: 'farol', txt: 'integração contínua, CodeQL e releases' },
  { id: 'docs', ic: 'book', nome: 'Documentação', repo: 'encaixe', txt: 'guia de uso, instalação, arquitetura e verificação' },
  { id: 'licenca', ic: 'law', nome: 'Código aberto', repo: null, txt: 'licença MIT em todos os projetos acima' },
];

function linha(theme, { h, first, last, title, desc, inner }) {
  const T = TOKENS[theme], W = 800, r = 6, b = h - 0.5;
  const shape = first ? `M.5 ${h}V${r + 0.5}a${r} ${r} 0 0 1 ${r}-${r}H${W - r - 0.5}a${r} ${r} 0 0 1 ${r} ${r}V${h}`
    : last ? `M.5 0V${b - r}a${r} ${r} 0 0 0 ${r} ${r}H${W - r - 0.5}a${r} ${r} 0 0 0 ${r}-${r}V0` : `M.5 0V${h}M${W - 0.5} 0V${h}`;
  const line = last ? '' : `<path d="M0 ${b}H${W}" stroke="${T.border}"/>`;
  return doc({ w: W, h, title, desc, body: `<path d="${shape}" fill="${first ? T.subtle : 'none'}" stroke="${T.border}"/>${line}${inner(T)}` });
}

function praticas(theme) {
  const X = 260, out = {};
  out['pratica-topo'] = linha(theme, { h: 36, first: true, title: 'Como eu trabalho', desc: 'Prática e onde dá para ver', inner: (T) => text('Prática', 16, 23, { size: 13, weight: 600, fill: T.fg }) + text('Onde dá para ver', X, 23, { size: 13, weight: 600, fill: T.fg }) });
  PRATICAS.forEach((p, i) => {
    out[`pratica-${p.id}`] = linha(theme, {
      h: 38, last: i === PRATICAS.length - 1, title: p.nome, desc: `${p.repo ? `${p.repo}: ` : ''}${p.txt}`,
      inner: (T) => icon(p.ic, 16, 11, 16, T.muted) + text(p.nome, 42, 24, { size: 13, weight: 600, fill: T.fg })
        + (p.repo ? text(p.repo, X, 24, { size: 13, weight: 600, fill: T.accent }) : '') + text(p.txt, X + (p.repo ? 72 : 0), 24, { size: 13, fill: T.muted }),
    });
  });
  return out;
}

export function render(theme, D) {
  const out = { nome: nome(theme), stack: stack(theme), visao: visao(theme, D) };
  const commits = Object.fromEntries(D.repos.map((r) => [r.name, r.commits]));
  D.projects.forEach((p, i) => {
    const split = Boolean(p.demo || D.projects[i ^ 1]?.demo); // os dois cartões da mesma linha são fatiados juntos
    for (const [k, svg] of Object.entries(projeto(theme, p, commits[p.name], i % 2, split))) out[`proj-${p.name}${k}`] = svg;
  });
  out.atividade = atividade(theme, D);
  return Object.assign(out, praticas(theme));
}
