import {
  Home, BarChart3, FileText, Plus, FolderOpen, Tag, Code, Map as MapIcon, LayoutTemplate, Layers,
  BookOpen, Image, ListTodo, BookMarked, Network, CalendarDays, Rss, Users2, Database,
  Timer, Kanban, FileCode, GitBranch, Mic, GraduationCap, Flame, Repeat, Keyboard,
  CheckSquare, KeyRound, Send, Sparkles, Wrench, Zap, Star, CalendarCheck, Download,
  Settings as SettingsIcon, type LucideIcon,
} from 'lucide-react';

/**
 * Single source of truth for the sidebar.
 *
 * The sidebar used to be a hard-coded array of 46 links, which is why the app
 * felt like a list of features rather than a product. Every entry now carries
 * a group and a default visibility, and the user can hide, show and reorder
 * any of them (see store/navStore.ts + components/layout/SidebarCustomizer).
 */
export type NavGroup = 'core' | 'content' | 'learn' | 'productivity' | 'tools' | 'advanced';

export interface NavItemDef {
  id: string;
  path: string;
  icon: LucideIcon;
  ar: string;
  en: string;
  group: NavGroup;
  /** Items shown out of the box; everything else stays one toggle away. */
  defaultVisible: boolean;
}

export const NAV_GROUPS: { id: NavGroup; ar: string; en: string }[] = [
  { id: 'core', ar: 'الرئيسية', en: 'Main' },
  { id: 'content', ar: 'المحتوى', en: 'Content' },
  { id: 'learn', ar: 'التعلّم', en: 'Learning' },
  { id: 'productivity', ar: 'الإنتاجية', en: 'Productivity' },
  { id: 'tools', ar: 'الأدوات', en: 'Tools' },
  { id: 'advanced', ar: 'متقدم', en: 'Advanced' },
];

export const NAV_ITEMS: NavItemDef[] = [
  // Core
  { id: 'home', path: '/', icon: Home, ar: 'الرئيسية', en: 'Home', group: 'core', defaultVisible: true },
  { id: 'dashboard', path: '/dashboard', icon: BarChart3, ar: 'لوحة التحكم', en: 'Dashboard', group: 'core', defaultVisible: true },
  { id: 'posts', path: '/posts', icon: FileText, ar: 'المواضيع', en: 'Posts', group: 'core', defaultVisible: true },
  { id: 'posts-new', path: '/posts/new', icon: Plus, ar: 'موضوع جديد', en: 'New post', group: 'core', defaultVisible: true },

  // Content
  { id: 'reports', path: '/reports', icon: FileText, ar: 'التقارير', en: 'Reports', group: 'content', defaultVisible: true },
  { id: 'gallery', path: '/gallery', icon: Image, ar: 'المعرض', en: 'Gallery', group: 'content', defaultVisible: true },
  { id: 'page-builder', path: '/page-builder', icon: LayoutTemplate, ar: 'منشئ الصفحات', en: 'Page builder', group: 'content', defaultVisible: false },
  { id: 'categories', path: '/categories', icon: FolderOpen, ar: 'التصنيفات', en: 'Categories', group: 'content', defaultVisible: false },
  { id: 'tags', path: '/tags', icon: Tag, ar: 'الوسوم', en: 'Tags', group: 'content', defaultVisible: false },
  { id: 'languages', path: '/languages', icon: Code, ar: 'لغات البرمجة', en: 'Languages', group: 'content', defaultVisible: false },
  { id: 'collections', path: '/collections', icon: BookOpen, ar: 'المجموعات', en: 'Collections', group: 'content', defaultVisible: false },
  { id: 'favorites', path: '/favorites', icon: Star, ar: 'المفضلة', en: 'Favorites', group: 'content', defaultVisible: true },
  { id: 'templates', path: '/templates', icon: LayoutTemplate, ar: 'معرض القوالب', en: 'Templates', group: 'content', defaultVisible: false },
  { id: 'calendar', path: '/calendar', icon: CalendarDays, ar: 'تقويم المحتوى', en: 'Content calendar', group: 'content', defaultVisible: false },

  // Learning
  { id: 'roadmap', path: '/roadmap', icon: MapIcon, ar: 'خريطة الطريق', en: 'Roadmap', group: 'learn', defaultVisible: true },
  { id: 'flashcards', path: '/flashcards', icon: GraduationCap, ar: 'البطاقات التعليمية', en: 'Flashcards', group: 'learn', defaultVisible: true },
  { id: 'graph', path: '/graph', icon: Network, ar: 'خريطة المعرفة', en: 'Knowledge graph', group: 'learn', defaultVisible: false },
  { id: 'citations', path: '/citations', icon: BookMarked, ar: 'المراجع', en: 'Citations', group: 'learn', defaultVisible: false },
  { id: 'semantic-search', path: '/semantic-search', icon: Sparkles, ar: 'البحث الدلالي', en: 'Semantic search', group: 'learn', defaultVisible: false },

  // Productivity
  { id: 'todo', path: '/todo', icon: ListTodo, ar: 'المهام', en: 'Todo', group: 'productivity', defaultVisible: true },
  { id: 'kanban', path: '/kanban', icon: Kanban, ar: 'كانبان', en: 'Kanban', group: 'productivity', defaultVisible: true },
  { id: 'focus', path: '/focus', icon: Timer, ar: 'مؤقّت التركيز', en: 'Focus timer', group: 'productivity', defaultVisible: false },
  { id: 'pomodoro', path: '/pomodoro', icon: Timer, ar: 'بومودورو', en: 'Pomodoro', group: 'productivity', defaultVisible: false },
  { id: 'workshop', path: '/workshop', icon: Zap, ar: 'ورشة الإنتاجية', en: 'Workshop', group: 'productivity', defaultVisible: false },
  { id: 'tasks', path: '/tasks', icon: CheckSquare, ar: 'المهام المتقدمة', en: 'Advanced tasks', group: 'productivity', defaultVisible: false },
  { id: 'habits', path: '/habits', icon: Flame, ar: 'متتبع العادات', en: 'Habits', group: 'productivity', defaultVisible: false },
  { id: 'weekly-review', path: '/weekly-review', icon: CalendarCheck, ar: 'مراجعة الأسبوع', en: 'Weekly review', group: 'productivity', defaultVisible: false },
  { id: 'unified-calendar', path: '/unified-calendar', icon: CalendarDays, ar: 'التقويم الموحّد', en: 'Unified calendar', group: 'productivity', defaultVisible: false },

  // Tools
  { id: 'snippets', path: '/snippets', icon: Layers, ar: 'مكتبة الأكواد', en: 'Snippets', group: 'tools', defaultVisible: true },
  { id: 'library', path: '/library', icon: Users2, ar: 'المكتبة المشتركة', en: 'Shared library', group: 'tools', defaultVisible: false },
  { id: 'playground', path: '/playground', icon: Code, ar: 'ملعب الكود', en: 'Playground', group: 'tools', defaultVisible: false },
  { id: 'markdown', path: '/markdown', icon: FileCode, ar: 'محرر Markdown', en: 'Markdown editor', group: 'tools', defaultVisible: false },
  { id: 'mindmap', path: '/mindmap', icon: GitBranch, ar: 'خريطة ذهنية', en: 'Mind map', group: 'tools', defaultVisible: false },
  { id: 'converters', path: '/converters', icon: Repeat, ar: 'المحوّلات', en: 'Converters', group: 'tools', defaultVisible: false },
  { id: 'devtools', path: '/devtools', icon: Wrench, ar: 'أدوات المطوّر', en: 'Dev tools', group: 'tools', defaultVisible: false },
  { id: 'password', path: '/password', icon: KeyRound, ar: 'مولّد كلمات المرور', en: 'Password generator', group: 'tools', defaultVisible: false },
  { id: 'api-snippets', path: '/api-snippets', icon: Send, ar: 'مقتطفات API', en: 'API snippets', group: 'tools', defaultVisible: false },
  { id: 'voice-notes', path: '/voice-notes', icon: Mic, ar: 'ملاحظات صوتية', en: 'Voice notes', group: 'tools', defaultVisible: false },
  { id: 'podcast', path: '/podcast', icon: Mic, ar: 'مولّد البودكاست', en: 'Podcast', group: 'tools', defaultVisible: false },
  { id: 'collaborate', path: '/collaborate', icon: Users2, ar: 'التعاون', en: 'Collaborate', group: 'tools', defaultVisible: false },
  { id: 'collab-live', path: '/collab-live', icon: Users2, ar: 'محرر تعاوني', en: 'Live editor', group: 'tools', defaultVisible: false },

  // Advanced
  { id: 'statistics', path: '/statistics', icon: BarChart3, ar: 'الإحصائيات', en: 'Statistics', group: 'advanced', defaultVisible: true },
  { id: 'analytics', path: '/analytics', icon: BarChart3, ar: 'التحليلات', en: 'Analytics', group: 'advanced', defaultVisible: false },
  { id: 'feeds', path: '/feeds', icon: Rss, ar: 'خلاصات RSS', en: 'RSS feeds', group: 'advanced', defaultVisible: false },
  { id: 'reader', path: '/reader', icon: Rss, ar: 'قارئ RSS', en: 'RSS reader', group: 'advanced', defaultVisible: false },
  { id: 'data', path: '/data', icon: Database, ar: 'مركز البيانات', en: 'Data center', group: 'advanced', defaultVisible: false },
  { id: 'export-import', path: '/export-import', icon: Download, ar: 'تصدير/استيراد', en: 'Export / import', group: 'advanced', defaultVisible: false },
  { id: 'notifications', path: '/notifications', icon: Send, ar: 'الإشعارات', en: 'Notifications', group: 'advanced', defaultVisible: false },
  { id: 'shortcuts', path: '/shortcuts', icon: Keyboard, ar: 'الاختصارات', en: 'Shortcuts', group: 'advanced', defaultVisible: false },
  { id: 'appearance', path: '/appearance', icon: Sparkles, ar: 'المظهر', en: 'Appearance', group: 'advanced', defaultVisible: false },
  { id: 'settings', path: '/settings', icon: SettingsIcon, ar: 'الإعدادات', en: 'Settings', group: 'advanced', defaultVisible: true },
];

export const NAV_ITEM_BY_ID = new Map(NAV_ITEMS.map((item) => [item.id, item]));

export const DEFAULT_NAV_ORDER: string[] = NAV_ITEMS.map((item) => item.id);
export const DEFAULT_HIDDEN: string[] = NAV_ITEMS.filter((item) => !item.defaultVisible).map((item) => item.id);
