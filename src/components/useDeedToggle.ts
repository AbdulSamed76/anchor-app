import { useAppState } from '../lib/store';
import { today } from '../lib/date';
import { DAY_PLAN, PRAYERS, dayLog } from '../lib/deeds';
import { useCelebrate } from './fun/Stars';

export type DeedList = 'p' | 'x' | 'd';

/**
 * Today's deed log, shared by Home, Deeds and the notification answers. `mark` records something as done (from a
 * "Yes"/"Complete" answer), `unmark` takes it back, `toggle` flips it. A celebration plays the first time today's
 * deed, the first good deed of the day or all five prayers are done.
 */
export function useDeedToggle() {
  const { s, update } = useAppState();
  const { celebrate } = useCelebrate();
  const t = today();
  const plan = DAY_PLAN[new Date().getDay()];
  const log = dayLog(s, t);

  /** Whether something is done on a day (today by default). A fast logged on Home counts too. */
  const isOn = (list: DeedList, k: string, date = t) =>
    (dayLog(s, date)[list] ?? []).includes(k) || (list === 'd' && k === 'fast' && s.fasts.includes(date));

  const set = (list: DeedList, k: string, on: boolean, date = t) => {
    if (isOn(list, k, date) === on) return;
    const day = dayLog(s, date);
    const got = day.got ?? [];
    const gotKey = `${list}:${k}`;
    const firstTime = on && !got.includes(gotKey);
    const prayersAfter = list === 'p' ? (on ? [...(day.p ?? []), k] : (day.p ?? []).filter(x => x !== k)) : (day.p ?? []);
    const isToday = date === t;
    const allFive = isToday && list === 'p' && on && PRAYERS.every(p => prayersAfter.includes(p.k)) && !got.includes('all5');
    const planNow = isToday && list === 'd' && k === plan.deed && on && !got.includes('cel:plan');
    const firstDeed = isToday && list !== 'p' && on && !got.includes('cel:first');
    const cel = planNow ? 'cel:plan' : firstDeed ? 'cel:first' : null;
    update(x => {
      x.deedLog = x.deedLog ?? {};
      const d = (x.deedLog[date] = x.deedLog[date] ?? {});
      const cur = d[list] ?? [];
      d[list] = on ? Array.from(new Set([...cur, k])) : cur.filter(v => v !== k);
      if (firstTime) d.got = [...(d.got ?? []), gotKey];
      if (allFive) d.got = [...(d.got ?? []), 'all5'];
      if (cel) d.got = [...(d.got ?? []), cel, ...(cel === 'cel:plan' ? ['cel:first'] : [])];
      // A fast also counts in "fasts kept".
      if (list === 'd' && k === 'fast') x.fasts = on ? Array.from(new Set([...x.fasts, date])) : x.fasts.filter(f => f !== date);
    });
    if (allFive) celebrate({ kind: 'deed', title: 'All five prayers!', sub: 'You prayed every prayer today. Your prayer is your shield. May Allah accept it.' });
    else if (cel === 'cel:plan') celebrate({ kind: 'deed', title: 'Today’s good deed is done!', sub: `${plan.title}: done. May Allah accept it and make it heavy on your scale.` });
    else if (cel === 'cel:first') celebrate({ kind: 'deed', title: 'Good deed done!', sub: 'Your first good deed today. Small deeds done often are the most loved by Allah.' });
  };

  const mark = (list: DeedList, k: string, date = t) => set(list, k, true, date);
  const unmark = (list: DeedList, k: string, date = t) => set(list, k, false, date);
  const toggle = (list: DeedList, k: string) => set(list, k, !isOn(list, k));

  return { log, plan, isOn, toggle, mark, unmark, t };
}
