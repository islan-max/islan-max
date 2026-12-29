// Gera as imagens do README (visão geral, um cartão por projeto e atividade, em claro e escuro) em assets/.
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { collect } from './data.mjs';
import { render } from './ui/render.mjs';

const D = await collect();
await mkdir('assets', { recursive: true });
for (const f of await readdir('assets')) if (f.endsWith('.svg')) await rm(`assets/${f}`); // some o que não existe mais
for (const theme of ['light', 'dark']) {
  for (const [part, svg] of Object.entries(render(theme, D))) {
    if (/NaN|undefined/.test(svg)) throw new Error(`${part}-${theme}: valor inválido no SVG`);
    await writeFile(`assets/${part}-${theme}.svg`, svg);
  }
}
console.log(`${D.repos.length} repositórios, ${D.projects.length} projetos, ${D.allTotal} contribuições, sequência ${D.streaks.current}/${D.streaks.best}`);
