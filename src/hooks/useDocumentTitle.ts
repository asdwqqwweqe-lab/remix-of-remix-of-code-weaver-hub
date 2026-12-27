import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';

/**
 * QA-04: every route used to keep the same document title. This hook derives
 * one from the path so the browser tab (and history) shows where you are.
 */
const TITLES: Record<string, { ar: string; en: string }> = {
  '/': { ar: 'الرئيسية', en: 'Home' },
  '/dashboard': { ar: 'لوحة التحكم', en: 'Dashboard' },
  '/posts': { ar: 'المواضيع', en: 'Posts' },
  '/posts/new': { ar: 'موضوع جديد', en: 'New post' },
  '/categories': { ar: 'التصنيفات', en: 'Categories' },
  '/tags': { ar: 'الوسوم', en: 'Tags' },
  '/languages': { ar: 'لغات البرمجة', en: 'Languages' },
  '/snippets': { ar: 'مكتبة الأكواد', en: 'Snippets' },
  '/collections': { ar: 'المجموعات', en: 'Collections' },
  '/favorites': { ar: 'المفضلة', en: 'Favorites' },
  '/statistics': { ar: 'الإحصائيات', en: 'Statistics' },
  '/analytics': { ar: 'التحليلات', en: 'Analytics' },
  '/reports': { ar: 'التقارير', en: 'Reports' },
  '/reports/new': { ar: 'تقرير جديد', en: 'New report' },
  '/roadmap': { ar: 'خريطة الطريق', en: 'Roadmap' },
  '/todo': { ar: 'المهام', en: 'Todo' },
  '/tasks': { ar: 'المهام المتقدمة', en: 'Tasks' },
  '/kanban': { ar: 'كانبان', en: 'Kanban' },
  '/calendar': { ar: 'تقويم المحتوى', en: 'Content calendar' },
  '/unified-calendar': { ar: 'التقويم الموحّد', en: 'Calendar' },
  '/graph': { ar: 'خريطة المعرفة', en: 'Knowledge graph' },
  '/gallery': { ar: 'المعرض', en: 'Gallery' },
  '/library': { ar: 'المكتبة المشتركة', en: 'Shared library' },
  '/collaborate': { ar: 'التعاون', en: 'Collaborate' },
  '/collab-live': { ar: 'محرر تعاوني', en: 'Live editor' },
  '/citations': { ar: 'المراجع', en: 'Citations' },
  '/feeds': { ar: 'خلاصات RSS', en: 'Feeds' },
  '/reader': { ar: 'قارئ RSS', en: 'Reader' },
  '/semantic-search': { ar: 'البحث الدلالي', en: 'Semantic search' },
  '/flashcards': { ar: 'البطاقات التعليمية', en: 'Flashcards' },
  '/habits': { ar: 'متتبع العادات', en: 'Habits' },
  '/mindmap': { ar: 'خريطة ذهنية', en: 'Mind map' },
  '/markdown': { ar: 'محرر Markdown', en: 'Markdown editor' },
  '/voice-notes': { ar: 'ملاحظات صوتية', en: 'Voice notes' },
  '/podcast': { ar: 'مولّد البودكاست', en: 'Podcast' },
  '/playground': { ar: 'ملعب الكود', en: 'Playground' },
  '/pomodoro': { ar: 'مؤقّت التركيز', en: 'Focus timer' },
  '/focus': { ar: 'تركيز متقدم', en: 'Focus pro' },
  '/workshop': { ar: 'ورشة الإنتاجية', en: 'Workshop' },
  '/weekly-review': { ar: 'مراجعة الأسبوع', en: 'Weekly review' },
  '/templates': { ar: 'معرض القوالب', en: 'Templates' },
  '/converters': { ar: 'المحوّلات', en: 'Converters' },
  '/devtools': { ar: 'أدوات المطوّر', en: 'Dev tools' },
  '/api-snippets': { ar: 'مقتطفات API', en: 'API snippets' },
  '/password': { ar: 'مولّد كلمات المرور', en: 'Password generator' },
  '/shortcuts': { ar: 'الاختصارات', en: 'Shortcuts' },
  '/appearance': { ar: 'المظهر', en: 'Appearance' },
  '/settings': { ar: 'الإعدادات', en: 'Settings' },
  '/data': { ar: 'مركز البيانات', en: 'Data center' },
  '/export-import': { ar: 'تصدير/استيراد', en: 'Export / import' },
  '/page-builder': { ar: 'منشئ الصفحات', en: 'Page builder' },
  '/notifications': { ar: 'الإشعارات', en: 'Notifications' },
  '/login': { ar: 'تسجيل الدخول', en: 'Sign in' },
};

const BRAND = { ar: 'مدونة المطور', en: 'Developer Blog' };

export function useDocumentTitle() {
  const { pathname } = useLocation();
  const { language } = useLanguage();
  const lang = language === 'ar' ? 'ar' : 'en';

  useEffect(() => {
    const base = '/' + pathname.split('/').filter(Boolean)[0];
    const entry =
      TITLES[pathname] ??
      TITLES[base] ??
      { ar: 'صفحة', en: 'Page' };
    document.title = `${entry[lang]} — ${BRAND[lang]}`;
  }, [pathname, lang]);
}

export default useDocumentTitle;
