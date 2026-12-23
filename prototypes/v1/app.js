// Tamer Codex: navigable prototype. Hash routes: #inicio #digimon #d-<slug> #skills #time #time-<ids> #ranking #componentes
// The classes follow the shadcn/ui (v4) components: each piece carries data-slot with the component's name.
{
const $ = (s, el = document) => el.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (n) => (n == null ? '–' : Number(n).toLocaleString('pt-BR'));

// ---------------- shadcn/ui class recipes ----------------
const ui = {
  btn(variant = 'default', size = 'default') {
    const base = 'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] cursor-pointer';
    const v = {
      default: 'bg-primary text-primary-foreground shadow-xs hover:bg-primary/90',
      outline: 'border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground dark:bg-input/30 dark:border-input dark:hover:bg-input/50',
      secondary: 'bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary/80',
      ghost: 'hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50',
      link: 'text-primary underline-offset-4 hover:underline',
      destructive: 'bg-destructive text-white shadow-xs hover:bg-destructive/90',
    }[variant];
    const s = { default: 'h-9 px-4 py-2', sm: 'h-8 rounded-md gap-1.5 px-3', lg: 'h-10 rounded-md px-6', icon: 'size-9' }[size];
    return `${base} ${v} ${s}`;
  },
  input: 'placeholder:text-muted-foreground border-input h-9 w-full min-w-0 rounded-md border bg-transparent px-3 py-1 text-base shadow-xs outline-none md:text-sm dark:bg-input/30 focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]',
  select: 'border-input h-9 w-full rounded-md border bg-transparent px-3 py-1 text-base md:text-sm shadow-xs outline-none dark:bg-input/30 focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] cursor-pointer',
  badge(variant = 'default') {
    const base = 'inline-flex items-center justify-center rounded-md border px-2 py-0.5 text-xs font-medium w-fit whitespace-nowrap shrink-0 gap-1';
    return `${base} ${{ default: 'border-transparent bg-primary text-primary-foreground', secondary: 'border-transparent bg-secondary text-secondary-foreground', outline: 'text-foreground', destructive: 'border-transparent bg-destructive text-white' }[variant]}`;
  },
  card: 'bg-card text-card-foreground flex flex-col gap-6 rounded-xl border py-6 shadow-sm',
  cardHeader: 'grid auto-rows-min items-start gap-1.5 px-6',
  cardTitle: 'leading-none font-semibold',
  cardDesc: 'text-muted-foreground text-sm',
  cardContent: 'px-6',
  tabsList: 'bg-muted text-muted-foreground inline-flex h-9 w-fit items-center justify-center rounded-lg p-[3px] flex-wrap',
  tab: 'inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent px-3 py-1 text-sm font-medium whitespace-nowrap transition-[color,box-shadow] cursor-pointer text-muted-foreground data-[state=active]:bg-input/30 data-[state=active]:text-foreground data-[state=active]:border-input data-[state=active]:shadow-sm focus-visible:ring-[3px] focus-visible:ring-ring/50 outline-none',
  toggle: 'inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium h-8 px-2.5 border border-input bg-transparent shadow-xs hover:bg-muted hover:text-muted-foreground data-[state=on]:bg-accent data-[state=on]:text-accent-foreground data-[state=on]:border-ring/60 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 cursor-pointer whitespace-nowrap',
  tableWrap: 'relative w-full overflow-x-auto',
  table: 'w-full caption-bottom text-sm',
  tr: 'hover:bg-muted/50 border-b transition-colors',
  th: 'text-muted-foreground h-10 px-2 text-left align-middle font-medium whitespace-nowrap',
  td: 'p-2 align-middle whitespace-nowrap',
  progress: 'bg-primary/15 relative h-2 w-full overflow-hidden rounded-full',
  sep: 'bg-border shrink-0 h-px w-full',
  avatar: 'relative flex shrink-0 overflow-hidden rounded-full items-center justify-center font-semibold',
  kbd: 'bg-muted text-muted-foreground pointer-events-none inline-flex h-5 items-center gap-1 rounded-sm px-1 font-sans text-xs font-medium select-none',
};

// ---------------- Tamer Codex colors ----------------
const ATTR_COLOR = ['#4f8cff', '#2fbf8a', '#e5484d', '#e2a336', '#a78bfa', '#94a3b8', '#64748b'];
const EL_COLOR = { null: '#a1a1aa', fire: '#f97316', water: '#3b82f6', ice: '#67e8f9', plant: '#22c55e', wind: '#5eead4', electric: '#facc15', earth: '#c08a4a', steel: '#94a3b8', light: '#fde68a', dark: '#8b5cf6' };
const MULT = {
  2: { sym: '◎', cls: 'bg-red-500/20 text-red-300 border-red-500/40' },
  1.5: { sym: '○', cls: 'bg-orange-500/15 text-orange-300 border-orange-500/30' },
  1: { sym: '–', cls: 'bg-transparent text-muted-foreground border-border' },
  0.5: { sym: '△', cls: 'bg-teal-500/15 text-teal-300 border-teal-500/30' },
  0: { sym: '×', cls: 'bg-sky-500/20 text-sky-300 border-sky-500/40' },
};

// ---------------- interface text ----------------
const T = {
  pt: {
    tagline: 'Banco de dados e ferramentas de Digimon Story: Time Stranger',
    nav: { inicio: 'Início', digimon: 'Digimon', skills: 'Skills', time: 'Montador', ranking: 'Ranking', componentes: 'Componentes' },
    search: 'Buscar Digimon ou skill…', searchShort: 'Buscar', results: 'resultados',
    proto: 'Protótipo navegável com dados reais extraídos do jogo (base + Pacote 1 + bônus de pré-venda).',
    tools: 'Ferramentas', open: 'Abrir',
    toolDesc: {
      digimon: 'Todos os Digimon com filtros por geração, atributo, fraqueza e DLC.',
      time: '3 em batalha + 3 na reserva, com cobertura de elementos e fraquezas do time.',
      skills: 'Poder, custo de PE, elemento, alvo e quem aprende cada skill.',
      ranking: 'Os melhores Digimon por função, com o critério explicado.',
    },
    featured: 'Em destaque', packs: 'Conteúdo coberto', extracted: 'Extraído do jogo', pending: 'Em breve',
    count: (n) => `${n} Digimon`, countSkills: (n) => `${n} skills`,
    gen: 'Geração', attr: 'Atributo', weakTo: 'Fraco a', any: 'Qualquer', allPacks: 'Todos os conteúdos', sortBy: 'Ordenar por',
    fg: 'Nº', name: 'Nome', total: 'Total', lv99: 'Nível 99', base: 'Base',
    stats: 'Stats', resist: 'Resistências', skillsT: 'Skills', evolution: 'Evolução', profile: 'Perfil', traits: 'Traits',
    from: 'Evolui de', to: 'Evolui para', reqs: 'Requisitos para evoluir para', rank: 'Rank de agente', jogress: 'Jogress com', none: 'Nenhum',
    signature: 'Especial', level: (l) => `Nv ${l}`, power: 'Poder', sp: 'PE', hits: 'Hits', target: 'Alvo', kind: 'Tipo', element: 'Elemento', learners: 'Aprendem',
    addTeam: 'Adicionar ao time', inTeam: 'No time', back: 'Voltar à lista',
    legend: '◎ 2x · ○ 1.5x · – normal · △ 0.5x · × imune',
    active: 'Em batalha', reserve: 'Reserva', add: 'Adicionar', remove: 'Remover', clear: 'Limpar', share: 'Copiar link do time', copied: 'Link copiado',
    example: 'Time de exemplo. Troque à vontade.',
    coverage: 'Cobertura ofensiva', coverageDesc: 'Elementos das skills de dano dos 3 em batalha, contra todos os Digimon do jogo.',
    superEff: (p) => `${p}% dos Digimon levam dano aumentado de pelo menos um ataque do time`,
    resisted: 'Resistem a todos os seus ataques', weaknesses: 'Fraquezas do time', weakDesc: 'Linhas em destaque: 2 ou mais Digimon em batalha fracos ao mesmo elemento.',
    roles: 'Funções', attrs: 'Atributos', attrNote: 'Vacina > Vírus > Dados > Vacina',
    roleNames: { phys: 'Atacante físico', mag: 'Atacante mágico', heal: 'Cura', buff: 'Suporte', debuff: 'Debuff', aoe: 'Ataque em área' },
    missing: 'Falta no time', pickTitle: 'Escolher Digimon', pickEmpty: 'Nenhum Digimon encontrado.',
    rankTabs: { phys: 'Atacante físico', mag: 'Atacante mágico', tank: 'Tanque', spd: 'Velocidade', sup: 'Suporte' },
    rankCrit: {
      phys: 'ATQ no nível 99 + 25% da VEL. Só Digimon com skills de dano físico.',
      mag: 'INT no nível 99 + 25% da VEL. Só Digimon com skills de dano mágico.',
      tank: '40% dos PV + DEF + ESP no nível 99.',
      spd: 'VEL no nível 99.',
      sup: 'Quantidade de skills de cura e suporte; ESP desempata.',
    },
    rankNote: 'Critério provisório. Na v2 o ranking passa a usar a nota do time.',
    dayDigimon: 'Digimon do dia', byGen: 'Explorar por geração', strongest: 'Os mais fortes (total no nível 99)', yourTeam: 'Seu time', openBuilder: 'Abrir montador',
    openPage: 'Abrir página', overview: 'Visão geral', sharedWeak: 'Fraquezas em comum', noShared: 'Nenhuma fraqueza em comum entre os 3 em batalha.', allRoles: 'Todas as funções cobertas',
    toReserve: 'Mover para a reserva', toBattle: 'Mover para a batalha', swapDigimon: 'Trocar Digimon', weakCount: 'Fracos', coverageShort: 'dos Digimon levam dano aumentado', noSharedShort: 'Nenhuma entre os 3 em batalha',
    resists: 'Resiste a', immune: 'Imune a', rankHint: (n) => `#: posição entre os ${n} Digimon`, signatureSkills: 'Skills especiais', signatureHint: 'Skills próprias deste Digimon.', learned: 'Aprendidas por nível', seeAll: 'Ver todas as skills', seeReqs: 'Abrir planejador de evolução', evolveFwd: 'Evoluir', evolveBack: 'Regredir', clearRoute: 'Limpar rota', startHere: 'Início', step: 'Passo', nextCount: (n) => `${n} opç${n === 1 ? 'ão' : 'ões'}`, plannerHintFwd: 'Clique num card para ver para quem ele evolui. Clique de novo para desfazer.', plannerHintBack: 'Clique num card para ver de quem ele vem. Clique de novo para desfazer.', formChange: 'Troca de forma', alreadyInRoute: 'Já está na rota', jogressShort: 'Jogress com',
    tierNote: 'Os 60 melhores da função. Faixas por posição: S = top 6, A = 7º a 15º, B = 16º a 30º, C = 31º a 60º. O número é a nota de 0 a 100 relativa ao melhor.',
    allGens: 'Todas', supportSkills: (n) => `${n} skills de suporte/cura`,
    kinds: { physical: 'Físico', magic: 'Mágico', support: 'Suporte', heal: 'Cura', hpPercent: '% de PV', fixed: 'Fixo', speed: 'Velocidade', crossArt: 'Cross Art' },
    allEl: 'Todos os elementos', allKinds: 'Todos os tipos', noDmg: 'sem dano',
    compTitle: 'Componentes shadcn/ui usados', compDesc: 'Cada peça do protótipo usa a receita de classes do componente do shadcn/ui com o mesmo nome. No projeto Next.js eles serão instalados com o CLI do shadcn.',
    colors: 'Cores', themeTitle: 'Cores do site', themeMain: 'Principal (60%): fundo', themeSecond: 'Secundária (30%): cards e painéis', themeAccent: 'Destaque (10%): botões e realces', themePresets: 'Temas prontos', presetNames: { coral: 'Coral', ciano: 'Ciano', lavanda: 'Lavanda' }, themeHint: 'Texto, bordas e tons das abas são calculados a partir dessas três cores. A escolha fica salva neste navegador.', close: 'Fechar',
    footer: 'Tamer Codex é um projeto de fãs, sem vínculo com a Bandai Namco. Digimon é marca registrada de seus donos.',
  },
  en: {
    tagline: 'Database and tools for Digimon Story: Time Stranger',
    nav: { inicio: 'Home', digimon: 'Digimon', skills: 'Skills', time: 'Team builder', ranking: 'Rankings', componentes: 'Components' },
    search: 'Search Digimon or skills…', searchShort: 'Search', results: 'results',
    proto: 'Navigable prototype with real data extracted from the game (base + Pack 1 + pre-order bonus).',
    tools: 'Tools', open: 'Open',
    toolDesc: {
      digimon: 'Every Digimon, filtered by generation, attribute, weakness and DLC.',
      time: '3 in battle + 3 in reserve, with element coverage and team weaknesses.',
      skills: 'Power, SP cost, element, target and who learns each skill.',
      ranking: 'The best Digimon per role, with the criteria explained.',
    },
    featured: 'Featured', packs: 'Content covered', extracted: 'Extracted from the game', pending: 'Coming soon',
    count: (n) => `${n} Digimon`, countSkills: (n) => `${n} skills`,
    gen: 'Generation', attr: 'Attribute', weakTo: 'Weak to', any: 'Any', allPacks: 'All content', sortBy: 'Sort by',
    fg: 'No.', name: 'Name', total: 'Total', lv99: 'Level 99', base: 'Base',
    stats: 'Stats', resist: 'Resistances', skillsT: 'Skills', evolution: 'Evolution', profile: 'Profile', traits: 'Traits',
    from: 'Evolves from', to: 'Evolves into', reqs: 'Requirements to evolve into', rank: 'Agent rank', jogress: 'Jogress with', none: 'None',
    signature: 'Signature', level: (l) => `Lv ${l}`, power: 'Power', sp: 'SP', hits: 'Hits', target: 'Target', kind: 'Kind', element: 'Element', learners: 'Learned by',
    addTeam: 'Add to team', inTeam: 'In team', back: 'Back to list',
    legend: '◎ 2x · ○ 1.5x · – normal · △ 0.5x · × immune',
    active: 'In battle', reserve: 'Reserve', add: 'Add', remove: 'Remove', clear: 'Clear', share: 'Copy team link', copied: 'Link copied',
    example: 'Example team. Swap freely.',
    coverage: 'Offensive coverage', coverageDesc: 'Elements of the damage skills of the 3 in battle, against every Digimon in the game.',
    superEff: (p) => `${p}% of Digimon take increased damage from at least one of the team's attacks`,
    resisted: 'Resist all your attacks', weaknesses: 'Team weaknesses', weakDesc: 'Highlighted rows: 2 or more Digimon in battle weak to the same element.',
    roles: 'Roles', attrs: 'Attributes', attrNote: 'Vaccine > Virus > Data > Vaccine',
    roleNames: { phys: 'Physical attacker', mag: 'Magic attacker', heal: 'Healing', buff: 'Support', debuff: 'Debuff', aoe: 'Area attack' },
    missing: 'Missing in the team', pickTitle: 'Choose Digimon', pickEmpty: 'No Digimon found.',
    rankTabs: { phys: 'Physical attacker', mag: 'Magic attacker', tank: 'Tank', spd: 'Speed', sup: 'Support' },
    rankCrit: {
      phys: 'ATK at level 99 + 25% of SPD. Only Digimon with physical damage skills.',
      mag: 'INT at level 99 + 25% of SPD. Only Digimon with magic damage skills.',
      tank: '40% of HP + DEF + SPI at level 99.',
      spd: 'SPD at level 99.',
      sup: 'Number of healing and support skills; SPI breaks ties.',
    },
    rankNote: 'Provisional criteria. In v2 the ranking will use the team score.',
    dayDigimon: 'Digimon of the day', byGen: 'Browse by generation', strongest: 'The strongest (level 99 total)', yourTeam: 'Your team', openBuilder: 'Open builder',
    openPage: 'Open page', overview: 'Overview', sharedWeak: 'Shared weaknesses', noShared: 'No weakness shared by the 3 in battle.', allRoles: 'Every role covered',
    toReserve: 'Move to reserve', toBattle: 'Move to battle', swapDigimon: 'Swap Digimon', weakCount: 'Weak', coverageShort: 'of Digimon take increased damage', noSharedShort: 'None among the 3 in battle',
    resists: 'Resists', immune: 'Immune to', rankHint: (n) => `#: position among the ${n} Digimon`, signatureSkills: 'Signature skills', signatureHint: 'Skills unique to this Digimon.', learned: 'Learned by level', seeAll: 'See all skills', seeReqs: 'Open evolution planner', evolveFwd: 'Evolve', evolveBack: 'De-evolve', clearRoute: 'Clear route', startHere: 'Start', step: 'Step', nextCount: (n) => `${n} option${n === 1 ? '' : 's'}`, plannerHintFwd: 'Click a card to see what it evolves into. Click again to undo.', plannerHintBack: 'Click a card to see where it comes from. Click again to undo.', formChange: 'Form change', alreadyInRoute: 'Already in the route', jogressShort: 'Jogress with',
    tierNote: 'Top 60 for the role. Tiers by position: S = top 6, A = 7th–15th, B = 16th–30th, C = 31st–60th. The number is the 0–100 score relative to the best.',
    allGens: 'All', supportSkills: (n) => `${n} support/healing skills`,
    kinds: { physical: 'Physical', magic: 'Magic', support: 'Support', heal: 'Healing', hpPercent: 'HP %', fixed: 'Fixed', speed: 'Speed', crossArt: 'Cross Art' },
    allEl: 'All elements', allKinds: 'All kinds', noDmg: 'no damage',
    compTitle: 'shadcn/ui components used', compDesc: 'Every piece of the prototype uses the class recipe of the shadcn/ui component with the same name. In the Next.js project they will be installed with the shadcn CLI.',
    colors: 'Colors', themeTitle: 'Site colors', themeMain: 'Main (60%): background', themeSecond: 'Secondary (30%): cards and panels', themeAccent: 'Highlight (10%): buttons and accents', themePresets: 'Presets', presetNames: { coral: 'Coral', ciano: 'Cyan', lavanda: 'Lavender' }, themeHint: 'Text, borders and tab shades are derived from these three colors. Your choice is saved in this browser.', close: 'Close',
    footer: 'Tamer Codex is a fan project, not affiliated with Bandai Namco. Digimon is a trademark of its owners.',
  },
};

// ---------------- state ----------------
const DEFAULT_TEAM = [27, 135, 88, null, null, null];
const state = {
  lang: 'pt',
  team: [...DEFAULT_TEAM],
  teamIsExample: true,
  list: { q: '', gens: [], attrs: [], weak: '', pack: '', sort: 'fg', dir: 1, sel: null },
  sk: { q: '', el: '', kind: '', sort: 'name', open: null },
  rank: { tab: 'phys', gen: 'all' },
  dtab: 'geral', ttab: 'cov', evo: { root: null, dir: 'to', path: [] },
  statMode: '99',
  theme: ['#10172a', '#dce1ea', '#9d8cf0'],
};
let D = null; // data
let byId, bySlug, skillById, learners, roleCache;
const t = () => T[state.lang];
const L = (o) => (o ? o[state.lang] ?? o.pt ?? o.en ?? '' : '');

function save() {
  try { localStorage.setItem('tc-proto', JSON.stringify({ lang: state.lang, team: state.team, teamIsExample: state.teamIsExample })); } catch {}
}
function loadSaved() {
  try {
    const s = JSON.parse(localStorage.getItem('tc-proto') || 'null');
    if (s) { state.lang = s.lang || 'pt'; if (Array.isArray(s.team) && s.team.length === 6) state.team = s.team; state.teamIsExample = s.teamIsExample ?? true; }
  } catch {}
}

// ---------------- data ----------------
async function loadData() {
  const res = await fetch('data.json');
  const total = Number(res.headers.get('Content-Length')) || 0;
  const reader = res.body.getReader();
  const chunks = []; let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value); got += value.length;
    const el = $('#loading');
    if (el) el.textContent = `Carregando dados do jogo… ${(got / 1024).toFixed(0)} KB${total ? ` de ${(total / 1024).toFixed(0)} KB` : ''}`;
  }
  const buf = new Uint8Array(got); let o = 0;
  for (const c of chunks) { buf.set(c, o); o += c.length; }
  return JSON.parse(new TextDecoder().decode(buf));
}

const DMG = new Set(['physical', 'magic', 'speed', 'fixed', 'hpPercent', 'crossArt']);
const ALLY_T = new Set([2, 3, 6, 7, 10, 12]);
const BUFFS = new Set([15, 17, 19, 21, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 85, 86, 87, 88, 89, 90, 91, 92, 94, 96, 97, 99, 101, 102]);
const DEBUFFS = new Set([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 18, 20, 22, 33, 34, 35, 36, 37, 38, 39, 40, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 93, 95, 98, 100]);

function index() {
  byId = new Map(D.digimon.map((d) => [d.id, d]));
  bySlug = new Map(D.digimon.map((d) => [d.s, d]));
  skillById = new Map(D.skills.map((s) => [s.id, s]));
  learners = new Map();
  for (const d of D.digimon) for (const id of [...d.sg, ...d.ln.map((x) => x[0])]) {
    if (!learners.has(id)) learners.set(id, new Set());
    learners.get(id).add(d.id);
  }
  roleCache = new Map();
}
const skillsOf = (d) => [...d.sg, ...d.ln.map((x) => x[0])].map((id) => skillById.get(id)).filter(Boolean);
function roles(d) {
  if (roleCache.has(d.id)) return roleCache.get(d.id);
  const sk = skillsOf(d); const m = d.m ?? d.b;
  const r = {
    phys: sk.some((s) => s.k === 'physical') && m[2] >= m[4],
    mag: sk.some((s) => s.k === 'magic') && m[4] > m[2],
    heal: sk.some((s) => s.k === 'heal' || s.rv || s.fx.includes(23)),
    buff: sk.some((s) => !DMG.has(s.k) && ALLY_T.has(s.tg) && s.fx.some((f) => BUFFS.has(f))),
    debuff: sk.some((s) => !ALLY_T.has(s.tg) && s.fx.some((f) => DEBUFFS.has(f))),
    aoe: sk.some((s) => DMG.has(s.k) && [5, 8, 9].includes(s.tg)),
  };
  r.supportCount = sk.filter((s) => s.k === 'heal' || s.rv || (!DMG.has(s.k) && ALLY_T.has(s.tg))).length;
  roleCache.set(d.id, r);
  return r;
}
const statsOf = (d) => (state.statMode === '99' && d.m ? d.m : d.b);
const total = (arr) => arr.reduce((a, b) => a + b, 0);

// ---------------- reusable pieces ----------------
function initials(name) { return name.replace(/[^A-Za-z0-9 ]/g, '').slice(0, 2).toUpperCase(); }
function avatar(d, size = 32) {
  const bg = d.c || '#555';
  const n = L(d.n);
  return `<span data-slot="avatar" class="${ui.avatar}" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.36)}px;background:${esc(bg)};color:${contrast(bg)};box-shadow:inset 0 0 0 1px rgb(255 255 255 / .15)" aria-hidden="true">${esc(initials(n))}</span>`;
}
function contrast(hex) {
  const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex || '');
  if (!m) return '#fff';
  const [r, g, b] = m.slice(1).map((x) => parseInt(x, 16));
  return (r * 299 + g * 587 + b * 114) / 1000 > 140 ? '#111' : '#fff';
}
const attrBadge = (a) => `<span data-slot="badge" class="${ui.badge('outline')}"><span class="size-2 rounded-full" style="background:${ATTR_COLOR[a] ?? '#888'}"></span>${esc(L(D.lookups.attributes[a]))}</span>`;
const genBadge = (g) => `<span data-slot="badge" class="${ui.badge('secondary')}">${esc(L(D.lookups.generations[g]))}</span>`;
const elBadge = (e) => (e ? `<span data-slot="badge" class="${ui.badge('outline')}"><span class="size-2 rounded-full" style="background:${EL_COLOR[e]}"></span>${esc(L(D.lookups.elements[e]))}</span>` : '');
const dLink = (d, size = 28) => `<a href="#d-${esc(d.s)}" class="inline-flex items-center gap-2 rounded-md hover:bg-accent/60 pr-2 py-0.5 -ml-0.5 pl-0.5">${avatar(d, size)}<span class="font-medium">${esc(L(d.n))}</span></a>`;
const card = (title, desc, body, extra = '') => `<section data-slot="card" class="${ui.card} ${extra}"><div data-slot="card-header" class="${ui.cardHeader}"><h2 data-slot="card-title" class="${ui.cardTitle}">${title}</h2>${desc ? `<p data-slot="card-description" class="${ui.cardDesc}">${desc}</p>` : ''}</div><div data-slot="card-content" class="${ui.cardContent}">${body}</div></section>`;
const toggles = (name, items, active) => `<div data-slot="toggle-group" class="flex flex-wrap gap-1.5" role="group">${items.map(([v, label, dot]) => `<button type="button" data-slot="toggle-group-item" data-toggle="${name}" data-value="${esc(v)}" data-state="${active.includes(String(v)) ? 'on' : 'off'}" aria-pressed="${active.includes(String(v))}" class="${ui.toggle}">${dot ? `<span class="size-2 rounded-full" style="background:${dot}"></span>` : ''}${esc(label)}</button>`).join('')}</div>`;
const tabs = (name, items, active) => `<div data-slot="tabs-list" role="tablist" class="${ui.tabsList}">${items.map(([v, label]) => `<button type="button" role="tab" data-slot="tabs-trigger" data-tab="${name}" data-value="${v}" data-state="${v === active ? 'active' : 'inactive'}" aria-selected="${v === active}" class="${ui.tab}">${esc(label)}</button>`).join('')}</div>`;
const select = (id, opts, value, label) => `<label class="grid gap-1.5 text-sm"><span class="text-muted-foreground">${esc(label)}</span><select id="${id}" data-slot="select" class="${ui.select}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
const multCell = (v) => { const m = MULT[v] ?? MULT[1]; return `<span class="inline-flex h-7 min-w-9 items-center justify-center rounded-md border px-1.5 text-sm font-semibold ${m.cls}" title="${v}x">${m.sym}</span>`; };

// ---------------- layout ----------------
function header(route) {
  const nav = ['inicio', 'digimon', 'skills', 'time', 'ranking'];
  const cur = route.startsWith('d-') ? 'digimon' : route.startsWith('time') ? 'time' : route;
  return `<header class="sticky top-0 z-40 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
  <div class="mx-auto flex h-14 max-w-[1240px] items-center gap-3 px-4">
    <a href="#inicio" class="flex items-center gap-2 font-semibold shrink-0"><span class="grid size-7 place-items-center rounded-md bg-primary text-primary-foreground text-xs font-bold">TC</span><span class="hidden sm:inline">Tamer Codex</span></a>
    <nav class="flex items-center gap-0.5 overflow-x-auto" data-slot="navigation-menu">${nav.map((r) => `<a href="#${r}" data-slot="navigation-menu-link" class="${ui.btn(cur === r ? 'secondary' : 'ghost', 'sm')}">${esc(t().nav[r])}</a>`).join('')}</nav>
    <div class="ml-auto flex items-center gap-2 shrink-0">
      <button type="button" id="open-search" class="${ui.btn('outline', 'sm')} text-muted-foreground"><span class="hidden md:inline">${esc(t().search)}</span><span class="md:hidden">${esc(t().searchShort)}</span><kbd class="${ui.kbd} hidden md:inline-flex">Ctrl K</kbd></button>
      <button type="button" id="open-theme" class="${ui.btn('outline', 'sm')}" aria-expanded="${themeOpen}"><span class="flex">${state.theme.map((c) => `<span class="size-2.5 rounded-full border border-black/20 -mr-0.5" style="background:${c}"></span>`).join('')}</span><span class="hidden sm:inline">${esc(t().colors)}</span></button>
      <div data-slot="toggle-group" class="flex rounded-md border border-input p-0.5" role="group" aria-label="Idioma">${['pt', 'en'].map((l) => `<button type="button" data-lang="${l}" data-state="${state.lang === l ? 'on' : 'off'}" class="h-7 rounded-sm px-2 text-xs font-semibold cursor-pointer data-[state=on]:bg-accent data-[state=on]:text-foreground text-muted-foreground">${l.toUpperCase()}</button>`).join('')}</div>
    </div>
  </div></header>`;
}
const footer = () => `<footer class="border-t mt-12"><div class="mx-auto max-w-[1240px] px-4 py-6 text-sm text-muted-foreground flex flex-wrap gap-x-6 gap-y-2 justify-between"><span>${esc(t().footer)}</span><a href="#componentes" class="hover:text-foreground underline-offset-4 hover:underline">${esc(t().nav.componentes)}</a></div></footer>`;
const page = (inner) => `<main class="mx-auto max-w-[1240px] px-4 py-6 md:py-8">${inner}</main>`;

// ---------------- pages ----------------
function filteredDigimon() {
  const f = state.list; const q = f.q.trim().toLowerCase();
  let list = D.digimon.filter((d) =>
    (!q || L(d.n).toLowerCase().includes(q) || d.n.en.toLowerCase().includes(q) || String(d.fg) === q) &&
    (!f.gens.length || f.gens.includes(String(d.g))) &&
    (!f.attrs.length || f.attrs.includes(String(d.a))) &&
    (!f.weak || d.r[D.elements.indexOf(f.weak)] > 1) &&
    (!f.pack || d.pk === f.pack));
  const si = D.stats.indexOf(f.sort);
  const key = f.sort === 'fg' ? (d) => d.fg : f.sort === 'name' ? (d) => L(d.n) : f.sort === 'total' ? (d) => total(statsOf(d)) : (d) => statsOf(d)[si];
  list.sort((a, b) => { const x = key(a), y = key(b); return (typeof x === 'string' ? x.localeCompare(y) : x - y) * f.dir; });
  return list;
}
function skillRow(s, label) {
  const k = t().kinds[s.k] ?? s.k;
  return `<div class="grid gap-1 rounded-lg border p-3">
    <div class="flex flex-wrap items-center gap-2"><span class="${ui.badge('secondary')}">${esc(label)}</span><span class="font-medium">${esc(L(s.n))}</span>${elBadge(s.e)}<span class="${ui.badge('outline')}">${esc(k)}</span>
      <span class="ml-auto text-sm text-muted-foreground tabular-nums">${s.pw != null ? `${esc(t().power)} ${s.pw}${s.h && s.h[1] > 1 ? ` ×${s.h[0] === s.h[1] ? s.h[0] : s.h[0] + '–' + s.h[1]}` : ''} · ` : ''}${esc(t().sp)} ${s.sp}</span></div>
    ${s.d ? `<p class="text-sm text-muted-foreground">${esc(L(s.d))}</p>` : ''}</div>`;
}
// ---- team builder ----
function teamAnalysis() {
  const active = state.team.slice(0, 3).map((id) => byId.get(id)).filter(Boolean);
  const els = new Set();
  for (const d of active) for (const s of skillsOf(d)) if (DMG.has(s.k) && s.e) els.add(s.e);
  const idx = [...els].map((e) => D.elements.indexOf(e));
  let sup = 0; const walls = [];
  for (const x of D.digimon) {
    const best = idx.length ? Math.max(...idx.map((i) => x.r[i])) : 1;
    if (best >= 1.5) sup++;
    if (idx.length && best < 1) walls.push(x);
  }
  return { active, els, pct: Math.round((sup / D.digimon.length) * 100), walls };
}
// ---- skills ----
function skillsA() {
  const f = state.sk; const q = f.q.trim().toLowerCase();
  let list = D.skills.filter((s) => (!q || L(s.n).toLowerCase().includes(q) || (s.n?.en ?? '').toLowerCase().includes(q)) && (!f.el || s.e === f.el) && (!f.kind || s.k === f.kind));
  const key = { name: (s) => L(s.n), power: (s) => -(s.pw ?? -1), sp: (s) => s.sp, learners: (s) => -(learners.get(s.id)?.size ?? 0) }[f.sort];
  list.sort((a, b) => { const x = key(a), y = key(b); return typeof x === 'string' ? x.localeCompare(y) : x - y; });
  const kinds = [...new Set(D.skills.map((s) => s.k))].filter((k) => t().kinds[k]);
  return page(`
  <div class="mb-5"><h1 class="text-3xl font-semibold tracking-tight">${esc(t().nav.skills)}</h1><p class="text-muted-foreground">${esc(t().countSkills(list.length))}</p></div>
  <section data-slot="card" class="${ui.card} py-4 mb-5"><div class="px-4 grid gap-3 md:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
    <label class="grid gap-1.5 text-sm"><span class="text-muted-foreground">${esc(t().searchShort)}</span><input id="sk-q" data-slot="input" class="${ui.input}" placeholder="${esc(t().search)}" value="${esc(f.q)}" autocomplete="off"></label>
    ${select('sk-el', [['', t().allEl], ...D.elements.map((e) => [e, L(D.lookups.elements[e])])], f.el, t().element)}
    ${select('sk-kind', [['', t().allKinds], ...kinds.map((k) => [k, t().kinds[k]])], f.kind, t().kind)}
    ${select('sk-sort', [['name', t().name], ['power', t().power], ['sp', t().sp], ['learners', t().learners]], f.sort, t().sortBy)}
  </div></section>
  <div data-slot="table-container" class="${ui.tableWrap} rounded-xl border bg-card"><table data-slot="table" class="${ui.table}">
    <thead><tr class="border-b"><th class="${ui.th}">${esc(t().name)}</th><th class="${ui.th}">${esc(t().kind)}</th><th class="${ui.th}">${esc(t().element)}</th><th class="${ui.th} text-right">${esc(t().power)}</th><th class="${ui.th} text-right">${esc(t().hits)}</th><th class="${ui.th} text-right">${esc(t().sp)}</th><th class="${ui.th}">${esc(t().target)}</th><th class="${ui.th} text-right">${esc(t().learners)}</th></tr></thead>
    <tbody>${list.map((s) => { const open = f.open === s.id; const who = [...(learners.get(s.id) ?? [])].map((id) => byId.get(id)).filter(Boolean); return `
      <tr class="${ui.tr} cursor-pointer ${open ? 'bg-muted/40' : ''}" data-skill="${s.id}" aria-expanded="${open}">
        <td class="${ui.td} font-medium">${esc(L(s.n))}</td><td class="${ui.td}">${esc(t().kinds[s.k] ?? s.k)}</td><td class="${ui.td}">${s.e ? `<span class="inline-flex items-center gap-1.5"><span class="size-2 rounded-full" style="background:${EL_COLOR[s.e]}"></span>${esc(L(D.lookups.elements[s.e]))}</span>` : `<span class="text-muted-foreground">–</span>`}</td>
        <td class="${ui.td} text-right tabular-nums">${s.pw ?? '–'}</td><td class="${ui.td} text-right tabular-nums">${s.h ? (s.h[0] === s.h[1] ? s.h[0] : s.h[0] + '–' + s.h[1]) : '–'}</td><td class="${ui.td} text-right tabular-nums">${s.sp}</td>
        <td class="${ui.td} text-muted-foreground">${esc(L(D.lookups.targets[s.tg]).replace(/^\[[^:]+:\s*|\]$/g, ''))}</td><td class="${ui.td} text-right tabular-nums">${who.length}</td></tr>
      ${open ? `<tr class="border-b bg-muted/20"><td colspan="8" class="p-4 whitespace-normal"><p class="text-sm mb-3 max-w-[80ch]">${esc(L(s.d))}</p><div class="flex flex-wrap gap-1">${who.map((x) => dLink(x, 22)).join('')}</div></td></tr>` : ''}`; }).join('')}</tbody></table></div>`);
}

// ---- ranking ----
// Same scores for the 3 versions: raw score per role, normalized 0–100 against the best of the filtered pool.
const RANK_ROLES = {
  phys: [(d) => skillsOf(d).some((s) => s.k === 'physical'), (d) => d.m[2] + d.m[6] * 0.25],
  mag: [(d) => skillsOf(d).some((s) => s.k === 'magic'), (d) => d.m[4] + d.m[6] * 0.25],
  tank: [() => true, (d) => d.m[0] * 0.4 + d.m[3] + d.m[5]],
  spd: [() => true, (d) => d.m[6]],
  sup: [(d) => roles(d).supportCount > 0, (d) => roles(d).supportCount + d.m[5] / 100000],
};
function rankScores(pool) {
  const raw = pool.map((d) => [d, Object.fromEntries(Object.entries(RANK_ROLES).map(([k, [ok, sc]]) => [k, ok(d) ? sc(d) : null]))]);
  const max = Object.fromEntries(Object.keys(RANK_ROLES).map((k) => [k, Math.max(...raw.map(([, s]) => s[k] ?? 0)) || 1]));
  return raw.map(([d, s]) => ({ d, raw: s, n: Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v == null ? null : Math.round((v / max[k]) * 100)])) }));
}
const TIERS = [
  ['S', 6, 'bg-primary text-primary-foreground'],
  ['A', 15, 'bg-orange-300 text-orange-950'],
  ['B', 30, 'bg-yellow-200 text-yellow-950'],
  ['C', 60, 'bg-teal-200 text-teal-950'],
];
function rankTiers(rows, tab) {
  const top = rows.filter((x) => x.n[tab] != null).sort((a, b) => b.raw[tab] - a.raw[tab]).slice(0, 60);
  const groups = TIERS.map(([tier, upTo, cls], i) => [tier, cls, top.slice(i ? TIERS[i - 1][1] : 0, upTo)]);
  return `<div class="grid gap-2">${groups.filter(([, , g]) => g.length).map(([tier, cls, g]) => `
    <div class="grid grid-cols-[3.5rem_minmax(0,1fr)] overflow-hidden rounded-lg border">
      <div class="grid place-items-center text-2xl font-bold ${cls}">${tier}</div>
      <div class="flex flex-wrap gap-2 p-2 bg-background/40">${g.map((x) => `
        <a href="#d-${esc(x.d.s)}" class="flex items-center gap-2 rounded-md border bg-card px-2 py-1.5 hover:border-ring/60" title="${esc(L(x.d.n))}: ${x.n[tab]}">
          ${avatar(x.d, 28)}<span class="grid leading-tight"><span class="text-sm font-medium">${esc(L(x.d.n))}</span><span class="text-xs text-muted-foreground tabular-nums">${x.n[tab]} · ${esc(L(D.lookups.generations[x.d.g]))}</span></span>
        </a>`).join('')}</div>
    </div>`).join('')}</div>
  <p class="text-sm text-muted-foreground mt-3">${esc(t().tierNote)}</p>`;
}
function pageRanking() {
  const r = state.rank;
  const pool = D.digimon.filter((d) => d.m && (r.gen === 'all' || String(d.g) === r.gen));
  const rows = rankScores(pool);
  const gens = [['all', t().allGens], ...[5, 6, 7].map((g) => [String(g), L(D.lookups.generations[g])])];
  const body = rankTiers(rows, r.tab);
  return page(`
  <div class="mb-5"><h1 class="text-3xl font-semibold tracking-tight">${esc(t().nav.ranking)}</h1><p class="text-muted-foreground">${esc(t().rankNote)}</p></div>
  <div class="flex flex-wrap items-center gap-3 mb-5">${tabs('rank', Object.entries(t().rankTabs), r.tab)}${toggles('rankgen', gens, [r.gen])}</div>
  ${card(esc(t().rankTabs[r.tab]), esc(t().rankCrit[r.tab]), body)}`);
}

// ---------------- screen versions (A/B/C) ----------------
// Each screen has 3 versions while we decide; the chosen one stays, the others get deleted.
function pageHome() { return homeB(); }
function pageList() { return listB(); }
function pageDetail(slug) { return detailB(slug); }
function pageTeam() { return teamB(); }
function pageSkills() { return skillsA(); }

// ---- shared pieces for the new versions ----
const statMaxCache = {};
const statMaxes = () => (statMaxCache[state.statMode] ??= D.stats.map((_, i) => Math.max(...D.digimon.map((x) => statsOf(x)[i]))));
const statBars = (m) => { const mx = statMaxes(); return `<div class="grid gap-1.5">${D.stats.map((s, i) => `<div class="grid grid-cols-[3.2rem_minmax(0,1fr)_3.5rem] items-center gap-2 text-sm"><span class="text-muted-foreground">${esc(L(D.lookups.stats[s]))}</span><div data-slot="progress" class="${ui.progress}"><div class="bg-primary h-full" style="width:${(m[i] / mx[i] * 100).toFixed(1)}%"></div></div><span class="text-right tabular-nums">${fmt(m[i])}</span></div>`).join('')}</div>`; };
const statTotal = (m) => `<div class="flex justify-between text-sm"><span class="text-muted-foreground">${esc(t().total)}</span><span class="font-semibold tabular-nums">${fmt(total(m))}</span></div>`;
const resistGrid = (d, cols = 'grid-cols-2') => `<div class="grid ${cols} gap-1.5">${D.elements.map((e, i) => `<div class="flex items-center gap-2 rounded-md border px-2 py-1"><span class="size-2 rounded-full shrink-0" style="background:${EL_COLOR[e]}"></span><span class="text-sm flex-1 truncate">${esc(L(D.lookups.elements[e]))}</span>${multCell(d.r[i])}</div>`).join('')}</div>`;
const evoChips = (ids) => ids.length ? `<div class="flex flex-wrap gap-1">${ids.map((id) => byId.get(id)).filter(Boolean).map((x) => dLink(x, 24)).join('')}</div>` : `<span class="text-sm text-muted-foreground">${esc(t().none)}</span>`;
const reqBadges = (d) => d.rq ? `<div class="flex flex-wrap gap-1.5"><span class="${ui.badge('secondary')}">${esc(t().rank)} ${d.rq.rank}</span>${Object.entries(d.rq.min).map(([k, v]) => `<span class="${ui.badge('outline')}">${esc(L(D.lookups.stats[k]))} ≥ ${fmt(v)}</span>`).join('')}</div>${d.rq.j.length ? `<span class="text-sm text-muted-foreground">${esc(t().jogress)}</span>${evoChips(d.rq.j)}` : ''}` : `<span class="text-sm text-muted-foreground">${esc(t().none)}</span>`;
const addBtn = (d, size = 'default') => { const inTeam = state.team.includes(d.id); return `<button type="button" id="detail-add" data-id="${d.id}" class="${ui.btn(inTeam ? 'secondary' : 'default', size)}" ${inTeam ? 'disabled' : ''}>${esc(inTeam ? t().inTeam : t().addTeam)}</button>`; };
const backLink = () => `<a href="#digimon" class="${ui.btn('ghost', 'sm')} -ml-3 mb-3 text-muted-foreground">← ${esc(t().back)}</a>`;
const badgesOf = (d) => `${genBadge(d.g)}${attrBadge(d.a)}${d.pk !== 'base' ? `<span class="${ui.badge('default')}">${esc(L(D.lookups.packs[d.pk]?.n))}</span>` : ''}`;
const traitBadges = (d) => d.t.map((x) => `<span class="${ui.badge('outline')} text-muted-foreground">${esc(L(D.lookups.traits[x]))}</span>`).join('');
const hitsText = (s) => (s.h ? (s.h[0] === s.h[1] ? s.h[0] : s.h[0] + '–' + s.h[1]) : '–');
const targetText = (s) => L(D.lookups.targets[s.tg]).replace(/^\[[^:]+:\s*|\]$/g, '');
const learnersOf = (s) => [...(learners.get(s.id) ?? [])].map((id) => byId.get(id)).filter(Boolean);
const elDot = (e, size = 2) => `<span class="size-${size} rounded-full shrink-0" style="background:${e ? EL_COLOR[e] : '#52525b'}"></span>`;
const packsHtml = () => `<div class="flex flex-wrap gap-2">${Object.entries(D.lookups.packs).filter(([, p]) => p.count || p.src === 'pending').map(([, p]) => `<span class="${ui.badge(p.src === 'pending' ? 'outline' : 'secondary')} h-8 px-3 text-sm">${esc(L(p.n))}${p.count ? ` · ${p.count}` : ''}<span class="text-muted-foreground">· ${esc(p.src === 'pending' ? t().pending : t().extracted)}</span></span>`).join('')}</div>`;
const toolCounts = () => ({ digimon: t().count(D.digimon.length), skills: t().countSkills(D.skills.length), time: '3 + 3', ranking: Object.keys(t().rankTabs).length + ' ' + (state.lang === 'pt' ? 'funções' : 'roles') });
const TOOLS = ['digimon', 'time', 'skills', 'ranking'];
const listGens = () => [...new Set(D.digimon.map((d) => d.g))].sort((a, b) => a - b).filter((g) => g >= 1 && g <= 7);

function dCard(d) {
  const s = statsOf(d); const weak = D.elements.filter((e, i) => d.r[i] > 1);
  return `<a href="#d-${esc(d.s)}" data-slot="card" class="${ui.card} gap-3 py-4 pt-5 hover:border-ring/60 transition-colors overflow-hidden relative">
    <div class="absolute inset-x-0 top-0 h-1" style="background:${esc(d.c)}"></div>
    <div class="flex items-center gap-3 px-4">${avatar(d, 44)}<div class="grid min-w-0"><span class="text-xs text-muted-foreground tabular-nums">#${d.fg}</span><span class="font-medium truncate">${esc(L(d.n))}</span></div></div>
    <div class="flex flex-wrap gap-1 px-4">${genBadge(d.g)}${attrBadge(d.a)}</div>
    <div class="px-4 grid gap-1"><span class="text-xs text-muted-foreground">${esc(t().weakTo)}</span><div class="flex flex-wrap gap-x-2 gap-y-1">${weak.length ? weak.map((e) => `<span class="inline-flex items-center gap-1 text-xs">${elDot(e)}${esc(L(D.lookups.elements[e]))}</span>`).join('') : `<span class="text-xs text-muted-foreground">${esc(t().none)}</span>`}</div></div>
    <div class="px-4 flex justify-between text-sm mt-auto"><span class="text-muted-foreground">${esc(t().total)}</span><span class="font-semibold tabular-nums">${fmt(total(s))}</span></div></a>`;
}

// ---- Home ----
function homeB() {
  const day = D.digimon[Math.floor(Date.now() / 864e5) % D.digimon.length];
  return page(`
  <section class="mx-auto max-w-2xl text-center grid gap-4 py-6 md:py-12">
    <h1 class="text-4xl md:text-5xl font-semibold tracking-tight">Tamer Codex</h1>
    <p class="text-muted-foreground text-lg">${esc(t().tagline)}</p>
    <form id="home-search" class="flex gap-2" role="search"><input id="home-q" data-slot="input" class="${ui.input} h-12 md:text-base" placeholder="${esc(t().search)}" autocomplete="off"><button class="${ui.btn('default', 'lg')} h-12">${esc(t().searchShort)}</button></form>
    <div class="flex flex-wrap justify-center gap-2">${TOOLS.map((k) => `<a href="#${k}" class="${ui.btn('outline', 'sm')}">${esc(t().nav[k])}</a>`).join('')}</div>
  </section>
  <h2 class="mt-4 mb-3 text-xl font-semibold">${esc(t().byGen)}</h2>
  <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">${listGens().map((g) => `<button type="button" data-gengo="${g}" data-slot="card" class="${ui.card} py-4 gap-1 px-4 text-left hover:border-ring/60 cursor-pointer"><span class="font-semibold">${esc(L(D.lookups.generations[g]))}</span><span class="text-xs text-muted-foreground tabular-nums">${esc(t().count(D.digimon.filter((d) => d.g === g).length))}</span></button>`).join('')}</div>
  <div class="mt-8 grid gap-6 lg:grid-cols-2">
    ${card(esc(t().dayDigimon), '', `<div class="flex items-center gap-4">${avatar(day, 64)}<div class="grid gap-1.5"><a href="#d-${esc(day.s)}" class="text-xl font-semibold hover:underline">${esc(L(day.n))}</a><div class="flex flex-wrap gap-1.5">${genBadge(day.g)}${attrBadge(day.a)}</div></div></div>${day.pr ? `<p class="text-sm text-muted-foreground mt-4 line-clamp-3">${esc(L(day.pr))}</p>` : ''}`)}
    ${card(esc(t().packs), esc(t().proto), packsHtml())}
  </div>`);
}
// ---- Digimon list ----
function listHead(list) {
  return `<div class="flex flex-wrap items-end justify-between gap-3 mb-5">
    <div><h1 class="text-3xl font-semibold tracking-tight">${esc(t().nav.digimon)}</h1><p class="text-muted-foreground">${esc(t().count(list.length))}</p></div>
    ${tabs('statmode', [['99', t().lv99], ['base', t().base]], state.statMode)}</div>`;
}
function listFilters() {
  const f = state.list;
  return `<section data-slot="card" class="${ui.card} gap-4 py-4 mb-5"><div class="px-4 grid gap-4">
    <div class="grid gap-3 sm:grid-cols-2 md:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
      <label class="grid gap-1.5 text-sm sm:col-span-2 md:col-span-1"><span class="text-muted-foreground">${esc(t().searchShort)}</span><input id="list-q" data-slot="input" class="${ui.input}" placeholder="${esc(t().search)}" value="${esc(f.q)}" autocomplete="off"></label>
      ${select('list-weak', [['', t().any], ...D.elements.map((e) => [e, L(D.lookups.elements[e])])], f.weak, t().weakTo)}
      ${select('list-pack', [['', t().allPacks], ...Object.entries(D.lookups.packs).filter(([, p]) => p.count).map(([k, p]) => [k, L(p.n)])], f.pack, 'DLC')}
      ${select('list-sort', [['fg', t().fg], ['name', t().name], ['total', t().total], ...D.stats.map((s) => [s, L(D.lookups.stats[s])])], f.sort, t().sortBy)}
    </div>
    <div class="grid gap-2"><span class="text-sm text-muted-foreground">${esc(t().gen)}</span>${toggles('gens', listGens().map((g) => [g, L(D.lookups.generations[g])]), f.gens)}</div>
    <div class="grid gap-2"><span class="text-sm text-muted-foreground">${esc(t().attr)}</span>${toggles('attrs', [0, 1, 2, 3, 4, 5, 6].map((a) => [a, L(D.lookups.attributes[a]), ATTR_COLOR[a]]), f.attrs)}</div>
  </div></section>`;
}
function listB() {
  const list = filteredDigimon();
  return page(listHead(list) + listFilters() + `<div class="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">${list.map(dCard).join('')}</div>`);
}
let fgOrder = null;
function detailNav(d) {
  fgOrder ??= [...D.digimon].sort((a, b) => a.fg - b.fg);
  const i = fgOrder.indexOf(d); const prev = fgOrder[i - 1], next = fgOrder[i + 1];
  const nb = (x, dir) => x ? `<a href="#d-${esc(x.s)}" class="${ui.btn('outline', 'sm')} max-w-[46vw]">${dir < 0 ? '←' : ''}<span class="truncate">#${x.fg} ${esc(L(x.n))}</span>${dir > 0 ? '→' : ''}</a>` : '';
  return `<div class="mb-3 flex flex-wrap items-center justify-between gap-2"><a href="#digimon" class="${ui.btn('ghost', 'sm')} -ml-3 text-muted-foreground">← ${esc(t().back)}</a><div class="flex gap-2 min-w-0">${nb(prev, -1)}${nb(next, 1)}</div></div>`;
}
function detailHeader(d) {
  return `<section data-slot="card" class="${ui.card} overflow-hidden pt-0 mb-6">
    <div class="h-20 md:h-24" style="background:linear-gradient(120deg, ${esc(d.c)}, transparent 70%)"></div>
    <div class="px-6 -mt-12 flex flex-wrap items-end gap-4">${avatar(d, 88)}
      <div class="grid gap-1.5 flex-1 min-w-[220px]"><p class="text-sm text-muted-foreground">#${d.fg} · ${esc(d.n.ja || '')}</p><h1 class="text-3xl md:text-4xl font-semibold tracking-tight leading-[1.05]">${esc(L(d.n))}</h1><div class="flex flex-wrap gap-1.5">${badgesOf(d)}${traitBadges(d)}</div></div>
      ${addBtn(d)}</div></section>`;
}
// Position of the Digimon in each stat, among every Digimon (1 = highest)
const statRanks = (d) => { const m = statsOf(d); return m.map((v, i) => 1 + D.digimon.filter((x) => statsOf(x)[i] > v).length); };
function statsCard(d) {
  const m = statsOf(d); const mx = statMaxes(); const rk = statRanks(d);
  const best = rk.indexOf(Math.min(...rk));
  return card(esc(t().stats), esc(t().rankHint(D.digimon.length)), `
    <div class="mb-4">${tabs('statmode', [['99', t().lv99], ['base', t().base]], state.statMode)}</div>
    <div class="grid gap-2">${D.stats.map((s, i) => `<div class="grid grid-cols-[3.2rem_minmax(0,1fr)_3.5rem_3rem] items-center gap-2 text-sm"><span class="${i === best ? 'font-medium' : 'text-muted-foreground'}">${esc(L(D.lookups.stats[s]))}</span><div data-slot="progress" class="${ui.progress}"><div class="bg-primary h-full" style="width:${(m[i] / mx[i] * 100).toFixed(1)}%"></div></div><span class="text-right tabular-nums font-medium">${fmt(m[i])}</span><span class="text-right text-xs tabular-nums ${rk[i] <= 25 ? 'text-primary' : 'text-muted-foreground'}" title="${esc(t().rankHint(D.digimon.length))}">#${rk[i]}</span></div>`).join('')}
      <div data-slot="separator" class="${ui.sep} my-1"></div>${statTotal(m)}</div>`);
}
function resistCard(d) {
  const group = (label, test, empty) => { const els = D.elements.filter((e, i) => test(d.r[i])); return `<div class="grid gap-1.5"><span class="text-xs text-muted-foreground">${esc(label)}</span><div class="flex flex-wrap gap-1.5">${els.length ? els.map((e) => `<span class="${ui.badge('outline')}">${elDot(e)}${esc(L(D.lookups.elements[e]))} ${MULT[d.r[D.elements.indexOf(e)]].sym}</span>`).join('') : `<span class="text-sm text-muted-foreground">${esc(empty)}</span>`}</div></div>`; };
  return card(esc(t().resist), esc(t().legend), `
    <div class="grid gap-3 mb-4">${group(t().weakTo, (v) => v > 1, t().none)}${group(t().resists, (v) => v === 0.5, t().none)}${d.r.some((v) => v === 0) ? group(t().immune, (v) => v === 0, t().none) : ''}</div>
    <div data-slot="separator" class="${ui.sep} mb-4"></div>${resistGrid(d, 'grid-cols-2 sm:grid-cols-3')}`);
}
// Evolution tree: 2 levels each way from the current Digimon. Clicking any Digimon re-centers the tree on it.
const miniChip = (x) => `<a href="#d-${esc(x.s)}" class="inline-flex items-center gap-1 rounded-md border bg-background/40 px-1.5 py-0.5 text-xs hover:bg-accent/60">${avatar(x, 16)}${esc(L(x.n))}</a>`;
const chipList = (ids, max = 6) => { const xs = ids.map((id) => byId.get(id)).filter(Boolean); return xs.length ? `<div class="flex flex-wrap gap-1">${xs.slice(0, max).map(miniChip).join('')}${xs.length > max ? `<span class="text-xs text-muted-foreground self-center">+${xs.length - max}</span>` : ''}</div>` : `<span class="text-xs text-muted-foreground">${esc(t().none)}</span>`; };
const reqLine = (x) => x.rq ? `<div class="flex flex-wrap gap-1">${x.rq.rank ? `<span class="${ui.badge('secondary')} text-[11px]">${esc(t().rank)} ${x.rq.rank}</span>` : ''}${Object.entries(x.rq.min).map(([k, v]) => `<span class="${ui.badge('outline')} text-[11px]">${esc(L(D.lookups.stats[k]))} ≥ ${fmt(v)}</span>`).join('')}${x.rq.j.map((id) => byId.get(id)).filter(Boolean).map((p) => `<span class="${ui.badge('outline')} text-[11px] border-primary/50">${esc(t().jogressShort)} ${esc(L(p.n))}</span>`).join('')}</div>` : '';
// Evolution planner: column 1 is the current Digimon; each following column lists where the card picked in the previous column can go.
// state.evo = { root, dir: 'to' | 'fr', path: [ids picked after the root] }
function evoState(d) {
  if (state.evo.root !== d.id) state.evo = { root: d.id, dir: state.evo.dir, path: [] };
  return state.evo;
}
// Form change: both Digimon evolve into each other (e.g. Cerberumon ⇄ Werewolf Mode). They are not a step of the route:
// the other form appears next to the card, after a reroll icon, and cannot be clicked.
const formPartners = (x) => x.to.filter((id) => byId.get(id)?.to.includes(x.id));
const evoOptions = (x, dir) => { const fp = formPartners(x); return x[dir].filter((id) => !fp.includes(id)).map((id) => byId.get(id)).filter(Boolean); };
const ICON_REROLL = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>`;
function evoCard(x, { col, selected, start, partner, inRoute }) {
  const next = evoOptions(x, state.evo.dir).length;
  // End of the line (nothing further in this direction): plain card, no click, but it doesn't look disabled
  const dead = !start && !partner && !next;
  const still = start || partner || dead;
  const tag = still ? 'div' : 'button';
  return `<${tag} ${still ? '' : `type="button" data-evo="${col}:${x.id}" aria-pressed="${selected}" ${inRoute ? 'disabled' : ''}`} class="grid w-40 shrink-0 overflow-hidden rounded-lg border bg-card text-left transition-colors ${start ? 'border-ring/60' : partner ? '' : inRoute ? 'opacity-45 cursor-default' : 'cursor-pointer hover:border-ring/60'} ${selected ? 'border-ring ring-[3px] ring-ring/30' : ''}">
    <div class="grid h-16 place-items-center" style="background:linear-gradient(135deg, ${esc(x.c)}, transparent 85%)">${avatar(x, 40)}</div>
    <div class="grid gap-1 p-2">
      <span class="truncate text-sm font-medium">${esc(L(x.n))}</span>
      ${inRoute ? `<span class="text-[11px] text-muted-foreground">${esc(t().alreadyInRoute)}</span>` : ''}
      <span class="text-[11px] text-muted-foreground">${esc(L(D.lookups.generations[x.g]))}${next ? ` · ${esc(t().nextCount(next))}` : ''}</span>
      ${state.evo.dir === 'to' && !start && !partner && x.rq ? reqLine(x) : ''}
    </div></${tag}>`;
}
// The other form(s) of x, after a reroll icon
function partnerBlock(x) {
  const ps = formPartners(x).map((id) => byId.get(id)).filter(Boolean);
  if (!ps.length) return '';
  return `<span class="self-start mt-[4.25rem] text-primary" title="${esc(t().formChange)}">${ICON_REROLL}<span class="sr-only">${esc(t().formChange)}</span></span>
    <div class="grid gap-2 content-start"><span class="text-xs font-medium text-muted-foreground">${esc(t().formChange)}</span>${ps.map((p) => evoCard(p, { partner: true })).join('')}</div>`;
}
function evoFlow(d) {
  const ev = evoState(d); const dir = ev.dir;
  const chain = [d.id, ...ev.path];
  const cols = [];
  for (let i = 0; i < 10; i++) {
    const opts = evoOptions(byId.get(chain[i]), dir);
    if (!opts.length) break;
    cols.push({ opts, sel: chain[i + 1] });
    if (chain[i + 1] == null) break;
  }
  const arrow = `<span class="self-start mt-[4.5rem] text-muted-foreground">${dir === 'to' ? '→' : '←'}</span>`;
  return `
  <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
    ${tabs('evodir', [['to', t().evolveFwd], ['fr', t().evolveBack]], dir)}
    ${ev.path.length ? `<button type="button" id="evo-reset" class="${ui.btn('outline', 'sm')}">${esc(t().clearRoute)}</button>` : ''}
  </div>
  <div class="overflow-x-auto pb-3 -mx-6 px-6"><div class="flex w-max items-start gap-3">
    <div class="grid gap-2"><span class="text-xs font-medium text-muted-foreground">${esc(t().startHere)}</span>${evoCard(d, { start: true })}</div>
    ${partnerBlock(d)}
    ${cols.map((c, i) => `${arrow}
      <div class="grid gap-2 content-start"><span class="text-xs font-medium text-muted-foreground">${esc(t().step)} ${i + 1} · ${c.opts.length}</span>
        ${c.opts.map((x) => evoCard(x, { col: i, selected: x.id === c.sel, inRoute: x.id !== c.sel && chain.slice(0, i + 1).includes(x.id) })).join('')}</div>
      ${c.sel != null ? partnerBlock(byId.get(c.sel)) : ''}`).join('')}
  </div></div>
  <p class="text-xs text-muted-foreground mt-1">${esc(dir === 'to' ? t().plannerHintFwd : t().plannerHintBack)}</p>`;
}
function detailB(slug) {
  const d = bySlug.get(slug); if (!d) return page(`<p>${esc(t().pickEmpty)}</p>`);
  const tab = state.dtab;
  const sig = d.sg.map((id) => skillById.get(id)).filter(Boolean);
  const lrn = d.ln.map(([id, lv]) => [skillById.get(id), lv]).filter((x) => x[0]);
  const nSkills = sig.length + lrn.length;
  const goTab = (v, label) => `<button type="button" data-tab="dtab" data-value="${v}" class="${ui.btn('link', 'sm')} px-0">${esc(label)} →</button>`;
  let body;
  if (tab === 'skills') body = `<div class="grid gap-6">
      ${card(esc(t().signatureSkills), esc(t().signatureHint), sig.length ? `<div class="grid gap-2">${sig.map((s) => skillRow(s, t().signature)).join('')}</div>` : `<p class="text-sm text-muted-foreground">${esc(t().none)}</p>`)}
      ${card(esc(t().learned), '', lrn.length ? `<ol class="grid gap-2">${lrn.map(([s, lv]) => `<li>${skillRow(s, t().level(lv))}</li>`).join('')}</ol>` : `<p class="text-sm text-muted-foreground">${esc(t().none)}</p>`)}</div>`;
  else if (tab === 'evo') body = `<section data-slot="card" class="${ui.card}"><div data-slot="card-content" class="${ui.cardContent}">${evoFlow(d)}</div></section>`;
  else if (tab === 'perfil') body = card(esc(t().profile), '', `<p class="text-muted-foreground max-w-[70ch]">${esc(L(d.pr)) || esc(t().none)}</p><p class="text-sm font-medium mt-5 mb-2">${esc(t().traits)}</p><div class="flex flex-wrap gap-1.5">${traitBadges(d) || esc(t().none)}</div>`);
  else body = `<div class="grid gap-6 lg:grid-cols-2">${statsCard(d)}${resistCard(d)}
      ${card(esc(t().signatureSkills), '', `<div class="grid gap-2">${sig.length ? sig.map((s) => `<div class="flex items-center gap-2 text-sm">${s.e ? elDot(s.e, 2.5) : elDot('', 2.5)}<span class="font-medium flex-1 truncate">${esc(L(s.n))}</span><span class="text-muted-foreground">${esc(t().kinds[s.k] ?? s.k)}</span><span class="tabular-nums text-muted-foreground w-16 text-right">${s.pw != null ? `${esc(t().power)} ${s.pw}` : ''}</span></div>`).join('') : `<span class="text-sm text-muted-foreground">${esc(t().none)}</span>`}</div><div class="mt-3">${goTab('skills', t().seeAll + ` (${nSkills})`)}</div>`)}
      ${card(esc(t().evolution), '', `<div class="grid gap-3"><div class="grid gap-1.5"><span class="text-xs text-muted-foreground">${esc(t().from)}</span>${evoChips(d.fr)}</div><div class="grid gap-1.5"><span class="text-xs text-muted-foreground">${esc(t().to)}</span>${evoChips(d.to)}</div></div><div class="mt-3">${goTab('evo', t().seeReqs)}</div>`)}
    </div>`;
  return page(detailNav(d) + detailHeader(d) + `<div class="mb-4 overflow-x-auto">${tabs('dtab', [['geral', t().overview], ['skills', `${t().skillsT} (${nSkills})`], ['evo', `${t().evolution} (${d.fr.length + d.to.length})`], ['perfil', t().profile]], tab)}</div>` + body);
}

// ---- Team builder ----
function teamHead() {
  return `<div class="flex flex-wrap items-end justify-between gap-3 mb-5">
    <div><h1 class="text-3xl font-semibold tracking-tight">${esc(t().nav.time)}</h1>${state.teamIsExample ? `<p class="text-muted-foreground">${esc(t().example)}</p>` : ''}</div>
    <div class="flex gap-2"><button type="button" id="team-clear" class="${ui.btn('outline')}">${esc(t().clear)}</button><button type="button" id="team-share" class="${ui.btn('default')}">${esc(t().share)}</button></div></div>`;
}
const coverageBody = (a) => `<p class="text-4xl font-semibold tabular-nums">${a.pct}%</p><p class="text-sm text-muted-foreground mb-4">${esc(t().superEff(a.pct))}</p>
  <div class="flex flex-wrap gap-1.5 mb-4">${D.elements.map((e) => `<span class="${ui.badge('outline')} ${a.els.has(e) ? '' : 'opacity-35'}">${elDot(e)}${esc(L(D.lookups.elements[e]))}</span>`).join('')}</div>
  ${a.walls.length ? `<p class="text-sm text-muted-foreground mb-2">${esc(t().resisted)} (${a.walls.length})</p><div class="flex flex-wrap gap-1">${a.walls.slice(0, 12).map((x) => dLink(x, 22)).join('')}${a.walls.length > 12 ? `<span class="text-sm text-muted-foreground self-center">+${a.walls.length - 12}</span>` : ''}</div>` : ''}`;
const missingRoles = (a) => Object.keys(t().roleNames).filter((k) => !a.active.some((d) => roles(d)[k]));
const rolesBody = (a) => { const miss = missingRoles(a); return `<div class="flex flex-wrap gap-2">${Object.keys(t().roleNames).map((k) => { const has = !miss.includes(k); return `<span class="${ui.badge(has ? 'secondary' : 'outline')} h-7 px-2.5 ${has ? '' : 'text-muted-foreground border-dashed'}">${has ? '✓' : '·'} ${esc(t().roleNames[k])}</span>`; }).join('')}</div>${miss.length ? `<p class="text-sm text-muted-foreground mt-3">${esc(t().missing)}: ${miss.map((k) => esc(t().roleNames[k])).join(', ')}</p>` : ''}`; };
const attrsBody = (a) => `<div class="grid grid-cols-3 gap-3">${[0, 1, 2].map((x) => `<div class="rounded-lg border p-3"><span class="inline-flex items-center gap-1.5 text-sm"><span class="size-2 rounded-full" style="background:${ATTR_COLOR[x]}"></span>${esc(L(D.lookups.attributes[x]))}</span><p class="text-2xl font-semibold tabular-nums">${a.active.filter((d) => d.a === x).length}</p></div>`).join('')}</div>`;
function slot(i) {
  const d = byId.get(state.team[i]);
  const isActive = i < 3;
  if (!d) return `<button type="button" data-pick="${i}" class="flex ${isActive ? 'min-h-[232px]' : 'min-h-[60px]'} w-full items-center justify-center gap-2 rounded-xl border border-dashed text-sm text-muted-foreground hover:bg-accent/40 hover:text-foreground cursor-pointer">+ ${esc(t().add)}</button>`;
  const actions = `<div class="flex shrink-0">
    <button type="button" data-swap="${i}" class="${ui.btn('ghost', 'icon')} size-8" title="${esc(isActive ? t().toReserve : t().toBattle)}" aria-label="${esc(isActive ? t().toReserve : t().toBattle)}">${isActive ? '↓' : '↑'}</button>
    <button type="button" data-pick="${i}" class="${ui.btn('ghost', 'icon')} size-8" title="${esc(t().swapDigimon)}" aria-label="${esc(t().swapDigimon)}">⇄</button>
    <button type="button" data-remove="${i}" class="${ui.btn('ghost', 'icon')} size-8" title="${esc(t().remove)}" aria-label="${esc(t().remove)}">✕</button></div>`;
  const name = `<div class="grid min-w-0 flex-1"><a href="#d-${esc(d.s)}" class="font-medium truncate hover:underline">${esc(L(d.n))}</a><span class="text-xs text-muted-foreground truncate">${esc(L(D.lookups.generations[d.g]))} · <span style="color:${ATTR_COLOR[d.a]}">●</span> ${esc(L(D.lookups.attributes[d.a]))}</span></div>`;
  if (!isActive) return `<div class="flex items-center gap-3 rounded-xl border bg-card px-3 py-2 min-h-[60px]">${avatar(d, 36)}${name}${actions}</div>`;
  const m = d.m ?? d.b; const r = roles(d);
  const weak = D.elements.filter((e, j) => d.r[j] > 1);
  return `<div data-slot="card" class="${ui.card} relative overflow-hidden py-4 pt-5 gap-3 min-h-[232px]">
    <div class="absolute inset-x-0 top-0 h-1" style="background:${esc(d.c)}"></div>
    <div class="flex items-center gap-3 px-4">${avatar(d, 44)}${name}${actions}</div>
    <div class="flex flex-wrap gap-1 px-4 min-h-6">${Object.keys(t().roleNames).filter((k) => r[k]).map((k) => `<span class="${ui.badge('secondary')} text-[11px]">${esc(t().roleNames[k])}</span>`).join('')}</div>
    <div class="grid grid-cols-7 gap-1 px-4 text-center">${D.stats.map((s, j) => `<div class="grid rounded-md bg-muted/40 py-1"><span class="text-[10px] text-muted-foreground">${esc(L(D.lookups.stats[s]))}</span><span class="text-xs tabular-nums">${fmt(m[j])}</span></div>`).join('')}</div>
    <div class="px-4 mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 text-xs"><span class="text-muted-foreground">${esc(t().weakTo)}</span>${weak.length ? weak.map((e) => `<span class="inline-flex items-center gap-1">${elDot(e)}${esc(L(D.lookups.elements[e]))}</span>`).join('') : `<span class="text-muted-foreground">${esc(t().none)}</span>`}</div>
  </div>`;
}
// Weaknesses as a matrix: one row per Digimon in battle, one column per element
function weakBody(a) {
  if (!a.active.length) return `<p class="text-sm text-muted-foreground">${esc(t().pickEmpty)}</p>`;
  const counts = D.elements.map((e, i) => a.active.filter((d) => d.r[i] > 1).length);
  const hl = (i) => (counts[i] >= 2 ? 'bg-red-500/10' : '');
  return `<div data-slot="table-container" class="${ui.tableWrap}"><table data-slot="table" class="${ui.table}">
    <thead><tr class="border-b"><th class="${ui.th}"></th>${D.elements.map((e, i) => `<th class="${ui.th} text-center px-1 ${hl(i)}"><span class="inline-flex flex-col items-center gap-1">${elDot(e, 2.5)}<span class="text-xs">${esc(L(D.lookups.elements[e]))}</span></span></th>`).join('')}</tr></thead>
    <tbody>${a.active.map((d) => `<tr class="${ui.tr}"><td class="${ui.td}">${dLink(d, 26)}</td>${D.elements.map((e, i) => `<td class="${ui.td} text-center px-1 ${hl(i)}">${multCell(d.r[i])}</td>`).join('')}</tr>`).join('')}
    <tr><td class="${ui.td} text-muted-foreground text-xs">${esc(t().weakCount)}</td>${counts.map((c, i) => `<td class="${ui.td} text-center px-1 text-sm tabular-nums ${hl(i)} ${c >= 2 ? 'font-semibold text-red-300' : 'text-muted-foreground'}">${c || '–'}</td>`).join('')}</tr></tbody></table></div>`;
}
function teamB() {
  const a = teamAnalysis(); const tt = state.ttab;
  const shared = D.elements.filter((e, i) => a.active.filter((d) => d.r[i] > 1).length >= 2);
  const miss = missingRoles(a);
  const stat = (key, label, value, note, warn) => `<button type="button" data-tab="ttab" data-value="${key}" data-state="${tt === key ? 'active' : 'inactive'}" class="grid gap-0.5 rounded-xl border bg-card px-4 py-3 text-left cursor-pointer hover:border-ring/60 data-[state=active]:border-ring data-[state=active]:ring-[3px] data-[state=active]:ring-ring/30">
    <span class="text-sm text-muted-foreground">${esc(label)}</span><span class="text-2xl font-semibold tabular-nums ${warn ? 'text-red-300' : ''}">${esc(value)}</span><span class="text-xs text-muted-foreground truncate">${esc(note)}</span></button>`;
  const body = tt === 'weak' ? card(esc(t().weaknesses), esc(t().weakDesc), weakBody(a))
    : tt === 'roles' ? `<div class="grid gap-6 md:grid-cols-2">${card(esc(t().roles), '', rolesBody(a))}${card(esc(t().attrs), esc(t().attrNote), attrsBody(a))}</div>`
    : card(esc(t().coverage), esc(t().coverageDesc), coverageBody(a));
  return page(teamHead() + `
    <div class="grid gap-2 mb-4"><h2 class="font-semibold">${esc(t().active)}</h2><div class="grid gap-3 md:grid-cols-3">${[0, 1, 2].map(slot).join('')}</div></div>
    <div class="grid gap-2 mb-6"><h2 class="text-sm font-semibold text-muted-foreground">${esc(t().reserve)}</h2><div class="grid gap-3 md:grid-cols-3">${[3, 4, 5].map(slot).join('')}</div></div>
    <div role="tablist" class="grid gap-3 sm:grid-cols-3 mb-4">
      ${stat('cov', t().coverage, a.pct + '%', t().coverageShort)}
      ${stat('weak', t().sharedWeak, String(shared.length), shared.length ? shared.map((e) => L(D.lookups.elements[e])).join(', ') : t().noSharedShort, shared.length > 0)}
      ${stat('roles', t().roles, miss.length ? `${Object.keys(t().roleNames).length - miss.length}/${Object.keys(t().roleNames).length}` : '✓', miss.length ? t().missing + ': ' + miss.map((k) => t().roleNames[k]).join(', ') : t().allRoles, false)}
    </div>${body}`);
}

// ---- components ----
function pageComponents() {
  const ag = byId.get(50);
  const items = [
    ['Button', `<div class="flex flex-wrap gap-2"><button class="${ui.btn()}">Default</button><button class="${ui.btn('secondary')}">Secondary</button><button class="${ui.btn('outline')}">Outline</button><button class="${ui.btn('ghost')}">Ghost</button><button class="${ui.btn('link')}">Link</button></div>`],
    ['Badge', `<div class="flex flex-wrap gap-2"><span class="${ui.badge()}">Default</span><span class="${ui.badge('secondary')}">Secondary</span><span class="${ui.badge('outline')}">Outline</span>${attrBadge(0)}${elBadge('fire')}</div>`],
    ['Input', `<input class="${ui.input}" placeholder="${esc(t().search)}">`],
    ['Select', `<select class="${ui.select}"><option>${esc(L(D.lookups.elements.fire))}</option></select>`],
    ['Tabs', tabs('demo', [['a', t().lv99], ['b', t().base]], 'a')],
    ['Toggle Group', toggles('demo', [[0, L(D.lookups.attributes[0]), ATTR_COLOR[0]], [1, L(D.lookups.attributes[1]), ATTR_COLOR[1]], [2, L(D.lookups.attributes[2]), ATTR_COLOR[2]]], ['0'])],
    ['Avatar', `<div class="flex gap-2">${ag ? avatar(ag, 40) + avatar(byId.get(88), 40) : ''}</div><p class="text-sm text-muted-foreground mt-2">Iniciais + cor do Digimon, enquanto não há imagens.</p>`],
    ['Progress', `<div data-slot="progress" class="${ui.progress}"><div class="bg-primary h-full" style="width:62%"></div></div>`],
    ['Card', `<p class="text-sm text-muted-foreground">Todos os painéis (stats, resistências, cobertura…).</p>`],
    ['Table', `<p class="text-sm text-muted-foreground">Lista de Digimon, lista de skills, fraquezas do time.</p>`],
    ['Dialog + Command', `<button type="button" class="${ui.btn('outline')}" data-open-search>${esc(t().search)}</button>`],
    ['Separator · Kbd · Navigation Menu', `<div class="grid gap-2"><div class="${ui.sep}"></div><kbd class="${ui.kbd} w-fit">Ctrl K</kbd></div>`],
  ];
  return page(`
  <div class="mb-6"><h1 class="text-3xl font-semibold tracking-tight">${esc(t().compTitle)}</h1><p class="text-muted-foreground max-w-[70ch]">${esc(t().compDesc)}</p></div>
  <div class="grid gap-4 md:grid-cols-2">${items.map(([n, body]) => card(esc(n), '', body, 'gap-4')).join('')}</div>
  <h2 class="mt-10 mb-3 text-xl font-semibold">Cores do Tamer Codex</h2>
  <div class="grid gap-4 md:grid-cols-2">
    ${card(esc(t().attr), '', `<div class="flex flex-wrap gap-2">${ATTR_COLOR.map((c, i) => `<span class="${ui.badge('outline')} h-8 px-3"><span class="size-3 rounded-full" style="background:${c}"></span>${esc(L(D.lookups.attributes[i]))}</span>`).join('')}</div>`)}
    ${card(esc(t().element), '', `<div class="flex flex-wrap gap-2">${D.elements.map((e) => `<span class="${ui.badge('outline')} h-8 px-3"><span class="size-3 rounded-full" style="background:${EL_COLOR[e]}"></span>${esc(L(D.lookups.elements[e]))}</span>`).join('')}</div>`)}
    ${card(esc(t().resist), esc(t().legend), `<div class="flex gap-2">${[2, 1.5, 1, 0.5, 0].map(multCell).join('')}</div>`)}
  </div>`);
}

// ---------------- search (Dialog + Command) ----------------
let dialog = null; // { mode: 'search'|'pick', slot, q, sel }
function openDialog(mode, slotIdx = null) {
  dialog = { mode, slot: slotIdx, q: '', sel: 0 };
  renderDialog();
  $('#cmd-q')?.focus();
}
function closeDialog() { dialog = null; $('#dialog-root').innerHTML = ''; }
function dialogResults() {
  const q = dialog.q.trim().toLowerCase();
  const dm = D.digimon.filter((d) => !q || L(d.n).toLowerCase().includes(q) || d.n.en.toLowerCase().includes(q)).slice(0, dialog.mode === 'pick' ? 40 : 8)
    .map((d) => ({ type: 'd', d }));
  if (dialog.mode === 'pick' || !q) return dm;
  const sk = D.skills.filter((s) => L(s.n).toLowerCase().includes(q)).slice(0, 6).map((s) => ({ type: 's', s }));
  return [...dm, ...sk];
}
function renderDialog() {
  if (!dialog) return;
  const res = dialogResults();
  dialog.sel = Math.min(dialog.sel, Math.max(0, res.length - 1));
  $('#dialog-root').innerHTML = `
  <div data-slot="dialog-overlay" class="fixed inset-0 z-50 bg-black/60" data-close></div>
  <div data-slot="dialog-content" role="dialog" aria-modal="true" aria-label="${esc(dialog.mode === 'pick' ? t().pickTitle : t().search)}" class="bg-popover text-popover-foreground fixed top-[12%] left-1/2 z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 overflow-hidden rounded-xl border shadow-lg">
    <div data-slot="command-input-wrapper" class="flex h-12 items-center gap-2 border-b px-3">
      <span class="text-muted-foreground">⌕</span>
      <input id="cmd-q" data-slot="command-input" class="flex h-10 w-full bg-transparent py-3 text-base outline-none placeholder:text-muted-foreground" placeholder="${esc(dialog.mode === 'pick' ? t().pickTitle : t().search)}" value="${esc(dialog.q)}" autocomplete="off">
      <kbd class="${ui.kbd}">Esc</kbd>
    </div>
    <div data-slot="command-list" class="max-h-[min(60vh,420px)] overflow-y-auto p-1" role="listbox">
      ${res.length ? res.map((r, i) => r.type === 'd'
        ? `<div role="option" data-slot="command-item" data-res="${i}" data-selected="${i === dialog.sel}" class="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm data-[selected=true]:bg-accent">${avatar(r.d, 24)}<span class="flex-1">${esc(L(r.d.n))}</span><span class="text-xs text-muted-foreground">${esc(L(D.lookups.generations[r.d.g]))} · #${r.d.fg}</span></div>`
        : `<div role="option" data-slot="command-item" data-res="${i}" data-selected="${i === dialog.sel}" class="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm data-[selected=true]:bg-accent"><span class="${ui.badge('outline')}">Skill</span><span class="flex-1">${esc(L(r.s.n))}</span>${r.s.e ? `<span class="size-2 rounded-full" style="background:${EL_COLOR[r.s.e]}"></span>` : ''}</div>`).join('')
        : `<p class="py-6 text-center text-sm text-muted-foreground">${esc(t().pickEmpty)}</p>`}
    </div>
  </div>`;
  const inp = $('#cmd-q'); if (inp && document.activeElement !== inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
}
function chooseResult(i) {
  const r = dialogResults()[i]; if (!r) return;
  if (dialog.mode === 'pick') {
    state.team[dialog.slot] = r.d.id; state.teamIsExample = false; save(); closeDialog(); render();
  } else if (r.type === 'd') { closeDialog(); location.hash = 'd-' + r.d.s; }
  else { closeDialog(); state.sk.q = L(r.s.n); state.sk.open = r.s.id; if (location.hash === '#skills') render(); else location.hash = 'skills'; }
}

// ---------------- theme editor (prototype only) ----------------
// 60-30-10: c1 = background (60%), c2 = cards and surfaces (30%), c3 = highlight (10%).
// Every other shadcn token is derived from these three, so any combination stays readable.
const THEME_PRESETS = {
  coral: ['#121418', '#1b1e24', '#f0784a'],
  ciano: ['#111318', '#262A33', '#22D3EE'],
  lavanda: ['#10172a', '#dce1ea', '#9d8cf0'],
};
const hexRgb = (h) => { const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(h); return m ? m.slice(1).map((x) => parseInt(x, 16)) : [0, 0, 0]; };
const rgbHex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const x = hexRgb(a), y = hexRgb(b); return rgbHex(x.map((v, i) => v + (y[i] - v) * t)); };
const lum = (h) => { const [r, g, b] = hexRgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const isLight = (h) => lum(h) > 0.4;
const textOn = (h) => (isLight(h) ? '#10131a' : '#f4f6f8');
const alpha = (h, a) => `rgb(${hexRgb(h).join(' ')} / ${a}%)`;
// Push the highlight toward the text color until it reads on that surface (contrast ≥ 3)
const readable = (accent, surface) => { let c = accent; const to = textOn(surface); for (let i = 0; i < 10 && ratio(c, surface) < 3; i++) c = mix(c, to, 0.15); return c; };
function surfaceVars(bg) {
  const fg = textOn(bg);
  return { fg, muted: mix(bg, fg, 0.08), accent: mix(bg, fg, 0.12), mutedFg: mix(fg, bg, 0.35), border: alpha(fg, 10), input: alpha(fg, 16) };
}
const isHex = (v) => /^#[\da-f]{6}$/i.test(v);
function applyTheme() {
  const [c1, c2, c3] = state.theme;
  const page = surfaceVars(c1), card = surfaceVars(c2);
  const pPage = readable(c3, c1), pCard = readable(c3, c2);
  const lightCard = isLight(c2);
  const css = `
:root {
  color-scheme: ${isLight(c1) ? 'light' : 'dark'};
  --background: ${c1}; --foreground: ${page.fg};
  --card: ${c2}; --card-foreground: ${card.fg}; --popover: ${c2}; --popover-foreground: ${card.fg};
  --primary: ${pPage}; --primary-foreground: ${textOn(pPage)};
  --secondary: ${page.muted}; --secondary-foreground: ${page.fg};
  --muted: ${page.muted}; --muted-foreground: ${page.mutedFg};
  --accent: ${page.accent}; --accent-foreground: ${page.fg};
  --border: ${page.border}; --input: ${page.input}; --ring: ${alpha(pPage, 60)};
}
html, body { background: ${c1}; color: ${page.fg}; }
/* Inside cards and popovers the tokens follow the card color (the 30%) */
:is(.bg-card, .bg-popover) {
  --foreground: ${card.fg}; --background: ${mix(c2, card.fg, 0.04)};
  --primary: ${pCard}; --primary-foreground: ${textOn(pCard)};
  --secondary: ${card.muted}; --secondary-foreground: ${card.fg};
  --muted: ${card.muted}; --muted-foreground: ${card.mutedFg};
  --accent: ${card.accent}; --accent-foreground: ${card.fg};
  --border: ${card.border}; --input: ${card.input}; --ring: ${alpha(pCard, 60)};
}
${lightCard ? `/* Light cards: darker shades for the resistance and warning colors */
:is(.bg-card, .bg-popover) .text-red-300 { color: #b91c1c; }
:is(.bg-card, .bg-popover) .text-orange-300 { color: #c2410c; }
:is(.bg-card, .bg-popover) .text-teal-300 { color: #0f766e; }
:is(.bg-card, .bg-popover) .text-sky-300 { color: #0369a1; }` : ''}`;
  let el = document.getElementById('theme-vars');
  if (!el) { el = document.createElement('style'); el.id = 'theme-vars'; document.head.appendChild(el); }
  el.textContent = css;
}
let themeOpen = false;
function renderThemePanel() {
  const root = document.getElementById('theme-root'); if (!root) return;
  if (!themeOpen) { root.innerHTML = ''; return; }
  const labels = [t().themeMain, t().themeSecond, t().themeAccent];
  const cur = state.theme.map((c) => c.toLowerCase()).join();
  root.innerHTML = `<div data-slot="popover-content" role="dialog" aria-label="${esc(t().themeTitle)}" class="bg-popover text-popover-foreground fixed right-4 top-16 z-50 grid w-[min(20rem,calc(100vw-2rem))] gap-4 rounded-xl border p-4 shadow-lg">
    <div class="flex items-center justify-between"><span class="font-semibold">${esc(t().themeTitle)}</span><button type="button" id="theme-close" class="${ui.btn('ghost', 'icon')} size-8" aria-label="${esc(t().close)}">✕</button></div>
    <div class="grid gap-2"><span class="text-xs text-muted-foreground">${esc(t().themePresets)}</span><div class="flex flex-wrap gap-2">${Object.entries(THEME_PRESETS).map(([k, cs]) => `<button type="button" data-preset="${k}" data-state="${cs.map((c) => c.toLowerCase()).join() === cur ? 'on' : 'off'}" class="${ui.toggle}"><span class="flex">${cs.map((c) => `<span class="size-3 rounded-full border border-black/20 -mr-1" style="background:${c}"></span>`).join('')}</span><span class="ml-1">${esc(t().presetNames[k])}</span></button>`).join('')}</div></div>
    <div data-slot="separator" class="${ui.sep}"></div>
    ${state.theme.map((c, i) => `<label class="grid gap-1.5 text-sm"><span class="text-muted-foreground">${esc(labels[i])}</span><span class="flex gap-2"><input type="color" id="th-c${i}" value="${esc(c)}" class="h-9 w-12 cursor-pointer rounded-md border border-input bg-transparent p-1"><input id="th-h${i}" data-slot="input" class="${ui.input} font-mono" value="${esc(c)}" maxlength="7" spellcheck="false" autocomplete="off"></span></label>`).join('')}
    <p class="text-xs text-muted-foreground">${esc(t().themeHint)}</p>
  </div>`;
}
function setThemeColor(i, v) {
  state.theme[i] = v; saveTheme(); applyTheme();
  const c = document.getElementById('th-c' + i), h = document.getElementById('th-h' + i);
  if (c && c.value.toLowerCase() !== v.toLowerCase()) c.value = v;
  if (h && document.activeElement !== h) h.value = v;
  document.querySelectorAll('[data-preset]').forEach((b) => { b.dataset.state = THEME_PRESETS[b.dataset.preset].map((x) => x.toLowerCase()).join() === state.theme.map((x) => x.toLowerCase()).join() ? 'on' : 'off'; });
}
function saveTheme() { try { localStorage.setItem('tc-theme', JSON.stringify(state.theme)); } catch {} }
function loadTheme() {
  try { const v = JSON.parse(localStorage.getItem('tc-theme') || 'null'); if (Array.isArray(v) && v.length === 3 && v.every(isHex)) state.theme = v; } catch {}
}

// ---------------- router & render ----------------
function route() { return (location.hash || '#inicio').slice(1) || 'inicio'; }
function render() {
  const r = route();
  if (r.startsWith('time-')) {
    const ids = r.slice(5).split('-').map(Number).filter((x) => byId.has(x)).slice(0, 6);
    if (ids.length) { state.team = [...ids, ...Array(6 - ids.length).fill(null)]; state.teamIsExample = false; save(); }
  }
  document.documentElement.lang = state.lang === 'pt' ? 'pt-BR' : 'en';
  let body;
  if (r.startsWith('d-')) body = pageDetail(r.slice(2));
  else if (r === 'digimon') body = pageList();
  else if (r === 'skills') body = pageSkills();
  else if (r.startsWith('time')) body = pageTeam();
  else if (r === 'ranking') body = pageRanking();
  else if (r === 'componentes') body = pageComponents();
  else body = pageHome();
  $('#app').innerHTML = header(r) + body + footer();
  renderDialog();
}
// Re-renders only the page, keeping focus on the text field being typed in
function rerenderKeepingFocus(id) {
  const el = document.getElementById(id); const pos = el?.selectionStart;
  render();
  const n = document.getElementById(id);
  if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch {} }
}

// ---------------- events ----------------
function bind() {
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-lang],[data-toggle],[data-tab],[data-go],[data-pick],[data-remove],[data-skill],[data-res],[data-gengo],[data-swap],[data-evo],#evo-reset,[data-close],#open-search,[data-open-search],#detail-add,#team-clear,#team-share,#open-theme,#theme-close,[data-preset]');
    if (!el) return;
    if (el.matches('#open-theme')) { themeOpen = !themeOpen; renderThemePanel(); el.setAttribute('aria-expanded', themeOpen); return; }
    if (el.matches('#theme-close')) { themeOpen = false; renderThemePanel(); return; }
    if (el.matches('[data-preset]')) { state.theme = [...THEME_PRESETS[el.dataset.preset]]; saveTheme(); applyTheme(); renderThemePanel(); render(); return; }
    if (el.matches('[data-lang]')) { state.lang = el.dataset.lang; save(); render(); renderThemePanel(); }
    else if (el.matches('[data-toggle]')) {
      const v = el.dataset.value, n = el.dataset.toggle;
      if (n === 'rankgen') state.rank.gen = v;
      else if (n === 'gens' || n === 'attrs') { const arr = state.list[n]; const i = arr.indexOf(v); i >= 0 ? arr.splice(i, 1) : arr.push(v); }
      render();
    } else if (el.matches('[data-tab]')) {
      if (el.dataset.tab === 'statmode') state.statMode = el.dataset.value;
      if (el.dataset.tab === 'rank') state.rank.tab = el.dataset.value;
      if (el.dataset.tab === 'dtab') state.dtab = el.dataset.value;
      if (el.dataset.tab === 'ttab') state.ttab = el.dataset.value;
      if (el.dataset.tab === 'evodir') state.evo = { root: state.evo.root, dir: el.dataset.value, path: [] };
      render();
        } else if (el.matches('[data-go]')) location.hash = el.dataset.go;
    else if (el.matches('[data-pick]')) openDialog('pick', Number(el.dataset.pick));
    else if (el.matches('[data-remove]')) { state.team[Number(el.dataset.remove)] = null; state.teamIsExample = false; save(); render(); }
    else if (el.matches('[data-skill]')) { const id = Number(el.dataset.skill); state.sk.open = state.sk.open === id ? null : id; render(); }
    else if (el.matches('[data-res]')) chooseResult(Number(el.dataset.res));
    else if (el.matches('[data-gengo]')) { state.list.gens = [el.dataset.gengo]; location.hash = 'digimon'; }
    else if (el.matches('[data-evo]')) {
      const [col, id] = el.dataset.evo.split(':').map(Number); const p = state.evo.path;
      state.evo.path = p[col] === id ? p.slice(0, col) : [...p.slice(0, col), id];
      const sc = el.closest('.overflow-x-auto'); const left = sc?.scrollLeft; render();
      const nsc = document.querySelector('.overflow-x-auto [data-evo]')?.closest('.overflow-x-auto');
      if (nsc && left != null) { nsc.scrollLeft = left; nsc.scrollTo?.({ left: nsc.scrollWidth, behavior: 'smooth' }); }
    } else if (el.matches('#evo-reset')) { state.evo.path = []; render(); }
    else if (el.matches('[data-swap]')) {
      const i = Number(el.dataset.swap), j = i < 3 ? i + 3 : i - 3;
      [state.team[i], state.team[j]] = [state.team[j], state.team[i]]; state.teamIsExample = false; save(); render();
    }
    else if (el.matches('[data-close]')) closeDialog();
    else if (el.matches('#open-search,[data-open-search]')) openDialog('search');
    else if (el.matches('#detail-add')) {
      const id = Number(el.dataset.id); const i = state.team.indexOf(null);
      if (i >= 0) { state.team[i] = id; state.teamIsExample = false; save(); }
      location.hash = 'time';
    } else if (el.matches('#team-clear')) { state.team = [null, null, null, null, null, null]; state.teamIsExample = false; save(); render(); }
    else if (el.matches('#team-share')) {
      const ids = state.team.filter(Boolean).join('-');
      const url = location.href.split('#')[0] + '#time-' + ids;
      navigator.clipboard?.writeText(url).then(() => { el.textContent = t().copied; }, () => { el.textContent = '#time-' + ids; });
    }
  });
  document.addEventListener('input', (e) => {
    const id = e.target.id;
    const tc = /^th-([ch])(\d)$/.exec(id);
    if (tc) { const v = e.target.value.trim(); if (isHex(v)) { setThemeColor(Number(tc[2]), v); const b = document.getElementById('open-theme'); if (b) b.querySelectorAll('.rounded-full').forEach((dot, i) => { dot.style.background = state.theme[i]; }); } return; }
    if (id === 'cmd-q') { dialog.q = e.target.value; dialog.sel = 0; renderDialog(); }
    else if (id === 'list-q') { state.list.q = e.target.value; rerenderKeepingFocus(id); }
    else if (id === 'sk-q') { state.sk.q = e.target.value; state.sk.open = null; rerenderKeepingFocus(id); }
  });
  document.addEventListener('change', (e) => {
    const id = e.target.id, v = e.target.value;
    if (id === 'list-weak') state.list.weak = v;
    else if (id === 'list-pack') state.list.pack = v;
    else if (id === 'list-sort') { state.list.sort = v; state.list.dir = v === 'fg' || v === 'name' ? 1 : -1; }
    else if (id === 'sk-el') state.sk.el = v;
    else if (id === 'sk-kind') state.sk.kind = v;
    else if (id === 'sk-sort') state.sk.sort = v;
    else return;
    render();
  });
  document.addEventListener('submit', (e) => {
    if (e.target.id !== 'home-search') return;
    e.preventDefault();
    state.list.q = $('#home-q').value; location.hash = 'digimon';
  });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openDialog('search'); return; }
    if (!dialog) return;
    const n = dialogResults().length;
    if (e.key === 'Escape') closeDialog();
    else if (e.key === 'ArrowDown') { e.preventDefault(); dialog.sel = Math.min(n - 1, dialog.sel + 1); renderDialog(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); dialog.sel = Math.max(0, dialog.sel - 1); renderDialog(); }
    else if (e.key === 'Enter') { e.preventDefault(); chooseResult(dialog.sel); }
  });
  addEventListener('hashchange', () => { closeDialog(); render(); scrollTo(0, 0); });
}

// ---------------- start ----------------
function start(hot) {
  loadSaved();
  loadTheme();
  if (hot && hot.state) Object.assign(state, hot.state);
  applyTheme();
  window.claude?.hot?.snapshot?.(() => ({ state: JSON.parse(JSON.stringify(state)) }));
  loadData().then((data) => { D = data; index(); bind(); render(); }).catch((err) => {
    const el = $('#loading'); if (el) el.textContent = 'Não foi possível carregar os dados: ' + err.message;
  });
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
