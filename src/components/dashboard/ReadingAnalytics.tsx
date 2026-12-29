import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/contexts/LanguageContext';
import { useBlogStore } from '@/store/blogStore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Flame, LineChart as LineChartIcon, Timer, MousePointerClick } from 'lucide-react';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts';

interface ReadingStats {
  total: number;
  uniqueSessions: number;
  avgTime: number;
  avgScroll: number;
  daily: { day: string; views: number; avgTime: number }[];
  sections: { section: string; views: number; avgScroll: number }[];
  posts: { postId: string; views: number; avgTime: number; avgScroll: number }[];
  completionRate: number;
}

const chartConfig = {
  views: { label: 'Views', color: 'hsl(var(--primary))' },
  time: { label: 'Avg Time', color: 'hsl(var(--accent))' },
  scroll: { label: 'Scroll %', color: 'hsl(var(--primary))' },
} satisfies ChartConfig;

export default function ReadingAnalytics() {
  const { language } = useLanguage();
  const { posts } = useBlogStore();
  const [stats, setStats] = useState<ReadingStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);

  // Aggregates only: the table itself is not readable by clients (privacy),
  // so the dashboard calls get_reading_stats instead of selecting rows.
  useEffect(() => {
    let mounted = true;
    (async () => {
      const typedClient = supabase as unknown as {
        rpc: (
          functionName: string,
          args: { p_days: number },
        ) => Promise<{ data: unknown; error: unknown }>;
      };
      const { data, error } = await typedClient.rpc('get_reading_stats', { p_days: 30 });
      if (!mounted) return;
      if (error || !data) {
        setUnavailable(true);
      } else {
        setStats(data as unknown as ReadingStats);
      }
      setLoading(false);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const summary = useMemo(() => {
    if (!stats) return { total: 0, avgTime: 0, avgScroll: 0, uniqueSessions: 0 };
    return {
      total: Number(stats.total) || 0,
      avgTime: Number(stats.avgTime) || 0,
      avgScroll: Number(stats.avgScroll) || 0,
      uniqueSessions: Number(stats.uniqueSessions) || 0,
    };
  }, [stats]);

  // Daily views (last 14 days)
  const dailySeries = useMemo(() => {
    const byDay = new Map((stats?.daily ?? []).map((d) => [d.day, d]));
    const out: { date: string; views: number; time: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const hit = byDay.get(key);
      out.push({ date: key.slice(5), views: Number(hit?.views) || 0, time: Number(hit?.avgTime) || 0 });
    }
    return out;
  }, [stats]);

  // Heatmap: sections engagement (top 10)
  const sectionHeatmap = useMemo(() => {
    return (stats?.sections ?? []).slice(0, 10).map((s) => ({
      name: String(s.section).slice(0, 60),
      views: Number(s.views) || 0,
      scroll: Number(s.avgScroll) || 0,
    }));
  }, [stats]);

  // Top posts
  const topPosts = useMemo(() => {
    return (stats?.posts ?? []).slice(0, 5).map((p) => {
      const post = posts.find((x) => x.id === p.postId);
      return {
        title: post?.title || (language === 'ar' ? 'مقال محذوف' : 'Deleted post'),
        views: Number(p.views) || 0,
        avgTime: Number(p.avgTime) || 0,
        avgScroll: Number(p.avgScroll) || 0,
      };
    });
  }, [stats, posts, language]);

  const t = (ar: string, en: string) => (language === 'ar' ? ar : en);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LineChartIcon className="w-5 h-5 text-primary" />
            {t('تحليلات القراءة', 'Reading Analytics')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-muted-foreground">{t('جاري التحميل...', 'Loading...')}</div>
        </CardContent>
      </Card>
    );
  }

  if (unavailable) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LineChartIcon className="w-5 h-5 text-primary" />
            {t('تحليلات القراءة', 'Reading Analytics')}
          </CardTitle>
          <CardDescription>
            {t(
              'تم إيقاف عرض تفاصيل نشاط القراءة لحماية خصوصية القراء.',
              'Reading activity details are not currently displayed to protect reader privacy.',
            )}
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <LineChartIcon className="w-6 h-6 text-primary" />
        <div>
          <h2 className="text-2xl font-bold">{t('تحليلات القراءة', 'Reading Analytics')}</h2>
          <p className="text-sm text-muted-foreground">
            {t('آخر 30 يومًا من سلوك القراء', 'Last 30 days of reader behavior')}
          </p>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">{t('جلسات القراءة', 'Reading Sessions')}</CardTitle>
            <MousePointerClick className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.total}</div>
            <p className="text-xs text-muted-foreground">
              {summary.uniqueSessions} {t('زائر فريد', 'unique')}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">{t('متوسط الوقت', 'Avg Time')}</CardTitle>
            <Timer className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {summary.avgTime}s
            </div>
            <p className="text-xs text-muted-foreground">{t('على الصفحة', 'on page')}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">{t('عمق التمرير', 'Scroll Depth')}</CardTitle>
            <Flame className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.avgScroll}%</div>
            <p className="text-xs text-muted-foreground">{t('متوسط', 'average')}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">{t('معدل الإكمال', 'Completion')}</CardTitle>
            <Flame className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Number(stats?.completionRate) || 0}
              %
            </div>
            <p className="text-xs text-muted-foreground">{t('قرأوا 80%+', 'read 80%+')}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Daily performance line chart */}
        <Card>
          <CardHeader>
            <CardTitle>{t('الأداء عبر الوقت', 'Performance Over Time')}</CardTitle>
            <CardDescription>{t('المشاهدات اليومية آخر 14 يومًا', 'Daily views – last 14 days')}</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="h-[240px] w-full">
              <LineChart data={dailySeries}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="date" fontSize={11} />
                <YAxis fontSize={11} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Line
                  type="monotone"
                  dataKey="views"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="time"
                  stroke="hsl(var(--accent))"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* Section heatmap */}
        <Card>
          <CardHeader>
            <CardTitle>{t('خريطة حرارية للأقسام', 'Section Heatmap')}</CardTitle>
            <CardDescription>
              {t('الأقسام الأكثر قراءة', 'Most engaged sections')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {sectionHeatmap.length === 0 ? (
              <div className="text-sm text-muted-foreground py-8 text-center">
                {t('لا توجد بيانات بعد', 'No data yet')}
              </div>
            ) : (
              <div className="space-y-2">
                {sectionHeatmap.map((s, i) => {
                  const intensity = Math.min(100, (s.views / sectionHeatmap[0].views) * 100);
                  return (
                    <div key={i} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="truncate flex-1 me-2" title={s.name}>{s.name}</span>
                        <span className="text-muted-foreground shrink-0">
                          {s.views} · {s.scroll}%
                        </span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${intensity}%`,
                            background: `hsl(var(--primary) / ${0.4 + intensity / 200})`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top posts */}
      <Card>
        <CardHeader>
          <CardTitle>{t('أفضل المقالات أداءً', 'Top Performing Posts')}</CardTitle>
        </CardHeader>
        <CardContent>
          {topPosts.length === 0 ? (
            <div className="text-sm text-muted-foreground py-8 text-center">
              {t('لا توجد بيانات بعد', 'No data yet')}
            </div>
          ) : (
            <ChartContainer config={chartConfig} className="h-[260px] w-full">
              <BarChart data={topPosts} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis type="number" fontSize={11} />
                <YAxis
                  type="category"
                  dataKey="title"
                  width={140}
                  fontSize={11}
                  tickFormatter={(v: string) => (v.length > 20 ? v.slice(0, 20) + '…' : v)}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="views" fill="hsl(var(--primary))" radius={4} />
              </BarChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
