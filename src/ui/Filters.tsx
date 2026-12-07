import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BASES, type BaseId } from '../domain/ingredients.ts';
import { DIFFICULTY_NAMES, ERA_NAMES, flavorName, METHOD_LONG, STRENGTH_NAMES } from './words.ts';
import { ERAS, FAMILIES, FLAVORS, GLASSES, METHODS, STRENGTHS, type Cocktail } from '../domain/schema.ts';
import { FAMILY_NAMES, GLASS_NAMES, search, type Query } from '../domain/search.ts';
import { Icon } from './Icon.tsx';
import { Sheet } from './Sheet.tsx';
import { plural } from './words.ts';

export type FilterKey = 'base' | 'flavor' | 'method' | 'difficulty' | 'family' | 'strength' | 'glass' | 'era';

interface Group { key: FilterKey; label: string; options: { value: string; name: string }[] }

const GROUPS: Group[] = [
  { key: 'base', label: 'Base spirit', options: BASES.map((b) => ({ value: b.id, name: b.name })) },
  { key: 'flavor', label: 'Flavor', options: FLAVORS.map((f) => ({ value: f, name: flavorName(f) })) },
  { key: 'method', label: 'Method', options: METHODS.map((m) => ({ value: m, name: METHOD_LONG[m] })) },
  { key: 'difficulty', label: 'Difficulty', options: ([1, 2, 3] as const).map((d) => ({ value: String(d), name: DIFFICULTY_NAMES[d] })) },
  { key: 'family', label: 'Style', options: FAMILIES.map((f) => ({ value: f, name: FAMILY_NAMES[f] })) },
  { key: 'strength', label: 'Strength', options: STRENGTHS.map((s) => ({ value: s, name: STRENGTH_NAMES[s] })) },
  { key: 'glass', label: 'Glass', options: GLASSES.map((g) => ({ value: g, name: GLASS_NAMES[g] })) },
  { key: 'era', label: 'Era', options: ERAS.map((e) => ({ value: e, name: ERA_NAMES[e] })) },
];

const valid = (key: FilterKey, value: string | null) => (value && GROUPS.find((g) => g.key === key)!.options.some((o) => o.value === value) ? value : undefined);

/** Filters live in the address, so Back restores them and a filtered list can be shared. */
export function useFilters() {
  const [params, setParams] = useSearchParams();
  const query: Query = useMemo(() => {
    const difficulty = valid('difficulty', params.get('difficulty'));
    return {
      text: params.get('q') ?? undefined,
      base: valid('base', params.get('base')) as BaseId | undefined,
      flavor: valid('flavor', params.get('flavor')) as Query['flavor'],
      method: valid('method', params.get('method')) as Query['method'],
      difficulty: difficulty ? (Number(difficulty) as 1 | 2 | 3) : undefined,
      family: valid('family', params.get('family')) as Query['family'],
      strength: valid('strength', params.get('strength')) as Query['strength'],
      glass: valid('glass', params.get('glass')) as Query['glass'],
      era: valid('era', params.get('era')) as Query['era'],
    };
  }, [params]);
  const set = (key: FilterKey | 'q' | 'all', value: string | undefined) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value);
      else next.delete(key);
      return next;
    }, { replace: true });
  const clear = () => setParams((prev) => {
    const next = new URLSearchParams();
    const q = prev.get('q');
    if (q) next.set('q', q);
    return next;
  }, { replace: true });
  const active = GROUPS.filter((g) => query[g.key] !== undefined).map((g) => ({ key: g.key, name: g.options.find((o) => o.value === String(query[g.key]))!.name }));
  return { query, set, clear, active, params };
}

/** Keep a list's own order, dropping what the query excludes. */
export function applyQuery(list: readonly Cocktail[], query: Query): Cocktail[] {
  const keep = new Set(search(list, query).map((c) => c.id));
  return list.filter((c) => keep.has(c.id));
}

/** The underlined tab row from the handbook's index: one tap for a base spirit, a sheet for the rest. */
export function FilterBar({ pool, filters, keys }: { pool: readonly Cocktail[]; filters: ReturnType<typeof useFilters>; keys: FilterKey[] }) {
  const [open, setOpen] = useState(false);
  const { query, set, clear, active } = filters;
  const bases = BASES.filter((b) => pool.some((c) => c.base === b.id));
  const others = active.filter((a) => a.key !== 'base');
  const present = (key: FilterKey, value: string) => pool.some((c) => {
    switch (key) {
      case 'flavor': return c.flavors.includes(value as never);
      case 'difficulty': return String(c.difficulty) === value;
      default: return String(c[key]) === value;
    }
  });
  const groups = GROUPS.filter((g) => keys.includes(g.key)).map((g) => ({ ...g, options: g.options.filter((o) => present(g.key, o.value)) })).filter((g) => g.options.length > 1 || query[g.key] !== undefined);
  const shown = applyQuery(pool, query).length;
  return (
    <>
      <div className="filters">
        <div className="filters__tabs" role="group" aria-label="Base spirit">
          <button type="button" aria-pressed={!query.base} onClick={() => set('base', undefined)}>All</button>
          {bases.map((b) => (
            <button type="button" key={b.id} aria-pressed={query.base === b.id} onClick={() => set('base', query.base === b.id ? undefined : b.id)}>{b.name}</button>
          ))}
        </div>
        <button type="button" className="filters__more" onClick={() => setOpen(true)} aria-haspopup="dialog">
          <Icon name="sliders" size={20} />Filters{others.length > 0 && <span className="filters__n">{others.length}</span>}
        </button>
      </div>
      {others.length > 0 && (
        <p className="filters__active">
          {others.map((a) => (
            <button type="button" key={a.key} className="chip chip--on" onClick={() => set(a.key, undefined)} aria-label={`Remove filter: ${a.name}`}>{a.name}<Icon name="close" size={14} /></button>
          ))}
          <button type="button" className="textbtn" onClick={clear}>Clear all</button>
        </p>
      )}
      <Sheet open={open} onClose={() => setOpen(false)} title="Filters" footer={
        <>
          <button type="button" className="textbtn" onClick={clear} disabled={active.length === 0}>Clear all</button>
          <button type="button" className="btn btn--primary" onClick={() => setOpen(false)}>Show {plural(shown, 'drink')}</button>
        </>
      }>
        {groups.map((g) => (
          <fieldset className="filtergroup" key={g.key}>
            <legend>{g.label}</legend>
            <div className="chips">
              {g.options.map((o) => {
                const on = String(query[g.key]) === o.value;
                return <button type="button" key={o.value} className={`chip${on ? ' chip--on' : ''}`} aria-pressed={on} onClick={() => set(g.key, on ? undefined : o.value)}>{o.name}</button>;
              })}
            </div>
          </fieldset>
        ))}
      </Sheet>
    </>
  );
}
