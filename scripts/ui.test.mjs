import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PROJECTS } from './projects.mjs';
import { render } from './ui/render.mjs';
import { wrap, width } from './ui/primer.mjs';

const days = Array.from({ length: 400 }, (_, i) => [new Date(Date.UTC(2025, 10, 1) + i * 86400000).toISOString().slice(0, 10), i % 5 === 0 ? 0 : (i * 7) % 23]);
const D = {
  allTotal: 120,
  streaks: { best: 8, bestRange: ['2026-01-01', '2026-01-08'], current: 0, currentRange: null },
  langs: [{ name: 'MDX', pct: 50 }, { name: 'TypeScript', color: '#3178c6', pct: 30 }, { name: 'Python', pct: 20 }],
  monthly: { 2025: [null, null, null, 4, 10, 8, 12, 30, 20, 9, 15, 6], 2026: [10, 22, 18, 40, 25, 31, 12, 60, 90, 20, null, null] },
  repos: [{ name: 'farol', commits: 9, prs: 2 }, { name: 'encaixe', commits: 5, prs: 0 }],
  days,
  projects: [
    { repo: 'islan-max/farol', focus: true, name: 'farol', desc: 'Revisão de pull request que ensina. '.repeat(8), demo: 'https://x.dev', stars: 3, license: 'MIT', lang: { name: 'Python', color: '#3572A5' } },
    { repo: 'Org/encaixe', name: 'encaixe', desc: 'Agenda.', demo: null, stars: 0, license: null, lang: null },
  ],
};

test('render: partes esperadas, SVG válido, sem NaN e leves, nos dois temas', () => {
  for (const theme of ['light', 'dark']) {
    const r = render(theme, D);
    assert.deepEqual(Object.keys(r), ['nome', 'stack', 'visao', 'proj-farol', 'proj-farol-pe', 'proj-farol-demo', 'proj-encaixe', 'proj-encaixe-pe', 'atividade', 'pratica-topo', 'pratica-testes', 'pratica-acessibilidade', 'pratica-ci', 'pratica-docs', 'pratica-licenca']);
    for (const [part, svg] of Object.entries(r)) {
      assert.match(svg, /^<svg[\s>]/, part);
      assert.doesNotMatch(svg, /NaN|undefined|null/, part);
      assert.ok(svg.length < 100_000, `${part} tem ${svg.length} bytes`);
    }
  }
});

test('visão geral traz os números principais', () => {
  const svg = render('light', D).visao;
  for (const s of ['120', 'Maior sequência', '>8<', 'MDX', '50,0%']) assert.ok(svg.includes(s), s);
});

test('só o projeto em foco ganha o selo e a borda azul', () => {
  const r = render('dark', D);
  assert.ok(r['proj-farol'].includes('em foco') && r['proj-farol'].includes('stroke="#4493f8"'));
  assert.ok(!r['proj-encaixe'].includes('em foco') && !r['proj-encaixe'].includes('stroke="#4493f8"'));
});

test('README aponta só para imagens que o script gera, nos dois temas', async () => {
  const md = await readFile(new URL('../README.md', import.meta.url), 'utf8');
  const parts = Object.keys(render('light', { ...D, projects: PROJECTS.map((p) => ({ ...p, name: p.repo.split('/')[1], stars: 0, license: 'MIT', lang: null })) }));
  const used = [...new Set([...md.matchAll(/assets\/([\w-]+)-(?:light|dark)\.svg/g)].map((m) => m[1]))];
  assert.deepEqual(used.sort(), parts.sort());
});

test('descrições dos projetos cabem em 2 linhas, sem corte', () => {
  for (const p of PROJECTS) assert.ok(!wrap(p.desc, 12, 362, 2).at(-1).endsWith('…'), p.repo);
});

test('README leva cada botão de demo para o endereço do projeto', async () => {
  const md = await readFile(new URL('../README.md', import.meta.url), 'utf8');
  for (const p of PROJECTS.filter((x) => x.demo)) assert.match(md, new RegExp(`<a href="${p.demo}"><picture><source [^>]*proj-${p.repo.split('/')[1]}-demo-dark`), p.repo);
});

test('wrap: respeita a largura e corta com reticências', () => {
  const lines = wrap('palavra '.repeat(60), 12, 200, 3);
  assert.equal(lines.length, 3);
  assert.ok(lines[2].endsWith('…'));
  for (const l of lines) assert.ok(width(l, 12) <= 200 + 1, l);
});
