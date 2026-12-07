import { Link } from 'react-router-dom';
import { Empty, Screen } from '../ui/Screen.tsx';

export function NotFound({ what = 'That page' }: { what?: string }) {
  return (
    <Screen name="not-found" title="Not found">
      <Empty lead title={`${what} is not in the handbook`}>
        <p className="lead">The link may be old, or mistyped. Your shelf and your notes are safe.</p>
        <p className="actions">
          <Link className="btn btn--primary" to="/explore">Search the library</Link>
          <Link className="btn btn--quiet" to="/">Go to Make</Link>
        </p>
      </Empty>
    </Screen>
  );
}
