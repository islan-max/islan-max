// Peças visuais no estilo do GitHub (Primer): cores, tipografia, ícones, rótulos e caixas.
// Os valores de cor vêm dos tokens oficiais do @primer/primitives (temas light e dark).
import { OCTICONS } from './octicons.mjs';

export const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif";

export const TOKENS = {
  light: {
    canvas: '#ffffff', fg: '#1f2328', muted: '#59636e', border: '#d1d9e0', accent: '#0969da', subtle: '#f6f8fa',
    success: '#1a7f37', cellLine: 'rgba(31,35,40,.06)', neutral: '#818b981f',
    heat: ['#ebedf0', '#aceebb', '#4ac26b', '#2da44e', '#116329'], bar25: '#8c959f', bar26: '#2da44e',
  },
  dark: {
    canvas: '#0d1117', fg: '#f0f6fc', muted: '#9198a1', border: '#3d444d', accent: '#4493f8', subtle: '#151b23',
    success: '#3fb950', cellLine: 'rgba(255,255,255,.05)', neutral: '#656c7633',
    heat: ['#151b23', '#033a16', '#196c2e', '#2ea043', '#56d364'], bar25: '#6e7681', bar26: '#2ea043',
  },
};

// Cores das linguagens quando a API não devolve (as mesmas do linguist do GitHub).
export const LANG_FALLBACK = {
  MDX: '#fcb32c', TypeScript: '#3178c6', JavaScript: '#f1e05a', Python: '#3572A5', Astro: '#ff5a03', CSS: '#663399', HTML: '#e34c26',
  Rust: '#dea584', PLpgSQL: '#336790', Shell: '#89e051', PowerShell: '#012456', Dockerfile: '#384d54',
};

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const num = (n) => Math.round(n * 10) / 10;
export const pt = (n) => Number(n).toLocaleString('pt-BR');

// Largura estimada do texto na fonte do sistema, em px. Fica um pouco acima do real para não estourar a caixa.
const NARROW = new Set([...'iljtfI.,:;\'|!()[]/ ']);
const WIDE = new Set([...'mwMW@%']);
export function width(str, size) {
  let em = 0;
  for (const ch of str) {
    em += NARROW.has(ch) ? 0.3 : WIDE.has(ch) ? 0.88 : ch === 'r' ? 0.38 : ch >= 'A' && ch <= 'Z' ? 0.67 : 0.56;
  }
  return em * size * 1.03;
}

/** Quebra o texto em linhas que cabem em maxW; a última linha ganha reticências se faltar espaço. */
export function wrap(str, size, maxW, maxLines) {
  const words = str.split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (width(next, size) <= maxW || !cur) cur = next;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  if (lines.length <= maxLines) return lines;
  let last = lines.slice(maxLines - 1).join(' ');
  while (width(`${last}…`, size) > maxW && last.length > 1) last = last.slice(0, -1);
  return [...lines.slice(0, maxLines - 1), `${last.trimEnd()}…`];
}

export function icon(name, x, y, size, fill) {
  return `<path transform="translate(${num(x)} ${num(y)}) scale(${num(size / 16)})" fill="${fill}" d="${OCTICONS[name]}"/>`;
}

export function text(str, x, y, { size = 12, weight = 400, fill, anchor = 'start' } = {}) {
  return `<text x="${num(x)}" y="${num(y)}" font-size="${size}" font-weight="${weight}" fill="${fill}"${anchor === 'start' ? '' : ` text-anchor="${anchor}"`}>${esc(str)}</text>`;
}

/** Caixa com borda de 1px e cantos de 6px, como o Box do Primer. */
export function box(x, y, w, h, T) {
  return `<rect x="${num(x + 0.5)}" y="${num(y + 0.5)}" width="${num(w - 1)}" height="${num(h - 1)}" rx="6" fill="none" stroke="${T.border}"/>`;
}

/** Rótulo arredondado (Label do Primer), por exemplo "Público". Devolve o SVG e a largura. */
export function label(str, x, y, T, color) {
  const w = width(str, 12) + 16;
  return { w, svg: `<rect x="${num(x + 0.5)}" y="${num(y + 0.5)}" width="${num(w - 1)}" height="19" rx="9.5" fill="none" stroke="${color ?? T.border}"/>${text(str, x + w / 2, y + 14, { size: 12, weight: 500, fill: color ?? T.muted, anchor: 'middle' })}` };
}

/** Documento SVG com título e descrição acessíveis. `css` é opcional; `crop` [x, y, w, h] mostra só um recorte do desenho. */
export function doc({ w, h, title, desc, css = '', crop = [0, 0, w, h], body }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${crop[2]}" height="${crop[3]}" viewBox="${crop.join(' ')}" font-family="${FONT}" role="img" aria-labelledby="t d"><title id="t">${esc(title)}</title><desc id="d">${esc(desc)}</desc>${css ? `<style>${css}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>` : ''}${body}</svg>`;
}
