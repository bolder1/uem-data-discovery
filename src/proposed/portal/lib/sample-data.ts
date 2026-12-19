import type {
  AppRequest,
  AuditEntry,
  CatalogApp,
  ManagedDevice,
  PortalConfig,
  PublishedVersion,
} from './types'

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString()

// Sample school: Greenwood High School. School admin = Priya; teacher = Sam; student = Alex.
export const ADMIN_NAME = 'Priya Nair'

export const SAMPLE_CATALOG: CatalogApp[] = [
  { id: 'classroom', name: 'Google Classroom', publisher: 'Google', category: 'Learning', version: '9.2', size: '96 MB', description: 'Assignments, class posts and feedback from your teachers.', icon: '🏫', tint: '#1E8E3E', platforms: ['macOS', 'iPadOS', 'iOS'], featured: true },
  { id: 'office', name: 'Microsoft 365 Education', publisher: 'Microsoft', category: 'Productivity', version: '16.92', size: '2.1 GB', description: 'Word, Excel, PowerPoint and OneNote with your school account.', icon: '📄', tint: '#D83B01', platforms: ['macOS', 'iPadOS', 'iOS'], featured: true },
  { id: 'zoom', name: 'Zoom Workplace', publisher: 'Zoom Video Communications', category: 'Communication', version: '6.3.1', size: '146 MB', description: 'Online lessons, parent meetings and office hours.', icon: '🎥', tint: '#0B5CFF', platforms: ['macOS', 'iPadOS', 'iOS'], featured: true },
  { id: 'geogebra', name: 'GeoGebra Classic', publisher: 'GeoGebra', category: 'Maths & Science', version: '6.0.8', size: '140 MB', description: 'Graphing, geometry and algebra for maths lessons.', icon: '📐', tint: '#666699', platforms: ['macOS', 'iPadOS', 'iOS'] },
  { id: 'swift', name: 'Swift Playgrounds', publisher: 'Apple', category: 'Coding', version: '4.5', size: '520 MB', description: 'Learn to code with interactive puzzles and lessons.', icon: '🐦', tint: '#F05138', platforms: ['macOS', 'iPadOS'] },
  { id: 'scratch', name: 'Scratch', publisher: 'MIT Media Lab', category: 'Coding', version: '3.29', size: '180 MB', description: 'Make stories, games and animations with code blocks.', icon: '🐱', tint: '#F7A428', platforms: ['macOS'], audience: ['student'] },
  { id: 'garageband', name: 'GarageBand', publisher: 'Apple', category: 'Music & Arts', version: '10.4', size: '1.7 GB', description: 'Record, mix and compose for music class.', icon: '🎸', tint: '#E0452B', platforms: ['macOS', 'iPadOS', 'iOS'] },
  { id: 'canva', name: 'Canva for Education', publisher: 'Canva', category: 'Music & Arts', version: '1.98', size: '210 MB', description: 'Posters, presentations and project work.', icon: '🎨', tint: '#7D2AE8', platforms: ['macOS', 'iPadOS', 'iOS'], featured: true },
  { id: 'duolingo', name: 'Duolingo', publisher: 'Duolingo', category: 'Languages', version: '7.3', size: '120 MB', description: 'Daily language practice for French and Spanish classes.', icon: '🦉', tint: '#58CC02', platforms: ['macOS', 'iPadOS', 'iOS'] },
  { id: 'apple-classroom', name: 'Apple Classroom', publisher: 'Apple', category: 'Teaching tools', version: '3.5', size: '45 MB', description: 'See students’ screens, open apps for the class and share work.', icon: '', tint: '#000000', platforms: ['macOS', 'iPadOS'], featured: true, audience: ['teacher'] },
  { id: 'chrome', name: 'Google Chrome', publisher: 'Google', category: 'Browsers', version: '131.0', size: '240 MB', description: 'Managed browser with the school’s safe-browsing settings.', icon: '🌐', tint: '#1A73E8', platforms: ['macOS', 'iPadOS', 'iOS'] },
  { id: 'firefox', name: 'Firefox', publisher: 'Mozilla', category: 'Browsers', version: '133.0', size: '230 MB', description: 'Private, managed browsing with the school’s filters.', icon: '', tint: '#FF7139', platforms: ['macOS', 'iPadOS', 'iOS'] },
  { id: 'safari', name: 'Safari', publisher: 'Apple', category: 'Browsers', version: '18.2', size: 'Built in', description: 'Apple’s browser with your school bookmarks and filters.', icon: '', tint: '#006CFF', platforms: ['macOS', 'iPadOS', 'iOS'] },
  { id: 'replit', name: 'Replit', publisher: 'Replit', category: 'Coding', version: '3.1', size: '95 MB', description: 'Write and run Python and web projects in class.', icon: '', tint: '#F26207', platforms: ['macOS', 'iPadOS'] },
  { id: 'arduino', name: 'Arduino IDE', publisher: 'Arduino', category: 'Coding', version: '2.3', size: '410 MB', description: 'Program the Arduino kits used in electronics lessons.', icon: '', tint: '#00878F', platforms: ['macOS'] },
  { id: 'tinkercad', name: 'Tinkercad', publisher: 'Autodesk', category: 'Coding', version: '1.6', size: '60 MB', description: '3D design and circuits for design and technology.', icon: '', tint: '#1477D1', platforms: ['macOS', 'iPadOS'] },
  { id: 'meet', name: 'Google Meet', publisher: 'Google', category: 'Communication', version: '2024.12', size: '88 MB', description: 'Video calls for group work and remote lessons.', icon: '', tint: '#00897B', platforms: ['macOS', 'iPadOS', 'iOS'] },
  { id: 'loom', name: 'Loom', publisher: 'Atlassian', category: 'Communication', version: '0.250', size: '130 MB', description: 'Record quick screen videos to explain your work.', icon: '', tint: '#625DF5', platforms: ['macOS', 'iPadOS'] },
  { id: 'translate', name: 'Google Translate', publisher: 'Google', category: 'Languages', version: '8.10', size: '70 MB', description: 'Translate text, speech and photos in over 100 languages.', icon: '', tint: '#4285F4', platforms: ['macOS', 'iPadOS', 'iOS'] },
  { id: 'deepl', name: 'DeepL', publisher: 'DeepL', category: 'Languages', version: '24.11', size: '160 MB', description: 'Natural translations for essays and reading.', icon: '', tint: '#0F2B46', platforms: ['macOS', 'iPadOS', 'iOS'] },
  { id: 'quizlet', name: 'Quizlet', publisher: 'Quizlet', category: 'Languages', version: '8.4', size: '90 MB', description: 'Flashcards and practice tests for vocabulary.', icon: '', tint: '#4255FF', platforms: ['macOS', 'iPadOS', 'iOS'] },
  { id: 'khan', name: 'Khan Academy', publisher: 'Khan Academy', category: 'Learning', version: '8.6', size: '110 MB', description: 'Free lessons and practice in maths, science and more.', icon: '', tint: '#14BF96', platforms: ['macOS', 'iPadOS', 'iOS'], featured: true },
  { id: 'kahoot', name: 'Kahoot!', publisher: 'Kahoot!', category: 'Learning', version: '5.9', size: '150 MB', description: 'Play class quizzes live or as homework challenges.', icon: '', tint: '#46178F', platforms: ['macOS', 'iPadOS', 'iOS'] },
  { id: 'desmos', name: 'Desmos Graphing', publisher: 'Desmos', category: 'Maths & Science', version: '8.1', size: '45 MB', description: 'Graph functions, plot data and explore sliders.', icon: '', tint: '#127A3E', platforms: ['macOS', 'iPadOS', 'iOS'] },
  { id: 'wolfram', name: 'Wolfram Alpha', publisher: 'Wolfram Research', category: 'Maths & Science', version: '2.1', size: '60 MB', description: 'Step-by-step answers in maths, physics and chemistry.', icon: '', tint: '#DD1100', platforms: ['macOS', 'iPadOS', 'iOS'] },
  { id: 'audacity', name: 'Audacity', publisher: 'Audacity Team', category: 'Music & Arts', version: '3.7', size: '90 MB', description: 'Record and edit audio for podcasts and music projects.', icon: '', tint: '#0000CC', platforms: ['macOS'] },
  { id: 'krita', name: 'Krita', publisher: 'Krita Foundation', category: 'Music & Arts', version: '5.2', size: '380 MB', description: 'Digital painting and illustration for art class.', icon: '', tint: '#3BABFF', platforms: ['macOS'] },
  { id: 'drive', name: 'Google Drive', publisher: 'Google', category: 'Productivity', version: '4.2', size: '180 MB', description: 'Your school files, synced and shared with your class.', icon: '', tint: '#4285F4', platforms: ['macOS', 'iPadOS', 'iOS'] },
  { id: 'notion', name: 'Notion', publisher: 'Notion Labs', category: 'Productivity', version: '4.5', size: '240 MB', description: 'Notes, plans and revision timetables in one place.', icon: '', tint: '#000000', platforms: ['macOS', 'iPadOS', 'iOS'] },
  { id: 'trello', name: 'Trello', publisher: 'Atlassian', category: 'Productivity', version: '2024.18', size: '75 MB', description: 'Boards to plan group projects and coursework.', icon: '', tint: '#0052CC', platforms: ['macOS', 'iPadOS', 'iOS'] },
  { id: 'padlet', name: 'Padlet', publisher: 'Padlet', category: 'Teaching tools', version: '220', size: '50 MB', description: 'Class boards for ideas, exit tickets and displays.', icon: '', tint: '#FF4081', platforms: ['macOS', 'iPadOS', 'iOS'], audience: ['teacher'] },
  { id: 'miro', name: 'Miro', publisher: 'Miro', category: 'Teaching tools', version: '0.9', size: '170 MB', description: 'Online whiteboard for lessons and planning.', icon: '', tint: '#050038', platforms: ['macOS', 'iPadOS'], audience: ['teacher'] },
]

/**
 * Apps a user can ask for. Everything in the catalog, plus apps the school is able to approve.
 * Requests are limited to this list for now; free-typed app names come later.
 */
export interface LibraryApp { name: string; publisher: string; category: string }
export const APP_LIBRARY: LibraryApp[] = [
  ...SAMPLE_CATALOG.map(({ name, publisher, category }) => ({ name, publisher, category })),
  { name: 'Explain Everything', publisher: 'Explain Everything', category: 'Learning' },
  { name: 'Blender', publisher: 'Blender Foundation', category: 'Music & Arts' },
  { name: 'Anki', publisher: 'Ankitects', category: 'Languages' },
  { name: 'Notability', publisher: 'Ginger Labs', category: 'Productivity' },
  { name: 'Minecraft Education', publisher: 'Mojang Studios', category: 'Coding' },
  { name: 'Logger Pro', publisher: 'Vernier', category: 'Maths & Science' },
  { name: 'Discord', publisher: 'Discord', category: 'Communication' },
  { name: 'Figma', publisher: 'Figma', category: 'Music & Arts' },
  { name: 'Postman', publisher: 'Postman', category: 'Coding' },
  { name: 'GoodNotes', publisher: 'GoodNotes', category: 'Productivity' },
  { name: 'iMovie', publisher: 'Apple', category: 'Music & Arts' },
  { name: 'Keynote', publisher: 'Apple', category: 'Productivity' },
  { name: 'Procreate', publisher: 'Savage Interactive', category: 'Music & Arts' },
  { name: 'Photomath', publisher: 'Google', category: 'Maths & Science' },
  { name: 'Microsoft Teams', publisher: 'Microsoft', category: 'Communication' },
]

export const DEFAULT_CONFIG: PortalConfig = {
  layout: 'single',
  sections: {
    catalog: { teacher: true, student: true },
    requests: { teacher: true, student: true },
    bookmarks: { teacher: true, student: true },
    notifications: { teacher: true, student: true },
    chat: { teacher: true, student: true },
    files: { teacher: true, student: true },
    cast: { teacher: true, student: true },
  },
  branding: {
    logo: null,
    heading: 'Everything you need for school',
    subheading: 'Install approved apps, ask for new ones and find school resources.',
    portalName: 'Greenwood Self Service',
    accent: '#2563EB',
  },
  catalog: SAMPLE_CATALOG,
  form: {
    id: 'form-default',
    name: 'App request',
    description: 'Tell the school admin which app you need and what it’s for. Requests are usually reviewed within one school day.',
    fields: [
      { id: 'f-reason', label: 'Why do you need it?', type: 'textarea', required: true, placeholder: 'e.g. Year 10 science project on climate data', helpText: 'A sentence or two helps the school admin decide quickly.' },
    ],
  },
  bookmarks: [
    { id: 'b1', name: 'Timetable', url: 'https://timetable.greenwood.example', description: 'Your lessons this week', group: 'Learning', icon: 'calendar' },
    { id: 'b2', name: 'Homework', url: 'https://homework.greenwood.example', description: 'Tasks and due dates', group: 'Learning', icon: 'homework', audience: ['student'] },
    { id: 'b3', name: 'School library', url: 'https://library.greenwood.example', description: 'Search and borrow books', group: 'Learning', icon: 'library' },
    { id: 'b7', name: 'Gradebook', url: 'https://grades.greenwood.example', description: 'Marks and reports', group: 'Learning', icon: 'learning', audience: ['teacher'] },
    { id: 'b8', name: 'Staff notices', url: 'https://staff.greenwood.example', description: 'Staff room updates', group: 'School', icon: 'people', audience: ['teacher'] },
    { id: 'b4', name: 'School calendar', url: 'https://calendar.greenwood.example', description: 'Term dates and events', group: 'School', icon: 'events' },
    { id: 'b5', name: 'Lunch menu', url: 'https://greenwood.example/lunch', description: 'This week’s meals', group: 'School', icon: 'lunch' },
    { id: 'b6', name: 'Get IT help', url: 'https://help.greenwood.example', description: 'Report a problem with your device', group: 'Support', icon: 'help' },
  ],
}

export const INITIAL_VERSION: PublishedVersion = {
  version: 3,
  publishedAt: hoursAgo(26),
  publishedBy: ADMIN_NAME,
  config: DEFAULT_CONFIG,
  note: 'Added the IT help bookmark',
}

export const SAMPLE_DEVICES: ManagedDevice[] = [
  { id: 'd-mac-1', name: 'Alex’s MacBook Air', model: 'MacBook Air 13″ (M2)', platform: 'macOS', osVersion: '15.2', user: 'Alex Morgan', userEmail: 'alex.morgan@greenwood.example', audience: 'student', group: 'Students · Year 10', syncedVersion: 3, lastSync: hoursAgo(2), online: true },
  { id: 'd-mac-2', name: 'Sam’s MacBook Pro', model: 'MacBook Pro 14″ (M3)', platform: 'macOS', osVersion: '15.1', user: 'Sam Lee', userEmail: 'sam.lee@greenwood.example', audience: 'teacher', group: 'Teachers · Science', syncedVersion: 3, lastSync: hoursAgo(5), online: true },
  { id: 'd-mac-3', name: 'Computer Lab iMac 04', model: 'iMac 24″ (M3)', platform: 'macOS', osVersion: '14.7', user: 'Lab (shared)', userEmail: 'lab@greenwood.example', audience: 'student', group: 'Shared · Computer lab', syncedVersion: 2, lastSync: hoursAgo(50), online: false },
  { id: 'd-mac-4', name: 'Maya’s MacBook Air', model: 'MacBook Air 13″ (M3)', platform: 'macOS', osVersion: '15.2', user: 'Maya Fernandes', userEmail: 'maya.f@greenwood.example', audience: 'student', group: 'Students · Year 11', syncedVersion: 3, lastSync: hoursAgo(1), online: true },
  { id: 'd-ipad-2', name: 'Alex’s iPad', model: 'iPad Air 11″ (M2)', platform: 'iPadOS', osVersion: '18.2', user: 'Alex Morgan', userEmail: 'alex.morgan@greenwood.example', audience: 'student', group: 'Students · Year 10', syncedVersion: 3, lastSync: hoursAgo(2), online: true },
  { id: 'd-ipad-3', name: 'Sam’s iPad', model: 'iPad Pro 11″ (M4)', platform: 'iPadOS', osVersion: '18.2', user: 'Sam Lee', userEmail: 'sam.lee@greenwood.example', audience: 'teacher', group: 'Teachers · Science', syncedVersion: 3, lastSync: hoursAgo(6), online: true },
  { id: 'd-iphone-3', name: 'Alex’s iPhone', model: 'iPhone 13', platform: 'iOS', osVersion: '18.1', user: 'Alex Morgan', userEmail: 'alex.morgan@greenwood.example', audience: 'student', group: 'Students · Year 10', syncedVersion: 3, lastSync: hoursAgo(3), online: true },
  { id: 'd-ipad-1', name: 'Class iPad 07', model: 'iPad (10th gen)', platform: 'iPadOS', osVersion: '18.2', user: 'Riya Shah', userEmail: 'riya.shah@greenwood.example', audience: 'student', group: 'Students · Year 7', syncedVersion: 3, lastSync: hoursAgo(3), online: true },
  { id: 'd-iphone-1', name: 'Sam’s iPhone', model: 'iPhone 15', platform: 'iOS', osVersion: '18.2', user: 'Sam Lee', userEmail: 'sam.lee@greenwood.example', audience: 'teacher', group: 'Teachers · Science', syncedVersion: 3, lastSync: hoursAgo(4), online: true },
  { id: 'd-iphone-2', name: 'Office iPhone', model: 'iPhone 14', platform: 'iOS', osVersion: '17.6', user: 'School office', userEmail: 'office@greenwood.example', audience: 'teacher', group: 'Staff · Office', syncedVersion: 2, lastSync: hoursAgo(72), online: false },
]

export const SAMPLE_REQUESTS: AppRequest[] = [
  {
    id: 'r-1046', appName: 'Explain Everything', inCatalog: false, deviceId: 'd-ipad-3', status: 'pending', createdAt: hoursAgo(0.5),
    answers: { 'f-reason': 'Recording short lesson videos for students who miss class.' },
    fieldsSnapshot: DEFAULT_CONFIG.form.fields,
  },
  {
    id: 'r-1045', appName: 'Blender', inCatalog: false, deviceId: 'd-mac-4', status: 'pending', createdAt: hoursAgo(1.5),
    answers: { 'f-reason': '3D modelling for my GCSE design project.' },
    fieldsSnapshot: DEFAULT_CONFIG.form.fields,
  },
  {
    id: 'r-1044', appName: 'Anki', inCatalog: false, deviceId: 'd-ipad-1', status: 'pending', createdAt: hoursAgo(5),
    answers: { 'f-reason': 'Practising Spanish vocabulary between lessons.' },
    fieldsSnapshot: DEFAULT_CONFIG.form.fields,
  },
  {
    id: 'r-1043', appName: 'Notability', inCatalog: false, deviceId: 'd-iphone-3', status: 'pending', createdAt: hoursAgo(20),
    answers: { 'f-reason': 'Taking handwritten notes and recording revision audio.' },
    fieldsSnapshot: DEFAULT_CONFIG.form.fields,
  },
  {
    id: 'r-1042', appName: 'Minecraft Education', inCatalog: false, deviceId: 'd-mac-1', status: 'pending', createdAt: hoursAgo(3),
    answers: { 'f-reason': 'Building a model of a medieval castle for history.' },
    fieldsSnapshot: DEFAULT_CONFIG.form.fields,
  },
  {
    id: 'r-1041', appName: 'Logger Pro', inCatalog: false, deviceId: 'd-mac-2', status: 'pending', createdAt: hoursAgo(9),
    answers: { 'f-reason': 'Recording sensor data in Year 11 physics practicals.' },
    fieldsSnapshot: DEFAULT_CONFIG.form.fields,
  },
  {
    id: 'r-1040', appName: 'Procreate', inCatalog: false, deviceId: 'd-ipad-2', status: 'pending', createdAt: hoursAgo(2),
    answers: { 'f-reason': 'Drawing for my art portfolio.' },
    fieldsSnapshot: DEFAULT_CONFIG.form.fields,
  },
  {
    id: 'r-1038', appName: 'Quizlet', inCatalog: false, deviceId: 'd-ipad-2', status: 'approved', createdAt: hoursAgo(50), decidedAt: hoursAgo(44), adminNote: 'Approved. It installs at your next sync.',
    answers: { 'f-reason': 'Flashcards for science revision.' },
    fieldsSnapshot: DEFAULT_CONFIG.form.fields,
  },
  {
    id: 'r-1039', appName: 'GeoGebra Classic', inCatalog: true, deviceId: 'd-ipad-1', status: 'approved', createdAt: hoursAgo(40), decidedAt: hoursAgo(30), adminNote: 'Approved. It installs at your next sync.',
    answers: { 'f-reason': 'Graphing homework.' },
    fieldsSnapshot: DEFAULT_CONFIG.form.fields,
  },
  {
    id: 'r-1036', appName: 'Discord', inCatalog: false, deviceId: 'd-mac-4', status: 'denied', createdAt: hoursAgo(80), decidedAt: hoursAgo(76), adminNote: 'Chat apps outside school accounts aren’t allowed on school devices. Use Google Classroom for group work.',
    answers: { 'f-reason': 'Group chat for our project team.' },
    fieldsSnapshot: DEFAULT_CONFIG.form.fields,
  },
]

export const SAMPLE_AUDIT: AuditEntry[] = [
  { id: 'a3', at: hoursAgo(26), who: ADMIN_NAME, action: 'Published version 3: Added the IT help bookmark' },
  { id: 'a2', at: hoursAgo(30), who: ADMIN_NAME, action: 'Approved request r-1039 (GeoGebra Classic)' },
  { id: 'a1', at: hoursAgo(76), who: ADMIN_NAME, action: 'Denied request r-1036 (Discord)' },
]
