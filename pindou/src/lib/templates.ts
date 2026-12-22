export interface BeadTemplate {
  id: string;
  name: string;
  description: string;
  keywords: string[];
  grid: string[];
}

export const TEMPLATE_PALETTE: Record<string, string> = {
  '.': '',
  R: '#FF6B6B',
  P: '#FD79A8',
  Y: '#FFE66D',
  T: '#4ECDC4',
  V: '#A29BFE',
  B: '#74B9FF',
  G: '#55EF9E',
  K: '#2D3436',
  O: '#FF9F43',
  W: '#FFFFFF',
};

const SIZE = 16;
const EMPTY_ROW = '.'.repeat(SIZE);

function normalizeGrid(grid: string[]): string[] {
  const rows = grid.slice(0, SIZE).map(row => row.slice(0, SIZE).padEnd(SIZE, '.'));
  while (rows.length < SIZE) rows.push(EMPTY_ROW);
  return rows;
}

export const TEMPLATES: BeadTemplate[] = [
  {
    id: 'heart',
    name: '爱心',
    description: '最经典的入门图案，只要两种颜色',
    keywords: ['爱心', '心', '红心', '心形', 'heart', 'love'],
    grid: normalizeGrid([
      '................',
      '..RRRR..RRRR....',
      '.RRRRRRRRRRRR...',
      'RRRRRRRRRRRRRR..',
      'RRWWRRRRRRWWRR..',
      'RRWWRRRRRRWWRR..',
      'RRRRRRRRRRRRRR..',
      '.RRRRRRRRRRRR...',
      '..RRRRRRRRRR....',
      '...RRRRRRRR.....',
      '....RRRRRR......',
      '.....RRRR.......',
      '......RR........',
      '................',
      '................',
      '................',
    ]),
  },
  {
    id: 'cat',
    name: '小猫',
    description: '粉色耳朵和圆眼睛，新手友好',
    keywords: ['小猫', '猫', '猫咪', '猫猫', 'cat', 'kitty'],
    grid: normalizeGrid([
      '................',
      '..KK......KK....',
      '.KYYK....KYYK...',
      '.KPPK....KPPK...',
      '.KYYYYKKYYYYK...',
      'KYYYYYYYYYYYYK..',
      'KWYYYYYYYYYYWK..',
      'KYWYYYYYYYYWYK..',
      'KYYYYYKKYYYYYK..',
      'KYYYYYPPYYYYYK..',
      '.KYYYYYYYYYYK...',
      '..KYYYYYYYYK....',
      '...KKKKKKKK.....',
      '................',
      '................',
      '................',
    ]),
  },
  {
    id: 'star',
    name: '星星',
    description: '金色小星星，适合做挂件',
    keywords: ['星星', '星', '五角星', 'star'],
    grid: normalizeGrid([
      '.......OO.......',
      '......OYYO......',
      '......OYYO......',
      'OOOOOOOYYOOOOOOO',
      '.OOOOOOYYOOOOOO.',
      '..OOOOOYYOOOOO..',
      '...OOOOYYOOOO...',
      '....OOOYYOOO....',
      '....OOOYYOOO....',
      '...OOYYOOYYOO...',
      '..OOYY....YYOO..',
      '.OOY........YOO.',
      'OO............OO',
      '................',
      '................',
      '................',
    ]),
  },
  {
    id: 'flower',
    name: '花朵',
    description: '粉色花瓣配绿色花茎',
    keywords: ['花朵', '花', '小花', '小花花', 'flower'],
    grid: normalizeGrid([
      '................',
      '....PPP..PPP....',
      '...PPPPPPPPPP...',
      '..PPPPPPPPPPPP..',
      '..PPPYYYYYYPPP..',
      '...PPYYYYYYPP...',
      '....PPYYYYPP....',
      '.....PPPPPP.....',
      '.......GG.......',
      '.......GG.......',
      '....GG..GG......',
      '.....G..GG......',
      '.......GG.......',
      '......GG........',
      '................',
      '................',
    ]),
  },
  {
    id: 'mushroom',
    name: '蘑菇',
    description: '红伞白点，像素游戏风格',
    keywords: ['蘑菇', '磨菇', '小蘑菇', 'mushroom'],
    grid: normalizeGrid([
      '................',
      '....RRRRRR......',
      '..RRRWWWWRRR....',
      '.RRWWRRRRWWRR...',
      '.RRRRRRRRRRRR...',
      'RRRRRRRRRRRRRR..',
      '..TTTTTTTTTT....',
      '..TTWWTTWWTT....',
      '..TTTTTTTTTT....',
      '..TTTTTTTTTT....',
      '...TTTTTTTT.....',
      '................',
      '................',
      '................',
      '................',
      '................',
    ]),
  },
  {
    id: 'rainbow',
    name: '彩虹',
    description: '六色弧形，练习颜色排序',
    keywords: ['彩虹', '七彩', 'rainbow'],
    grid: normalizeGrid([
      '.....RRRRRR.....',
      '...RROOOOORR....',
      '..ROOYYYYYOOR...',
      '.ROYYGGGGGYYOR..',
      'ROYGGGBBBBGGYOR.',
      'ROYGBBBTTBBBYOR.',
      'ROYGBTTTTTTBYOR.',
      'ROYGBTTTTTTBYOR.',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ]),
  },
  {
    id: 'invader',
    name: '太空侵略者',
    description: '复古游戏像素外星人',
    keywords: ['太空侵略者', '外星人', '像素人', 'invader', 'alien'],
    grid: normalizeGrid([
      '................',
      '...G........G...',
      '....G......G....',
      '...GGGGGGGGGG...',
      '..GG.GGGGGG.GG..',
      '.GGGGGGGGGGGGGG.',
      '.G.GGGGGGGGGG.G.',
      '.G.G........G.G.',
      '....GG....GG....',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ]),
  },
  {
    id: 'ghost',
    name: '小幽灵',
    description: '白白胖胖的小幽灵',
    keywords: ['幽灵', '小幽灵', '鬼', 'ghost'],
    grid: normalizeGrid([
      '................',
      '.....WWWWW......',
      '...WWWWWWWWW....',
      '..WWWWWWWWWWW...',
      '.WWWWWWWWWWWWW..',
      '.WWKKWWWWWKKWW..',
      '.WWKKWWWWWKKWW..',
      '.WWWWPWWWPWWWW..',
      '.WWWWWWWWWWWWW..',
      '.WWWWWVWWWWWWW..',
      '.WWWWWWWWWWWWW..',
      '.WWWWWWWWWWWWW..',
      '.WW.WW.WWW.WW...',
      '................',
      '................',
      '................',
    ]),
  },
  {
    id: 'strawberry',
    name: '草莓',
    description: '红色果实配小绿叶',
    keywords: ['草莓', '莓', 'strawberry'],
    grid: normalizeGrid([
      '................',
      '.....GGGG.......',
      '....G.GG.G......',
      '...GGGGGGGG.....',
      '...RWRRRWRR.....',
      '..RRRRRRRRRR....',
      '..RWRRRRRRWR....',
      '..RRRRWRRRRR....',
      '...RRRRRRRR.....',
      '....RRRRRR......',
      '.....RRRR.......',
      '......RR........',
      '................',
      '................',
      '................',
      '................',
    ]),
  },
];

export function getTemplateHex(char: string): string {
  return TEMPLATE_PALETTE[char] || '';
}

export function filterTemplates(query: string): BeadTemplate[] {
  const q = query.trim().toLowerCase();
  if (!q) return TEMPLATES;
  return TEMPLATES.filter(template =>
    template.name.toLowerCase().includes(q) ||
    template.description.toLowerCase().includes(q) ||
    template.keywords.some(keyword => keyword.toLowerCase().includes(q))
  );
}
