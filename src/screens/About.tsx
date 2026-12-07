import { useRef, useState } from 'react';
import { LIBRARY } from '../data/library.ts';
import { STOCKABLE } from '../domain/ingredients.ts';
import { SUBSTITUTIONS } from '../domain/substitutions.ts';
import { dispatch, store, useAppState } from '../store/app.ts';
import { initialState, parseState } from '../store/state.ts';
import { actions } from '../store/store.ts';
import { Byline, Wordmark } from '../ui/Brand.tsx';
import { announce, BackBar, Screen } from '../ui/Screen.tsx';

export function About() {
  const state = useAppState();
  const file = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [setAside, setSetAside] = useState(() => store.rejected());
  const iba = LIBRARY.filter((c) => c.iba).length;
  const originals = LIBRARY.filter((c) => c.via === 'original').length;

  const say = (ok: boolean, text: string) => { setMessage({ ok, text }); announce(text); };
  const exportData = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `home-bar-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    say(true, 'Saved a copy of your shelf, lists, notes and recipes.');
  };
  const saveSetAside = () => {
    if (setAside === null) return;
    const url = URL.createObjectURL(new Blob([setAside], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'home-bar-unreadable-copy.json';
    link.click();
    URL.revokeObjectURL(url);
    say(true, 'Saved the unreadable copy as a file.');
  };
  const discardSetAside = () => {
    store.discardRejected();
    setSetAside(null);
    say(true, 'The unreadable copy is gone.');
  };
  const importData = async (picked: File | undefined) => {
    if (!picked) return;
    try {
      if (picked.size > 2_000_000) throw new Error('too large');
      const next = parseState(JSON.parse(await picked.text()));
      dispatch(actions.replaceAll({ ...next, onboarded: true }));
      say(true, `Restored: ${next.bar.length} on the shelf, ${next.favorites.length} favorites, ${next.made.length} in the log, ${next.recipes.length} of your own recipes.`);
    } catch {
      say(false, 'That file is not a Home Bar backup, so nothing was changed.');
    } finally {
      if (file.current) file.current.value = '';
    }
  };
  const reset = () => {
    dispatch(actions.replaceAll({ ...initialState(state.units), onboarded: true }));
    setConfirming(false);
    say(true, 'Everything erased. The shelf is empty.');
  };

  return (
    <Screen name="about" title="About">
      <BackBar to="/" label="Back" />
      <header className="pagehead">
        <h1><span className="vh">About Home Bar</span><img className="about__logo" src="/assets/brand/logo.svg" alt="" width="565" height="132" /></h1>
        <p className="pagehead__sub">Your ingredients determine your possibilities.</p>
      </header>

      <section>
        <div className="sec"><h2>Measures</h2></div>
        <div className="setting">
          <p>Show recipes in</p>
          <div className="seg" role="group" aria-label="Units">
            <button type="button" aria-pressed={state.units === 'oz'} onClick={() => dispatch(actions.setUnits('oz'))}>Ounces</button>
            <button type="button" aria-pressed={state.units === 'ml'} onClick={() => dispatch(actions.setUnits('ml'))}>Millilitres</button>
          </div>
        </div>
        <p className="note">Recipes are kept in millilitres. One ounce is taken as 30 ml, the bar convention.</p>
      </section>

      <section>
        <div className="sec"><h2>Your data</h2></div>
        <div className="prose">
          <p>Your shelf, lists, log, notes and own recipes are kept on this device only. There is no account, nothing is sent anywhere, and Home Bar works without a connection once it has loaded.</p>
          {!store.persisted() && <p className="note note--warn">This browser is not letting Home Bar save, so changes will be lost when the tab closes.</p>}
        </div>
        {setAside !== null && (
          <div className="prose">
            <p className="note note--warn">What this browser had saved for Home Bar could not be read, so the app started fresh. The unreadable copy has been kept.</p>
            <p className="actions">
              <button type="button" className="btn btn--quiet" onClick={saveSetAside}>Save that copy as a file</button>
              <button type="button" className="btn btn--quiet" onClick={discardSetAside}>Discard it</button>
            </p>
          </div>
        )}
        <p className="actions">
          <button type="button" className="btn btn--quiet" onClick={exportData}>Save a backup</button>
          <button type="button" className="btn btn--quiet" onClick={() => file.current?.click()}>Restore a backup</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => void importData(e.target.files?.[0])} />
          {confirming
            ? <><button type="button" className="btn btn--danger" onClick={reset}>Yes, erase everything</button><button type="button" className="btn btn--quiet" onClick={() => setConfirming(false)}>Keep it</button></>
            : <button type="button" className="btn btn--quiet" onClick={() => setConfirming(true)}>Erase everything</button>}
        </p>
        {message && <p className={`note${message.ok ? '' : ' note--warn'}`} role="status">{message.text}</p>}
      </section>

      <section>
        <div className="sec"><h2>How matching works</h2></div>
        <div className="prose">
          <p>Nothing here guesses. A recipe line counts as on your shelf only when you have that ingredient, a declared kind of it (London dry for gin), or what it is made from (limes for lime juice).</p>
          <p>A drink is <b>Ready to Pour</b> when every required line is covered that way. It is <b>With a Twist</b> when a listed stand-in covers the rest, and the page says what changes. It is <b>Almost There</b> when one or two things are missing. Garnishes and optional ingredients never hold a drink back.</p>
          <p>Expand Your Bar adds each bottle you lack to your shelf in turn and counts the drinks that become Ready to Pour. The numbers are worked out from your shelf every time.</p>
        </div>
      </section>

      <section>
        <div className="sec"><h2>The library</h2></div>
        <div className="prose">
          <p>{LIBRARY.length} cocktails (your own recipes are not counted here), {iba} of them official International Bartenders Association recipes, drawn from {STOCKABLE.length} ingredients and {SUBSTITUTIONS.length} stand-in rules.</p>
          <p>Recipe facts (ingredients and measures) come from the open <a href="https://github.com/bar-assistant/data" rel="noopener" target="_blank">Bar Assistant data set</a> (MIT licence) and from recipes entered by hand; each recipe page names its publisher. IBA recipes were checked against the published IBA specification, and every correction is listed on its page.</p>
          <p>{originals > 0 && <>{originals} drinks are <b>Home Bar Originals</b>: created for this handbook where no reliable published recipe was available. They are marked as originals everywhere they appear, carry no history and never borrow a published drink's name. </>}Descriptions, methods and classifications are written by Home Bar. History notes are summarised from the linked Wikipedia articles and old bar books, and appear only where the record is solid.</p>
          <p>The pictures are drawn by the app from each recipe's own glass, ice, color and garnish. There are no photographs, so no picture can show something the recipe does not say.</p>
          <p>Type: Fraunces and Instrument Sans, both under the SIL Open Font License.</p>
        </div>
      </section>

      <section>
        <div className="sec"><h2>A word on drinking</h2></div>
        <div className="prose"><p>Strength figures are estimates after dilution. Measure, sip, and look after your guests; the alcohol-free drinks here are made with the same care as the rest.</p></div>
      </section>

      <footer className="about__foot">
        <Wordmark />
        <Byline />
      </footer>
    </Screen>
  );
}
