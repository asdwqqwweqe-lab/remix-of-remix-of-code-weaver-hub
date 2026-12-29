import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_HIDDEN, DEFAULT_NAV_ORDER, NAV_ITEM_BY_ID } from '@/lib/navigation';

interface NavState {
  /** Item ids in the order the user arranged them. */
  order: string[];
  /** Item ids the user switched off. */
  hidden: string[];
  toggle: (id: string) => void;
  show: (id: string) => void;
  hide: (id: string) => void;
  move: (id: string, direction: 'up' | 'down') => void;
  setOrder: (ids: string[]) => void;
  reset: () => void;
}

/**
 * Sidebar personalisation: which items show and in what order.
 * Persisted in localStorage so the choice survives reloads, and merged with
 * the registry at render time so a newly shipped page still appears.
 */
export const useNavStore = create<NavState>()(
  persist(
    (set, get) => ({
      order: DEFAULT_NAV_ORDER,
      hidden: DEFAULT_HIDDEN,

      toggle: (id) => {
        const { hidden } = get();
        set({ hidden: hidden.includes(id) ? hidden.filter((x) => x !== id) : [...hidden, id] });
      },
      show: (id) => set((state) => ({ hidden: state.hidden.filter((x) => x !== id) })),
      hide: (id) => set((state) => (state.hidden.includes(id) ? state : { hidden: [...state.hidden, id] })),

      move: (id, direction) => {
        const order = [...get().order];
        const index = order.indexOf(id);
        if (index === -1) return;
        const target = direction === 'up' ? index - 1 : index + 1;
        if (target < 0 || target >= order.length) return;
        [order[index], order[target]] = [order[target], order[index]];
        set({ order });
      },

      setOrder: (ids) => set({ order: ids }),

      reset: () => set({ order: DEFAULT_NAV_ORDER, hidden: DEFAULT_HIDDEN }),
    }),
    { name: 'nav-prefs-v1' }
  )
);

/** Order that includes ids the stored preference does not know about yet. */
export function resolveNavOrder(order: string[]): string[] {
  const known = order.filter((id) => NAV_ITEM_BY_ID.has(id));
  const missing = DEFAULT_NAV_ORDER.filter((id) => !known.includes(id));
  return [...known, ...missing];
}
