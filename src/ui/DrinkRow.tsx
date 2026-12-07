import { Link, useLocation } from 'react-router-dom';
import type { CocktailMatch } from '../domain/matching.ts';
import type { Cocktail } from '../domain/schema.ts';
import { useAppState } from '../store/app.ts';
import { Icon } from './Icon.tsx';
import { Plate } from './Plate.tsx';
import { ingredientLine, METHOD_NAMES, needsLine, statusLabel, swapLine } from './words.ts';

interface Props {
  c: Cocktail;
  match: CocktailMatch;
  /** `make`: the line under the name says why the drink is in its list. `library`: it lists the ingredients and the margin says whether you can make it. */
  variant: 'make' | 'library';
}

/** One ruled line of the index: plate, name, what is in it, and a margin note. */
export function DrinkRow({ c, match, variant }: Props) {
  const favorite = useAppState().favorites.includes(c.id);
  // The recipe page keeps the section it was opened from lit in the navigation.
  const from = '/' + (useLocation().pathname.split('/')[1] ?? '');
  const reason = variant === 'make' && match.bucket === 'twist' ? <span className="row__swap">{swapLine(match)}</span>
    : variant === 'make' && match.bucket !== 'ready' ? <span className="row__need">{needsLine(match)}</span>
    : <span className="row__of">{ingredientLine(c)}</span>;
  return (
    <li className="row">
      <Link to={`/drinks/${c.id}`} state={{ from: from === '/drinks' ? undefined : from }}>
        <span className="thumb"><Plate c={c} /></span>
        <span className="row__what">
          <span className="row__name">{c.name}{c.via === 'original' && <span className="row__mark" title="Home Bar Original"><span className="vh">, a </span>Original</span>}{favorite && <span className="row__fav" title="Favorite"><Icon name="favorites" size={14} filled /><span className="vh">, a favorite</span></span>}</span>
          {reason}
        </span>
        <span className="row__meta">
          {variant === 'library'
            ? <span className={`status status--${match.bucket}`}>{match.bucket === 'ready' && <Icon name="check" size={14} />}{statusLabel(match)}</span>
            : <span>{METHOD_NAMES[c.method]}</span>}
          <span className="row__min">{c.minutes} min</span>
        </span>
      </Link>
    </li>
  );
}
