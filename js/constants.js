export const CATEGORIES = [
  {
    id: 'activity',
    label: 'Activities',
    singular: 'Activity',
    emoji: '🎟️',
    tint: '#EBF3FA',
    color: '#255F8C',
    checklistLabel: 'Packing / Prep List'
  },
  {
    id: 'craft',
    label: 'Crafts',
    singular: 'Craft',
    emoji: '🎨',
    tint: '#FDF0E8',
    color: '#B85426',
    checklistLabel: 'Craft Supplies'
  },
  {
    id: 'food',
    label: 'Food & Recipes',
    singular: 'Food',
    emoji: '🍪',
    tint: '#FDF5E6',
    color: '#9C6615',
    checklistLabel: 'Ingredients'
  },
  {
    id: 'tradition',
    label: 'Traditions',
    singular: 'Tradition',
    emoji: '✨',
    tint: '#EBF5EF',
    color: '#1F6A4A',
    checklistLabel: 'Tradition Checklist'
  },
  {
    id: 'photo',
    label: 'Family Photo Ops',
    singular: 'Family Photo Op',
    emoji: '📸',
    tint: '#F3EEFA',
    color: '#63419E',
    checklistLabel: 'Outfits & Props'
  }
];

export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

export const MONTHS = [
  {
    index: 0,
    abbr: 'JAN',
    name: 'January',
    holiday: 'New Year & Winter',
    grad: ['#1A2F4F', '#355B8A'],
    motif: 'snow'
  },
  {
    index: 1,
    abbr: 'FEB',
    name: 'February',
    holiday: "Valentine's Day",
    grad: ['#8C2D49', '#D1607A'],
    motif: 'hearts'
  },
  {
    index: 2,
    abbr: 'MAR',
    name: 'March',
    holiday: "St. Patrick's & Spring",
    grad: ['#1B5E42', '#3D9970'],
    motif: 'clover'
  },
  {
    index: 3,
    abbr: 'APR',
    name: 'April',
    holiday: 'Easter & Blossoms',
    grad: ['#6B539A', '#A882D6'],
    motif: 'blossom'
  },
  {
    index: 4,
    abbr: 'MAY',
    name: 'May',
    holiday: "Mother's Day & Blooms",
    grad: ['#B84F62', '#E88D72'],
    motif: 'tulips'
  },
  {
    index: 5,
    abbr: 'JUN',
    name: 'June',
    holiday: 'Summer Kickoff',
    grad: ['#16768C', '#38B3B8'],
    motif: 'sun'
  },
  {
    index: 6,
    abbr: 'JUL',
    name: 'July',
    holiday: '4th of July',
    grad: ['#1A2E5C', '#B83344'],
    motif: 'fireworks'
  },
  {
    index: 7,
    abbr: 'AUG',
    name: 'August',
    holiday: 'Late Summer Fun',
    grad: ['#C2711E', '#E8A838'],
    motif: 'waves'
  },
  {
    index: 8,
    abbr: 'SEP',
    name: 'September',
    holiday: 'Early Fall & Apples',
    grad: ['#8F3B24', '#C96F32'],
    motif: 'apples'
  },
  {
    index: 9,
    abbr: 'OCT',
    name: 'October',
    holiday: 'Halloween & Harvest',
    grad: ['#3C2454', '#C95D22'],
    motif: 'pumpkin'
  },
  {
    index: 10,
    abbr: 'NOV',
    name: 'November',
    holiday: 'Thanksgiving',
    grad: ['#6E2C23', '#B86928'],
    motif: 'leaves'
  },
  {
    index: 11,
    abbr: 'DEC',
    name: 'December',
    holiday: 'Christmas & Lights',
    grad: ['#143B2E', '#24664E'],
    motif: 'pine'
  }
];

export function renderMonthArtSvg(month) {
  const [c1, c2] = month.grad;
  const uid = `mgrad-${month.index}`;
  let shapes = '';

  switch (month.motif) {
    case 'snow':
      shapes = `
        <circle cx="245" cy="46" r="46" fill="#FFFFFF" opacity="0.1"/>
        <g stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity="0.32">
          <line x1="230" y1="30" x2="230" y2="74"/><line x1="208" y1="52" x2="252" y2="52"/>
          <line x1="215" y1="37" x2="245" y2="67"/><line x1="245" y1="37" x2="215" y2="67"/>
        </g>
        <circle cx="170" cy="36" r="5" fill="#FFFFFF" opacity="0.4"/>
        <circle cx="268" cy="112" r="4" fill="#FFFFFF" opacity="0.35"/>
        <circle cx="195" cy="118" r="6" fill="#FFFFFF" opacity="0.22"/>
      `;
      break;
    case 'hearts':
      shapes = `
        <path d="M236 92 C236 92 198 68 198 46 C198 33 209 24 221 24 C228 24 233 28 236 33 C239 28 244 24 251 24 C263 24 274 33 274 46 C274 68 236 92 236 92 Z" fill="#FFFFFF" opacity="0.22"/>
        <path d="M185 112 C185 112 167 100 167 89 C167 83 172 79 178 79 C181 79 184 81 185 83 C186 81 189 79 192 79 C198 79 203 83 203 89 C203 100 185 112 185 112 Z" fill="#FFFFFF" opacity="0.18"/>
      `;
      break;
    case 'clover':
      shapes = `
        <g fill="#FFFFFF" opacity="0.2">
          <circle cx="232" cy="44" r="16"/><circle cx="256" cy="44" r="16"/>
          <circle cx="232" cy="68" r="16"/><circle cx="256" cy="68" r="16"/>
          <path d="M244 74 Q244 98 258 112" stroke="#FFFFFF" stroke-width="5" fill="none" stroke-linecap="round"/>
        </g>
        <circle cx="182" cy="46" r="8" fill="#FFFFFF" opacity="0.16"/>
      `;
      break;
    case 'blossom':
      shapes = `
        <g fill="#FFFFFF" opacity="0.24">
          <circle cx="236" cy="42" r="14"/><circle cx="254" cy="54" r="14"/>
          <circle cx="246" cy="74" r="14"/><circle cx="226" cy="74" r="14"/>
          <circle cx="218" cy="54" r="14"/>
        </g>
        <circle cx="236" cy="58" r="9" fill="#FDE68A" opacity="0.55"/>
        <ellipse cx="184" cy="96" rx="14" ry="20" fill="#FFFFFF" opacity="0.16"/>
      `;
      break;
    case 'tulips':
      shapes = `
        <path d="M214 78 Q214 42 230 34 Q238 50 246 34 Q262 42 262 78 Z" fill="#FFFFFF" opacity="0.24"/>
        <line x1="238" y1="78" x2="238" y2="128" stroke="#FFFFFF" stroke-width="5" opacity="0.24" stroke-linecap="round"/>
        <circle cx="176" cy="40" r="18" fill="#FFE8A3" opacity="0.22"/>
      `;
      break;
    case 'sun':
      shapes = `
        <circle cx="244" cy="48" r="28" fill="#FFE699" opacity="0.4"/>
        <circle cx="244" cy="48" r="44" fill="#FFE699" opacity="0.14"/>
        <path d="M140 124 Q175 106 210 124 T280 124 L280 150 L140 150 Z" fill="#FFFFFF" opacity="0.16"/>
      `;
      break;
    case 'fireworks':
      shapes = `
        <g stroke="#FFE082" stroke-width="3" stroke-linecap="round" opacity="0.48">
          <line x1="236" y1="20" x2="236" y2="42"/><line x1="236" y1="66" x2="236" y2="88"/>
          <line x1="202" y1="54" x2="224" y2="54"/><line x1="248" y1="54" x2="270" y2="54"/>
          <line x1="212" y1="30" x2="227" y2="45"/><line x1="245" y1="63" x2="260" y2="78"/>
          <line x1="260" y1="30" x2="245" y2="45"/><line x1="227" y1="63" x2="212" y2="78"/>
        </g>
        <circle cx="182" cy="96" r="4" fill="#FFFFFF" opacity="0.45"/>
        <circle cx="198" cy="34" r="3" fill="#FFFFFF" opacity="0.4"/>
      `;
      break;
    case 'waves':
      shapes = `
        <circle cx="246" cy="42" r="30" fill="#FFF1B8" opacity="0.32"/>
        <path d="M120 110 Q165 92 210 110 T300 110 L300 150 L120 150 Z" fill="#FFFFFF" opacity="0.15"/>
        <path d="M120 128 Q165 112 210 128 T300 128 L300 150 L120 150 Z" fill="#FFFFFF" opacity="0.12"/>
      `;
      break;
    case 'apples':
      shapes = `
        <circle cx="228" cy="70" r="24" fill="#FFFFFF" opacity="0.22"/>
        <circle cx="250" cy="70" r="24" fill="#FFFFFF" opacity="0.22"/>
        <path d="M239 48 Q242 32 252 28" stroke="#FFFFFF" stroke-width="4" fill="none" opacity="0.35" stroke-linecap="round"/>
        <ellipse cx="256" cy="38" rx="11" ry="6" transform="rotate(-24 256 38)" fill="#FFFFFF" opacity="0.28"/>
      `;
      break;
    case 'pumpkin':
      shapes = `
        <circle cx="248" cy="34" r="20" fill="#FDE68A" opacity="0.32"/>
        <circle cx="256" cy="30" r="18" fill="${c1}" opacity="0.65"/>
        <ellipse cx="236" cy="88" rx="34" ry="26" fill="#FFFFFF" opacity="0.2"/>
        <ellipse cx="236" cy="88" rx="18" ry="26" fill="#FFFFFF" opacity="0.14"/>
        <rect x="232" y="54" width="8" height="12" rx="3" fill="#FFFFFF" opacity="0.3"/>
      `;
      break;
    case 'leaves':
      shapes = `
        <path d="M236 28 Q268 48 262 84 Q230 94 206 72 Q204 42 236 28 Z" fill="#FFFFFF" opacity="0.22"/>
        <line x1="236" y1="34" x2="220" y2="96" stroke="#FFFFFF" stroke-width="3" opacity="0.3" stroke-linecap="round"/>
        <circle cx="182" cy="48" r="12" fill="#FDE68A" opacity="0.18"/>
      `;
      break;
    case 'pine':
    default:
      shapes = `
        <path d="M236 26 L266 72 L250 72 L276 112 L196 112 L222 72 L206 72 Z" fill="#FFFFFF" opacity="0.24"/>
        <circle cx="236" cy="22" r="7" fill="#F6C26B" opacity="0.78"/>
        <circle cx="176" cy="44" r="4" fill="#FFFFFF" opacity="0.4"/>
        <circle cx="192" cy="86" r="3" fill="#FFFFFF" opacity="0.35"/>
        <circle cx="272" cy="46" r="4" fill="#F6C26B" opacity="0.5"/>
      `;
      break;
  }

  return `
    <svg viewBox="0 0 280 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="${uid}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${c1}"/>
          <stop offset="100%" stop-color="${c2}"/>
        </linearGradient>
      </defs>
      <rect width="280" height="150" fill="url(#${uid})"/>
      ${shapes}
    </svg>
  `;
}

export function createStarterItems() {
  return [
    {
      id: 'seed-dec-tree-lighting',
      month: 11,
      category: 'activity',
      title: 'Downtown Knoxville Tree Lighting',
      price: 'Free',
      summary: 'Bundle up with cocoa and walk Market Square & Krutch Park for the annual tree lighting, live music, and holiday lights.',
      website: 'https://www.knoxvilletn.gov/christmas',
      mapsUrl: 'https://maps.google.com/?q=Krutch+Park+Knoxville+TN',
      eventDate: '12-04',
      eventTime: '18:00',
      prepAheadNote: 'Park early in the Market Square garage and pack blankets + stroller lights.',
      checklist: [
        { id: 'c1', text: 'Warm hats & mittens for kids', done: false },
        { id: 'c2', text: 'Thermos of hot cocoa', done: false },
        { id: 'c3', text: 'Stroller blanket', done: false }
      ],
      coverFileId: null,
      pdfFileId: null,
      pdfFileName: '',
      completions: {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: 'seed-dec-gingerbread',
      month: 11,
      category: 'food',
      title: 'Soft Cut-Out Sugar Cookies',
      price: '$12',
      summary: 'Classic no-spread holiday sugar cookies for decorating together at the kitchen table. Attach your favorite recipe PDF right below!',
      website: '',
      mapsUrl: '',
      eventDate: '',
      eventTime: '',
      prepAheadNote: '',
      checklist: [
        { id: 'f1', text: 'Unsalted butter & sugar', done: false },
        { id: 'f2', text: 'All-purpose flour & baking powder', done: false },
        { id: 'f3', text: 'Vanilla & almond extract', done: false },
        { id: 'f4', text: 'Holiday sprinkles & icing tubes', done: false }
      ],
      coverFileId: null,
      pdfFileId: null,
      pdfFileName: '',
      completions: {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: 'seed-dec-ornament',
      month: 11,
      category: 'craft',
      title: 'Salt Dough Handprint Ornaments',
      price: '$5',
      summary: 'Annual keepsake handprint ornaments with the year written on the back so we can compare their tiny hands every Christmas.',
      website: '',
      mapsUrl: '',
      eventDate: '',
      eventTime: '',
      prepAheadNote: '',
      checklist: [
        { id: 'cr1', text: 'Flour, salt & warm water', done: false },
        { id: 'cr2', text: 'Acrylic paint & clear sealer', done: false },
        { id: 'cr3', text: 'Ribbon & gold paint pen for the year', done: false }
      ],
      coverFileId: null,
      pdfFileId: null,
      pdfFileName: '',
      completions: {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: 'seed-dec-pajamas',
      month: 11,
      category: 'tradition',
      title: 'Christmas Eve Matching Pajamas & Lights Drive',
      price: '$45',
      summary: 'Open one box on Christmas Eve with matching pajamas, pile into the car with holiday music, and drive through our favorite light displays.',
      website: '',
      mapsUrl: '',
      eventDate: '12-24',
      eventTime: '18:30',
      prepAheadNote: 'Order matching family pajamas in November before sizes sell out!',
      checklist: [
        { id: 't1', text: 'Order matching pajamas', done: false },
        { id: 't2', text: 'Wrap Christmas Eve box', done: false }
      ],
      coverFileId: null,
      pdfFileId: null,
      pdfFileName: '',
      completions: {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: 'seed-dec-photo',
      month: 11,
      category: 'photo',
      title: 'Tree Farm Family Mini-Session',
      price: '$150',
      summary: 'Golden-hour family photos among the evergreens for our annual holiday card.',
      website: '',
      mapsUrl: '',
      eventDate: '',
      eventTime: '',
      prepAheadNote: 'Book photographer by late October to lock in a weekend slot.',
      checklist: [
        { id: 'p1', text: 'Coordinate cream, forest & plaid outfits', done: false },
        { id: 'p2', text: 'Bring small snacks for smiles', done: false }
      ],
      coverFileId: null,
      pdfFileId: null,
      pdfFileName: '',
      completions: {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: 'seed-jan-cocoa',
      month: 0,
      category: 'tradition',
      title: 'New Year Cozy Pancake Breakfast',
      price: '$10',
      summary: 'Kick off the new year in pajamas with fun-shaped pancakes and talk about places we want to visit this year.',
      website: '',
      mapsUrl: '',
      eventDate: '01-01',
      eventTime: '09:00',
      prepAheadNote: 'Pick up berries and whipped cream during the last December grocery run.',
      checklist: [
        { id: 'j1', text: 'Pancake mix & maple syrup', done: false },
        { id: 'j2', text: 'Fresh strawberries & blueberries', done: false }
      ],
      coverFileId: null,
      pdfFileId: null,
      pdfFileName: '',
      completions: {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: 'seed-oct-pumpkin',
      month: 9,
      category: 'activity',
      title: 'Local Pumpkin Patch & Hayride',
      price: '$25',
      summary: 'Pick out pumpkins for the porch, do the hayride, and grab apple cider donuts before naptime.',
      website: '',
      mapsUrl: 'https://maps.google.com/?q=pumpkin+patch+near+Knoxville+TN',
      eventDate: '',
      eventTime: '',
      prepAheadNote: 'Check weekend ticket hours a week ahead.',
      checklist: [],
      coverFileId: null,
      pdfFileId: null,
      pdfFileName: '',
      completions: {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  ];
}
