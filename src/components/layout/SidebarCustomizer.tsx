import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { useLanguage } from '@/contexts/LanguageContext';
import { NAV_GROUPS, NAV_ITEM_BY_ID } from '@/lib/navigation';
import { resolveNavOrder, useNavStore } from '@/store/navStore';

/**
 * Lets the user decide what the sidebar shows and in which order, instead of
 * shipping 46 links and hoping. Everything stays reachable by URL; this only
 * controls the menu.
 */
export default function SidebarCustomizer({ collapsed = false }: { collapsed?: boolean }) {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const { order, hidden, toggle, move, reset } = useNavStore();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const rows = useMemo(() => {
    const ids = resolveNavOrder(order);
    const q = query.trim().toLowerCase();
    return ids
      .map((id) => NAV_ITEM_BY_ID.get(id))
      .filter((item): item is NonNullable<typeof item> => Boolean(item))
      .filter((item) => {
        if (!q) return true;
        return item.ar.toLowerCase().includes(q) || item.en.toLowerCase().includes(q) || item.path.includes(q);
      });
  }, [order, query]);

  const visibleCount = resolveNavOrder(order).length - hidden.length;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size={collapsed ? 'icon' : 'sm'}
          className={collapsed ? 'w-full' : 'w-full justify-start gap-2 text-xs'}
          aria-label={isAr ? 'تخصيص القائمة الجانبية' : 'Customize sidebar'}
          title={isAr ? 'تخصيص القائمة الجانبية' : 'Customize sidebar'}
        >
          <SlidersHorizontal className="w-4 h-4" />
          {!collapsed && (isAr ? 'تخصيص القائمة' : 'Customize menu')}
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isAr ? 'تخصيص القائمة الجانبية' : 'Customize the sidebar'}</DialogTitle>
          <DialogDescription>
            {isAr
              ? `اختر ما يظهر في القائمة ورتّبه. الظاهر الآن ${visibleCount} عنصرًا؛ الباقي متاح في أي وقت من هنا أو من رابطه.`
              : `Choose what appears in the menu and in which order. ${visibleCount} items are visible now; the rest stay reachable from here or by URL.`}
          </DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search className="w-4 h-4 absolute top-3 start-3 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isAr ? 'ابحث عن صفحة…' : 'Find a page…'}
            className="ps-9"
          />
        </div>

        <ScrollArea className="h-[46vh] pe-3">
          <div className="space-y-4">
            {NAV_GROUPS.map((group) => {
              const groupRows = rows.filter((item) => item.group === group.id);
              if (groupRows.length === 0) return null;
              return (
                <div key={group.id} className="space-y-1">
                  <div className="flex items-center gap-2 px-1">
                    <span className="text-xs font-semibold text-muted-foreground">
                      {isAr ? group.ar : group.en}
                    </span>
                    <Badge variant="secondary" className="text-[10px]">
                      {groupRows.filter((r) => !hidden.includes(r.id)).length}/{groupRows.length}
                    </Badge>
                  </div>
                  {groupRows.map((item) => {
                    const isHidden = hidden.includes(item.id);
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.id}
                        className="flex items-center gap-2 rounded-md border px-2 py-1.5"
                      >
                        <Icon className="w-4 h-4 shrink-0 text-muted-foreground" />
                        <span className={`flex-1 text-sm ${isHidden ? 'text-muted-foreground line-through' : ''}`}>
                          {isAr ? item.ar : item.en}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          aria-label={isAr ? 'تحريك لأعلى' : 'Move up'}
                          disabled={rows[0]?.id === item.id}
                          onClick={() => move(item.id, 'up')}
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          aria-label={isAr ? 'تحريك لأسفل' : 'Move down'}
                          disabled={rows[rows.length - 1]?.id === item.id}
                          onClick={() => move(item.id, 'down')}
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </Button>
                        <Switch
                          checked={!isHidden}
                          onCheckedChange={() => toggle(item.id)}
                          aria-label={isAr ? `إظهار ${item.ar}` : `Show ${item.en}`}
                        />
                      </div>
                    );
                  })}
                </div>
              );
            })}
            {rows.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-6">
                {isAr ? 'لا نتائج' : 'No results'}
              </p>
            )}
          </div>
        </ScrollArea>

        <DialogFooter className="flex-row justify-between gap-2">
          <Button variant="outline" size="sm" className="gap-2" onClick={reset}>
            <RotateCcw className="w-4 h-4" />
            {isAr ? 'رجّع الافتراضي' : 'Restore defaults'}
          </Button>
          <Button size="sm" onClick={() => setOpen(false)}>
            {isAr ? 'تم' : 'Done'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
