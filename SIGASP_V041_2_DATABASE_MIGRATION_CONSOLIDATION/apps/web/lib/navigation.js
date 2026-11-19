export const sigaspNavigation = { label: 'SIGASP', icon: 'Dashboard', description: 'Achats, stocks, finance et audit.', children: [
  { label: 'Vue d’ensemble', href: '/sigasp', icon: 'Dashboard' },
  { label: 'Demandes d’achat', href: '/sigasp/achats/demandes', icon: 'Description' },
  { label: 'Commandes', href: '/sigasp/achats/commandes', icon: 'ShoppingCart' },
  { label: 'Stocks', href: '/sigasp/stocks', icon: 'TableChart' },
  { label: 'Réceptions', href: '/sigasp/stocks/receptions', icon: 'ReceiptLong' },
  { label: 'Inventaire', href: '/sigasp/stocks/inventaire', icon: 'History' },
  { label: 'Valorisation', href: '/sigasp/stocks/cump', icon: 'BarChart' },
  { label: 'Finance & comptabilité', href: '/sigasp/finance', icon: 'AccountBalance' },
  { label: 'Audit & traçabilité', href: '/sigasp/audit', icon: 'History' },
]};

export const navigation = [
  sigaspNavigation,
  { label: 'Dashboard', icon: 'BarChart', description: 'Vue d’ensemble et indicateurs.', children: [
    { label: 'Version 1', href: '/dashboard/v1', icon: 'AccessTime' },
    { label: 'Version 2', href: '/dashboard/v2', icon: 'History' },
    { label: 'Version 3', href: '/dashboard/v3', icon: 'Timeline' },
    { label: 'Version 4', href: '/dashboard/v4', icon: 'Schedule' },
  ]},
  { label: 'UI kits', icon: 'AutoAwesomeMosaic', description: 'Composants visuels réutilisables.', children: [
    { label: 'Alerts', href: '/uikits/alerts', icon: 'Notifications' },
    { label: 'Accordions', href: '/uikits/accordions', icon: 'ViewDay' },
    { label: 'Badges', href: '/uikits/badges', icon: 'Sell' },
    { label: 'Buttons', href: '/uikits/buttons', icon: 'SmartButton' },
    { label: 'Buttons loading', href: '/uikits/buttons-loading', icon: 'Sync' },
    { label: 'Cards', href: '/uikits/cards', icon: 'Badge' },
    { label: 'Cards ecommerce', href: '/uikits/cards-ecommerce', icon: 'ShoppingCart' },
    { label: 'Cards metrics', href: '/uikits/cards-metrics', icon: 'Insights' },
    { label: 'Cards widget', href: '/uikits/cards-widget', icon: 'DashboardCustomize' },
    { label: 'Loaders', href: '/uikits/loaders', icon: 'ProgressActivity' },
    { label: 'Modals', href: '/uikits/modals', icon: 'OpenInNew' },
    { label: 'Popover', href: '/uikits/popover', icon: 'WaterDrop' },
    { label: 'Rating', href: '/uikits/rating', icon: 'Star' },
  ]},
  { label: 'Apps', icon: 'Apps', description: 'Applications métier.', children: [
    { label: 'Finance & comptabilité', href: '/finance', icon: 'AccountBalance' },
    { label: 'Invoice Builder', href: '/invoice', icon: 'ReceiptLong' },
    { label: 'Inbox', href: '/inbox', icon: 'MailOutline' },
    { label: 'Chat', href: '/chat', icon: 'ChatBubbleOutline' },
    { label: 'Calendar', href: '/calendar', icon: 'CalendarMonth' },
  ]},
  { label: 'Forms', icon: 'Description', description: 'Formulaires et workflows.', children: [
    { label: 'Basic components', href: '/forms/basic', icon: 'EditNote' },
    { label: 'Form layouts', href: '/forms/layouts', icon: 'ViewQuilt' },
    { label: 'Input groups', href: '/forms/input-groups', icon: 'Input' },
    { label: 'Wizard', href: '/forms/wizard', icon: 'LinearScale' },
    { label: 'Tag Input', href: '/forms/tags', icon: 'LocalOffer' },
  ]},
  { label: 'Data Tables', icon: 'TableChart', description: 'Données tabulaires.', children: [
    { label: 'Tables', href: '/tables', icon: 'TableRows' },
    { label: 'List', href: '/tables/list', icon: 'TableRows' },
    { label: 'Fullscreen', href: '/tables/full', icon: 'Fullscreen' },
    { label: 'Paging', href: '/tables/paging', icon: 'KeyboardDoubleArrowRight' },
    { label: 'Filter', href: '/tables/filter', icon: 'FilterAlt' },
  ]},
  { label: 'Sessions', icon: 'ManageAccounts', description: 'Authentification et sessions.', children: [
    { label: 'Sign in', href: '/sessions/signin', icon: 'Login' },
    { label: 'Sign up', href: '/sessions/signup', icon: 'PersonAdd' },
    { label: 'Forgot', href: '/sessions/forgot', icon: 'PersonSearch' },
  ]},
  { label: 'Pages', icon: 'Web', description: 'Pages administratives.', children: [
    { label: 'User Profile', href: '/pages/profile', icon: 'Person' },
  ]},
  { label: 'Icons', icon: 'Palette', href: '/icons' },
  { label: 'Others', icon: 'MoreHoriz', description: 'Pages système.', children: [
    { label: 'Not found', href: '/others/404', icon: 'ErrorOutline' },
  ]},
];
