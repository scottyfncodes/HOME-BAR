import { useState } from 'react';
import { Link } from 'react-router-dom';
import { dispatch, useAppState, useShelf } from '../store/app.ts';
import { actions } from '../store/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { announce, BackBar, Empty, Screen } from '../ui/Screen.tsx';
import { nameOf, plural } from '../ui/words.ts';

export function Shopping() {
  const state = useAppState();
  const shelf = useShelf();
  const [copied, setCopied] = useState(false);
  const custom = new Map(state.custom.map((c) => [c.id, c.name]));
  const unlocks = new Map(shelf.suggestions().map((u) => [u.ingredient, u.unlocks.length]));
  const items = state.shopping.map((id) => ({ id, name: custom.get(id) ?? nameOf(id), n: unlocks.get(id) ?? 0 }));

  const share = async () => {
    const text = `Home Bar shopping list\n${items.map((i) => `- ${i.name}`).join('\n')}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Home Bar shopping list', text });
      else {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        announce('Shopping list copied.');
      }
    } catch { /* the person closed the share sheet */ }
  };
  const bought = (id: string, name: string) => {
    dispatch(actions.addToBar([id]));
    announce(`${name} is on your shelf.`);
  };

  return (
    <Screen name="shopping" title="Shopping list">
      <BackBar to="/bar" label="My Bar" />
      <header className="pagehead">
        <h1>Shopping list</h1>
        {items.length > 0 && <p className="pagehead__sub">Tick a bottle when you have bought it and it moves to your shelf.</p>}
      </header>
      {items.length === 0 ? (
        <Empty title="Nothing to buy yet">
          <p className="lead">Bottles you add from a recipe or from Expand Your Bar are kept here, ready for the shop.</p>
          <p className="actions"><Link className="btn btn--primary" to="/bar/expand">See what to buy next</Link></p>
        </Empty>
      ) : (
        <>
          <ul className="checks">
            {items.map((i) => (
              <li key={i.id} className="check">
                <label>
                  <input type="checkbox" checked={false} onChange={() => bought(i.id, i.name)} />
                  <span className="check__name">{i.name}{i.n > 0 && <small>Makes {plural(i.n, 'more drink')} ready to pour</small>}</span>
                </label>
                <button type="button" className="iconbtn" aria-label={`Remove ${i.name} from the list`} onClick={() => dispatch(actions.toggleShopping(i.id))}><Icon name="close" size={20} /></button>
              </li>
            ))}
          </ul>
          <p className="actions">
            <button type="button" className="btn btn--quiet" onClick={share}><Icon name="share" size={20} />{copied ? 'Copied' : 'Share or copy'}</button>
            <button type="button" className="btn btn--quiet" onClick={() => dispatch(actions.clearShopping())}>Clear the list</button>
          </p>
        </>
      )}
    </Screen>
  );
}
