import { Link } from 'react-router-dom';

/** The coupe mark from the app icon, sized by its container. */
export function Mark() {
  return (
    <svg className="mark" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <path d="M12 30H100C100 62.950 78.880 75.760 56 75.760C33.120 75.760 12 62.950 12 30Z" fill="var(--ox)" />
      <path d="M18.860 42.360H93.140C90.500 60.160 73.600 69.350 56 69.350C38.400 69.350 21.500 60.160 18.860 42.360Z" fill="var(--liquid)" />
      <rect x="53.100" y="74.760" width="5.810" height="36.320" fill="var(--ox)" />
      <path d="M30.480 114.660C30.480 110.430 45.790 108.320 56 108.320C66.210 108.320 81.520 110.430 81.520 114.660Z" fill="var(--ox)" />
      <circle cx="97.600" cy="27.200" r="16" fill="var(--paper)" />
      <circle cx="97.600" cy="27.200" r="12.200" fill="var(--rind)" />
      <circle cx="97.600" cy="27.200" r="8.700" fill="var(--flesh)" />
      <path d="M90 27.200H105.200M93.800 20.620 101.400 33.780M101.400 20.620 93.800 33.780" stroke="var(--rind)" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="97.600" cy="27.200" r="1.600" fill="var(--rind)" />
    </svg>
  );
}

export function Wordmark({ to = '/' }: { to?: string }) {
  return (
    <Link className="wordmark" to={to} aria-label="Home Bar, home">
      <Mark />
      <span className="wordmark__text" aria-hidden="true">Home <em>Bar</em></span>
    </Link>
  );
}

/** The maker's credit: quiet, in the colophon. */
export function Byline() {
  return (
    <p className="haveanapp-byline" data-haveanapp="">
      Made by <a className="haveanapp-byline__by" href="https://haveanapp.com" rel="noopener" target="_blank">HaveAnApp</a>
    </p>
  );
}
