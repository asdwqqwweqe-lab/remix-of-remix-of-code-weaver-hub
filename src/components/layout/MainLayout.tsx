import { ReactNode, useEffect, useState, lazy, Suspense } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTheme } from '@/contexts/ThemeContext';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import SyncStatusIndicator from '@/components/common/SyncStatusIndicator';
import StorageTypeIndicator from '@/components/common/StorageTypeIndicator';
import SearchTrigger from '@/components/search/SearchTrigger';
import WorkspaceSwitcher from '@/components/layout/WorkspaceSwitcher';
import QuickNotes from '@/components/notes/QuickNotes';
import NotificationBell from '@/components/notifications/NotificationBell';
import InstallPrompt from '@/components/pwa/InstallPrompt';
const AIAssistantDrawer = lazy(() => import('@/components/ai/AIAssistantDrawer'));
const CommandPalette = lazy(() => import('@/components/command/CommandPalette'));
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useNotificationTriggers } from '@/hooks/useNotificationTriggers';
import { useSharedCommentNotifications } from '@/hooks/useSharedCommentNotifications';
import { useWeeklyReviewReminder } from '@/hooks/useWeeklyReviewReminder';
import { useTaskReminders } from '@/hooks/useTaskReminders';
import {
  Moon,
  Sun,
  Globe,
  FileText,
  Code,
  Tag,
  FolderOpen,
  Star,
  BarChart3,
  Plus,
  Home,
  Layers,
  BookOpen,
  Menu,
  X,
  Image,
  PanelLeftClose,
  PanelLeft,
  Map,
  Settings,
  FileText as ReportIcon,
  Keyboard,
  LayoutTemplate,
  ListTodo,
  BookMarked,
  Network,
  CalendarDays,
  CalendarCheck,
  Rss,
  Users2,
  Download,
  Database, Timer, Kanban, FileCode, GitBranch, Mic, Flame, Repeat, GraduationCap, CheckSquare, KeyRound, Send, Sparkles, Wrench, Zap,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface MainLayoutProps {
  children: ReactNode;
}

const SIDEBAR_COLLAPSED_KEY = 'sidebar-collapsed';

const MainLayout = ({ children }: MainLayoutProps) => {
  const { t } = useTranslation();
  const { language, setLanguage, isRTL } = useLanguage();
  const { resolvedTheme, setTheme } = useTheme();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    const saved = localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
    return saved === 'true';
  });
  const [aiOpen, setAiOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setAiOpen((v) => !v);
      }
    };
    const onAiOpen = () => setAiOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('ai-assistant:open', onAiOpen);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('ai-assistant:open', onAiOpen);
    };
  }, []);
  
  // Per-route document title (QA-04)
  useDocumentTitle();

  // Initialize keyboard shortcuts
  const { showShortcutsHelp } = useKeyboardShortcuts();
  
  // Watch for events and fire notifications
  useNotificationTriggers();
  useSharedCommentNotifications();
  useWeeklyReviewReminder();
  useTaskReminders();

  useEffect(() => {
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, sidebarCollapsed.toString());
  }, [sidebarCollapsed]);

  const navItems = [
    { path: '/', icon: Home, label: t('nav.home') },
    { path: '/dashboard', icon: BarChart3, label: language === 'ar' ? 'لوحة التحكم' : 'Dashboard' },
    { path: '/posts', icon: FileText, label: t('nav.posts') },
    { path: '/posts/new', icon: Plus, label: t('nav.newPost') },
    { path: '/categories', icon: FolderOpen, label: t('nav.categories') },
    { path: '/tags', icon: Tag, label: t('nav.tags') },
    { path: '/languages', icon: Code, label: t('nav.programmingLanguages') },
    { path: '/roadmap', icon: Map, label: language === 'ar' ? 'خريطة الطريق' : 'Roadmap' },
    { path: '/reports', icon: ReportIcon, label: language === 'ar' ? 'التقارير' : 'Reports' },
    { path: '/page-builder', icon: LayoutTemplate, label: language === 'ar' ? 'منشئ الصفحات' : 'Page Builder' },
    { path: '/snippets', icon: Layers, label: t('nav.snippets') },
    { path: '/collections', icon: BookOpen, label: t('nav.collections') },
    { path: '/gallery', icon: Image, label: language === 'ar' ? 'المعرض' : 'Gallery' },
    { path: '/todo', icon: ListTodo, label: language === 'ar' ? 'المهام' : 'Todo' },
    { path: '/citations', icon: BookMarked, label: language === 'ar' ? 'المراجع' : 'Citations' },
    { path: '/graph', icon: Network, label: language === 'ar' ? 'خريطة المعرفة' : 'Knowledge Graph' },
    { path: '/calendar', icon: CalendarDays, label: language === 'ar' ? 'تقويم المحتوى' : 'Content Calendar' },
    { path: '/feeds', icon: Rss, label: language === 'ar' ? 'خلاصات RSS' : 'RSS Feeds' },
    { path: '/reader', icon: Rss, label: language === 'ar' ? 'قارئ RSS' : 'RSS Reader' },
    { path: '/library', icon: Users2, label: language === 'ar' ? 'المكتبة المشتركة' : 'Shared Library' },
    { path: '/collaborate', icon: Users2, label: language === 'ar' ? 'التعاون' : 'Collaborate' },
    { path: '/data', icon: Database, label: language === 'ar' ? 'مركز البيانات' : 'Data Center' },
    { path: '/playground', icon: Code, label: language === 'ar' ? 'ملعب الكود' : 'Playground' },
    { path: '/pomodoro', icon: Timer, label: language === 'ar' ? 'مؤقّت التركيز' : 'Focus Timer' },
    { path: '/kanban', icon: Kanban, label: language === 'ar' ? 'كانبان' : 'Kanban' },
    { path: '/markdown', icon: FileCode, label: language === 'ar' ? 'محرر Markdown' : 'Markdown Editor' },
    { path: '/mindmap', icon: GitBranch, label: language === 'ar' ? 'خريطة ذهنية' : 'Mind Map' },
    { path: '/voice-notes', icon: Mic, label: language === 'ar' ? 'ملاحظات صوتية' : 'Voice Notes' },
    { path: '/flashcards', icon: GraduationCap, label: language === 'ar' ? 'البطاقات التعليمية' : 'Flashcards' },
    { path: '/habits', icon: Flame, label: language === 'ar' ? 'متتبع العادات' : 'Habits' },
    { path: '/converters', icon: Repeat, label: language === 'ar' ? 'المحوّلات' : 'Converters' },
    { path: '/shortcuts', icon: Keyboard, label: language === 'ar' ? 'الاختزالات' : 'Shortcuts' },
    { path: '/tasks', icon: CheckSquare, label: language === 'ar' ? 'المهام المتقدمة' : 'Advanced Tasks' },
    { path: '/password', icon: KeyRound, label: language === 'ar' ? 'مولّد كلمات المرور' : 'Password Gen' },
    { path: '/focus', icon: Timer, label: language === 'ar' ? 'تركيز متقدم' : 'Focus Pro' },
    { path: '/api-snippets', icon: Send, label: language === 'ar' ? 'مقتطفات API' : 'API Snippets' },
    { path: '/appearance', icon: Sparkles, label: language === 'ar' ? 'المظهر' : 'Appearance' },
    { path: '/analytics', icon: BarChart3, label: language === 'ar' ? 'التحليلات' : 'Analytics' },
    { path: '/devtools', icon: Wrench, label: language === 'ar' ? 'أدوات المطوّر' : 'Dev Tools' },
    { path: '/workshop', icon: Zap, label: language === 'ar' ? 'ورشة الإنتاجية' : 'Workshop' },
    { path: '/favorites', icon: Star, label: t('nav.favorites') },
    { path: '/statistics', icon: BarChart3, label: t('nav.statistics') },
    { path: '/weekly-review', icon: CalendarCheck, label: language === 'ar' ? 'مراجعة الأسبوع' : 'Weekly Review' },
    { path: '/templates', icon: LayoutTemplate, label: language === 'ar' ? 'معرض القوالب' : 'Templates' },
    { path: '/export-import', icon: Download, label: language === 'ar' ? 'تصدير/استيراد' : 'Export/Import' },
    { path: '/settings', icon: Settings, label: language === 'ar' ? 'الإعدادات' : 'Settings' },
  ];

  return (
    <div className="min-h-screen bg-background flex">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 z-50 flex flex-col bg-sidebar border-e border-sidebar-border transition-all duration-300 lg:relative lg:translate-x-0",
          sidebarCollapsed ? "w-16" : "w-64",
          sidebarOpen ? "translate-x-0" : isRTL ? "translate-x-full" : "-translate-x-full",
          isRTL ? "right-0" : "left-0"
        )}
      >
        {/* Sidebar Header */}
        <div className="h-16 flex items-center justify-between px-3 border-b border-sidebar-border">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-accent flex items-center justify-center shrink-0">
              <Code className="w-5 h-5 text-accent-foreground" />
            </div>
            {!sidebarCollapsed && <span className="font-bold text-lg">{t('hero.title')}</span>}
          </Link>
          <Button aria-label="Close"
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        {/* Navigation */}
        <ScrollArea className="flex-1 py-4">
          <nav className={cn("space-y-1", sidebarCollapsed ? "px-2" : "px-3")}>
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-lg transition-colors",
                    sidebarCollapsed ? "justify-center p-2.5" : "px-3 py-2.5",
                    isActive
                      ? "bg-sidebar-primary text-sidebar-primary-foreground"
                      : "text-sidebar-foreground hover:bg-sidebar-accent"
                  )}
                >
                  <item.icon className="w-5 h-5 shrink-0" />
                  {!sidebarCollapsed && <span className="font-medium">{item.label}</span>}
                </Link>
              );
            })}
          </nav>
        </ScrollArea>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-sidebar-border">
          <div className={cn("flex items-center", sidebarCollapsed ? "flex-col gap-2" : "gap-2")}>
            <Button aria-label="Language"
              variant="ghost"
              size="icon"
              onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
              className={sidebarCollapsed ? "w-full" : "flex-1"}
            >
              <Globe className="w-5 h-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              className={sidebarCollapsed ? "w-full" : "flex-1"}
            >
              {resolvedTheme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="sticky top-0 z-30 h-16 glass border-b flex items-center justify-between px-4">
          <div className="flex items-center gap-2">
            {/* Mobile menu toggle */}
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              aria-label={language === 'ar' ? 'فتح القائمة' : 'Open menu'}
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </Button>
            
            {/* Desktop sidebar toggle - Always visible */}
            <Button
              variant="ghost"
              size="icon"
              className="hidden lg:flex"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              aria-label={sidebarCollapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
              title={sidebarCollapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
            >
              {sidebarCollapsed ? (
                isRTL ? <PanelLeftClose className="w-5 h-5" /> : <PanelLeft className="w-5 h-5" />
              ) : (
                isRTL ? <PanelLeft className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />
              )}
            </Button>
          </div>

          <div className="flex-1" />

          <div className="flex items-center gap-2">
            <WorkspaceSwitcher />
            <SearchTrigger />
            <NotificationBell />
            <SyncStatusIndicator />
            <StorageTypeIndicator />
            <Button
              variant="ghost"
              size="icon"
              onClick={showShortcutsHelp}
              className="hidden lg:flex"
              aria-label={language === 'ar' ? 'اختصارات لوحة المفاتيح' : 'Keyboard shortcuts'}
              title={language === 'ar' ? 'اختصارات لوحة المفاتيح' : 'Keyboard shortcuts'}
            >
              <Keyboard className="w-5 h-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
              className="hidden lg:flex"
              aria-label={language === 'ar' ? 'تغيير اللغة' : 'Change language'}
            >
              <Globe className="w-5 h-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              className="hidden lg:flex"
              aria-label={resolvedTheme === 'dark' ? (language === 'ar' ? 'الوضع الفاتح' : 'Light mode') : (language === 'ar' ? 'الوضع الداكن' : 'Dark mode')}
            >
              {resolvedTheme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </Button>
            <Link to="/posts/new">
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">{t('nav.newPost')}</span>
              </Button>
            </Link>
          </div>
        </header>

        {/* Page Content */}
        {/* pb-24 keeps the floating AI button and quick notes off the content (QA-08) */}
        <main className="flex-1 p-4 md:p-6 lg:p-8 pb-24">
          {children}
        </main>
        
        {/* Quick Notes */}
        <QuickNotes />
      </div>
      <InstallPrompt />

      {/* AI Assistant floating button */}
      <button
        onClick={() => setAiOpen(true)}
        aria-label={language === 'ar' ? 'مساعد AI (Ctrl+J)' : 'AI Assistant (Ctrl+J)'}
        title={language === 'ar' ? 'مساعد AI (Ctrl+J)' : 'AI Assistant (Ctrl+J)'}
        className="fixed bottom-6 end-6 z-40 w-12 h-12 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center hover:scale-110 transition-transform"
      >
        <Sparkles className="w-5 h-5" />
      </button>
      <Suspense fallback={null}>
        {aiOpen && <AIAssistantDrawer open={aiOpen} onOpenChange={setAiOpen} />}
        <CommandPalette />
      </Suspense>
    </div>
  );
};

export default MainLayout;
