// Sammelt Rohdaten zu allen aktiven OpenSpec-Changes als JSON (stdout).
// Aufruf: node .claude/skills/openspec-overview/collect.mjs [--all]
// --all  nimmt auch vollständig erledigte Changes mit auf.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join } from 'node:path';

const root = 'openspec/changes';
const includeAll = process.argv.includes('--all');
const sh = (c) => { try { return execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
const read = (p) => (existsSync(p) ? readFileSync(p, 'utf8').split('\r\n').join('\n') : '');

const merged = new Set(sh('git branch --merged main --format=%(refname:short)').split('\n').filter(Boolean));
const branches = new Set(sh('git branch --format=%(refname:short)').split('\n').filter(Boolean));
const worktrees = sh('git worktree list --porcelain');

const section = (md, title) => {
  const lines = md.split('\n');
  const start = lines.findIndex((l) => l.startsWith(`## ${title}`));
  if (start < 0) return '';
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((l) => l.startsWith('## '));
  return (end < 0 ? rest : rest.slice(0, end)).join('\n').trim();
};

const out = [];
for (const name of readdirSync(root)) {
  if (name === 'archive') continue;
  const dir = join(root, name);
  if (!statSync(dir).isDirectory()) continue;

  const proposal = read(join(dir, 'proposal.md'));
  const tasksMd = read(join(dir, 'tasks.md'));
  const design = read(join(dir, 'design.md'));

  let heading = '';
  const open = [];
  let done = 0, total = 0;
  for (const line of tasksMd.split('\n')) {
    const h = line.match(/^##+\s+(.*)/);
    if (h) heading = h[1].trim();
    const t = line.match(/^\s*- \[( |x|X)\]\s+(.*)/);
    if (!t) continue;
    total++;
    if (t[1] === ' ') open.push({ section: heading, text: t[2].trim() });
    else done++;
  }
  if (!includeAll && total > 0 && open.length === 0) continue;

  const impact = section(proposal, 'Impact');
  const files = [...new Set([...impact.matchAll(/`([^`]+\.[a-z]{1,5})`/g)].map((m) => m[1]))];
  const deps = impact.split('\n').filter((l) => /Abh[aä]ngigkeit|abh[aä]ngig|depends|nach .*Abschluss|offene/i.test(l));
  const branch = `spec/${name}`;

  out.push({
    name,
    done, total, openCount: open.length,
    openTasks: open,
    why: section(proposal, 'Why').slice(0, 600),
    whatChanges: section(proposal, 'What Changes').split('\n').filter((l) => l.startsWith('- ')).slice(0, 8),
    impactFiles: files,
    dependencyHints: deps,
    openQuestions: design.split('\n').filter((l) => /offen|Open Question|TBD|\?\s*$/i.test(l)).slice(0, 5),
    hasDesign: design.length > 0,
    deltaSpecs: existsSync(join(dir, 'specs')) ? readdirSync(join(dir, 'specs')) : [],
    lastModified: new Date(statSync(dir).mtimeMs).toISOString().slice(0, 10),
    git: {
      branchExists: branches.has(branch),
      mergedIntoMain: merged.has(branch),
      hasWorktree: worktrees.includes(`refs/heads/${branch}`),
      commitsOnMainMentioning: Number(sh(`git log main --oneline --grep=${JSON.stringify(name)}`).split('\n').filter(Boolean).length),
    },
  });
}
console.log(JSON.stringify({ today: new Date().toISOString().slice(0, 10), changes: out }, null, 2));
