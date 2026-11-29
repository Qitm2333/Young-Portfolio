/** Frozen design-study values from the international edition at 08195d9.
 * They document Young 24 rather than following future site theme changes.
 */
export const YOUNG24_ARCHIVE = {
  sourceCommit: '08195d9',
  captured: '2026-11-29',
  firstCommit: { id: 'f4921a8', date: '2025-12-15' },
  colors: [
    { name: 'Paper', value: '#f8f7f4', role: 'A quiet surface for different kinds of work.' },
    { name: 'Ink', value: '#0a0a0a', role: 'Type, structure, and the primary action.' },
    { name: 'Secondary', value: '#4a4a4a', role: 'Supporting information.' },
    { name: 'Accent', value: '#e63946', role: 'Small marks and active feedback.' },
  ],
  layout: { homeColumns: 12, identity: 8, work: 4, desktopRail: 56, workSidebar: 176, mobileBreakpoint: 768 },
  type: { displayWeight: 900, displayLeading: 0.85, mobileDisplay: '18vw', desktopDisplay: '12vw' },
  navigation: ['Home', 'Work', 'Blog', 'About', 'Contact'],
  groups: ['Motion', 'UI/UX', 'Graphic', 'Dev', 'Photo'],
  copy: {
    overview: { label: 'PERSONAL WEBSITE / FIRST EDITION', line: 'A place for the work.', footer: 'GRID · TYPE · INTERFACE', note: 'International style / Archive' },
    structure: {
      label: '01 / INFORMATION ARCHITECTURE', title: 'Find a direction. Open a project.',
      intro: 'Five destinations keep the site legible. Work adds a second level for browsing; each project opens into a sequence of content.',
      steps: ['Choose a destination', 'Browse the work', 'Read the project'],
      project: 'PROJECT', blocks: ['Introduction', 'Role & links', 'Images / video', 'Process & notes'],
      note: 'This diagram documents the retained edition’s navigation. Discipline names remain familiar as the underlying library moves to shared tags.',
    },
    grid: {
      label: '02 / LAYOUT & RESPONSIVE BEHAVIOR', title: 'One order, two ways to read.',
      intro: 'Desktop separates navigation, identity, and featured work. On mobile, the page title and bottom tabs stay visible while the large feature image steps aside.',
      desktop: 'DESKTOP / HOME', mobile: 'MOBILE / HOME', identity: 'Identity', feature: 'Selected work',
      desktopNote: 'At large widths, Home uses an 8 / 4 split on a 12-column grid. Work adds a 176px browsing column beside the 56px navigation rail.',
      mobileNote: 'Below 768px, navigation moves to the bottom. The project image is hidden on Home; identity and the route into Work remain.',
    },
    foundations: {
      label: '03 / VISUAL FOUNDATIONS', title: 'Let scale establish the hierarchy.',
      typeLabel: 'DISPLAY / INTER · 900', line: 'Less noise.\nMore work.',
      body: 'A strong heading provides the entry point. Supporting copy slows the pace; small monospaced labels organize metadata without competing with the work.',
      sampleLabel: 'BODY / READING SAMPLE',
      note: 'The live Home title uses 18vw on mobile and 12vw on desktop, with a 0.85 line height. This specimen limits its display size to fit the case-study canvas.',
      stateTitle: 'FEEDBACK / STATIC STUDIES', stateLabels: ['Default', 'Current', 'Hover'],
      stateNote: 'In the desktop rail, a solid block marks the current destination; hover strengthens the icon contrast on a faint ink background. Red is reserved for stronger actions such as the featured-work link. Labels below clarify these static diagrams.',
    },
  },
} as const;
