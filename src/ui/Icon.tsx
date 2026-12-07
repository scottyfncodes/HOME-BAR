/** Line icons in the handbook's hand: 24 px grid, 1.6 px stroke, round caps. */
const PATHS = {
  bar: 'M9 3h6M10 3v4.2c0 .8-.3 1.5-.8 2.1L8 10.8c-.6.8-1 1.8-1 2.8V20a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-6.4c0-1-.4-2-1-2.8l-1.2-1.5c-.5-.6-.8-1.3-.8-2.1V3M7 15h10',
  make: 'M5 4h14l-7 8zM12 12v8M8 20h8M15 7.5 18.500 3',
  explore: 'M4 5.5C6.500 4.500 9.500 4.700 12 6c2.500-1.300 5.500-1.500 8-.5V19c-2.500-1-5.500-.8-8 .5-2.500-1.300-5.500-1.500-8-.5zM12 6v13.500',
  favorites: 'M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  check: 'M5 12.500 10 17.500 19 7',
  close: 'M6 6l12 12M18 6 6 18',
  back: 'M14.500 5 8 12l6.500 7',
  forward: 'M9.500 5 16 12l-6.500 7',
  swap: 'M4 8h13l-3-3M20 16H7l3 3',
  list: 'M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01',
  star: 'M12 3.800l2.500 5.200 5.700.8-4.100 4 1 5.700-5.100-2.700-5.100 2.700 1-5.700-4.100-4 5.700-.8z',
  sliders: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.500V12l3 2',
  trash: 'M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13',
  share: 'M12 15V4M8 7.500 12 4l4 3.500M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7',
  pen: 'M15.500 4.500l4 4L9 19H5v-4zM13 7l4 4',
  up: 'M6 15l6-6 6 6',
  down: 'M6 9l6 6 6-6',
  awake: 'M12 16.500a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9zM12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 24, filled = false }: { name: IconName; size?: number; filled?: boolean }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" width={size} height={size} fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={PATHS[name]} />
    </svg>
  );
}
