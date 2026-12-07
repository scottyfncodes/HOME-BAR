import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { cocktail } from '../data/library.ts';
import { asLine, stepsOf, type MyRecipe } from '../domain/myRecipes.ts';
import { GLASS_NAMES } from '../domain/search.ts';
import { linesByStepNamed } from '../domain/steps.ts';
import { formatMeasure } from '../domain/units.ts';
import { dispatch, useAppState } from '../store/app.ts';
import { actions } from '../store/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { Measure } from '../ui/Measure.tsx';
import { announce, BackBar, Screen } from '../ui/Screen.tsx';
import { dayOf, ICE_NAMES, plural } from '../ui/words.ts';
import { BartenderView, servingsParam } from './Bartender.tsx';
import { NotFound } from './NotFound.tsx';

/** Where a personal recipe lives. My Recipes hang off My Bar. */
export const myRecipePath = (id: string) => `/bar/recipes/${id}`;

function useMyRecipe(): MyRecipe | undefined {
  const id = useParams().id;
  return useAppState().recipes.find((r) => r.id === id);
}

export function MyRecipePage() {
  const r = useMyRecipe();
  return r ? <Page key={r.id} r={r} /> : <NotFound what="That recipe" />;
}

/** The line under a personal recipe's title: where it came from. */
function Lineage({ r }: { r: MyRecipe }) {
  if (!r.basedOn) return null;
  const source = cocktail(r.basedOn.id);
  return (
    <p className="recipe__aka" data-lineage="">
      A variation of {source ? <Link to={`/drinks/${source.id}`}>{source.name}</Link> : <>{r.basedOn.name}, no longer in the library</>}
    </p>
  );
}

function Page({ r }: { r: MyRecipe }) {
  const units = useAppState().units;
  const navigate = useNavigate();
  const [servings, setServings] = useState(r.serves);
  const [confirming, setConfirming] = useState(false);
  const steps = stepsOf(r);
  const lines = r.lines.map(asLine);
  const scale = servings / r.serves;
  const mark = r.basedOn ? 'My Variation' : 'My Recipe';

  const remove = () => {
    dispatch(actions.deleteRecipe(r.id));
    announce(`${r.name} deleted.`);
    navigate('/bar', { replace: true });
  };

  return (
    <Screen name="my-recipe" title={r.name}>
      <BackBar to="/bar" label="Back">
        <Link className="toggle" to={`${myRecipePath(r.id)}/edit`} data-action="edit"><Icon name="pen" size={20} />Edit</Link>
      </BackBar>

      <div className="recipe">
        <header className="recipe__head recipe__head--mine">
          <div>
            <h1>{r.name}</h1>
            <p className="recipe__mark" data-mine="">{mark}</p>
            <Lineage r={r} />
            {r.description && <p className="lead">{r.description}</p>}
            <p className="recipe__facts">
              {[r.glass && GLASS_NAMES[r.glass], plural(r.lines.length, 'ingredient'), r.serves > 1 && `Serves ${r.serves}`].filter(Boolean).join(' · ')}
            </p>
          </div>
        </header>

        <div className="recipe__body">
          <div className="recipe__main">
            <section aria-labelledby="ingredients">
              <div className="sec sec--tools">
                <h2 id="ingredients">Ingredients</h2>
                <div className="tools">
                  <div className="stepper" role="group" aria-label="Servings">
                    <button type="button" onClick={() => setServings((n) => Math.max(1, n - 1))} disabled={servings === 1} aria-label="Fewer servings"><Icon name="minus" size={20} /></button>
                    <output aria-live="polite">{plural(servings, 'serving')}</output>
                    <button type="button" onClick={() => setServings((n) => Math.min(24, n + 1))} disabled={servings === 24} aria-label="More servings"><Icon name="plus" size={20} /></button>
                  </div>
                  <div className="seg" role="group" aria-label="Units">
                    {(['oz', 'ml'] as const).map((u) => <button type="button" key={u} aria-pressed={units === u} onClick={() => dispatch(actions.setUnits(u))}>{u}</button>)}
                  </div>
                </div>
              </div>
              {r.lines.length === 0 ? <p className="note">No ingredients yet. <Link to={`${myRecipePath(r.id)}/edit`}>Add some</Link>.</p> : (
                <ul className="measures" data-measures="">
                  {r.lines.map((l, i) => (
                    <li key={i} className="mline">
                      <Measure className="mline__amt" text={formatMeasure(lines[i]!, units, scale)} />
                      <span className="mline__what"><span>{l.name}</span>{l.optional && <i> optional</i>}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section aria-labelledby="method">
              <div className="sec"><h2 id="method">Method</h2></div>
              {steps.length > 0 ? <ol className="steps">{steps.map((s, i) => <li key={i}>{s}</li>)}</ol> : <p className="note">No method written down yet.</p>}
              {r.lines.length > 0 && (
                <p className="actions">
                  <Link className="btn btn--primary" to={`${myRecipePath(r.id)}/make${servings !== r.serves ? `?servings=${servings}` : ''}`}>Start Bartender Mode</Link>
                </p>
              )}
            </section>
          </div>

          <div className="recipe__side">
            <section aria-labelledby="service">
              <div className="sec"><h2 id="service">Service</h2></div>
              <dl className="facts">
                <div><dt>Glass</dt><dd>{r.glass ? GLASS_NAMES[r.glass] : 'Not set'}</dd></div>
                <div><dt>Ice</dt><dd>{r.ice ? ICE_NAMES[r.ice] : 'Not set'}</dd></div>
                <div><dt>Garnish</dt><dd>{r.garnish ?? 'None'}</dd></div>
                <div><dt>Serves</dt><dd>{r.serves}</dd></div>
              </dl>
            </section>

            <section aria-labelledby="notes">
              <div className="sec"><h2 id="notes">Your notes</h2></div>
              {r.notes ? <p className="mynotes">{r.notes}</p> : <p className="note">None yet.</p>}
            </section>
          </div>

          <footer className="provenance recipe__wide">
            <p>
              {r.basedOn
                ? <>Your variation, kept on this device only. The library recipe it started from is unchanged.</>
                : <>Your recipe, kept on this device only.</>}
              {' '}Written {dayOf(r.created)}{dayOf(r.updated) !== dayOf(r.created) && <>, changed {dayOf(r.updated)}</>}.
            </p>
            <p className="actions">
              {confirming
                ? <><button type="button" className="btn btn--danger" data-action="confirm-delete" onClick={remove}>Yes, delete it</button><button type="button" className="btn btn--quiet" onClick={() => setConfirming(false)}>Keep it</button></>
                : <button type="button" className="btn btn--quiet" data-action="delete" onClick={() => setConfirming(true)}><Icon name="trash" size={20} />Delete this recipe</button>}
            </p>
          </footer>
        </div>
      </div>
    </Screen>
  );
}

export function MyBartender() {
  const r = useMyRecipe();
  return r ? <MyBartenderPage key={r.id} r={r} /> : <main className="solo"><NotFound what="That recipe" /></main>;
}

function MyBartenderPage({ r }: { r: MyRecipe }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const servings = servingsParam(params, r.serves);
  const steps = useMemo(() => stepsOf(r), [r]);
  const lines = useMemo(() => r.lines.map(asLine), [r]);
  const perStep = useMemo(() => linesByStepNamed(steps, r.lines), [steps, r]);
  return (
    <BartenderView
      name={r.name}
      steps={steps}
      lines={lines}
      names={r.lines.map((l) => l.name)}
      perStep={perStep}
      servings={servings}
      scale={servings / r.serves}
      kit={[['Glass', r.glass && GLASS_NAMES[r.glass]], ['Ice', r.ice && ICE_NAMES[r.ice]], ['Garnish', r.garnish]]}
      closeTo={myRecipePath(r.id)}
      onFinish={() => navigate(myRecipePath(r.id), { replace: true })}
    />
  );
}
