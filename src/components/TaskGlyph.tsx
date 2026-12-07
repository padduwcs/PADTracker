import { useId } from 'react';

/** Soft object illustrations for the starter library; custom emoji remain supported. */
export default function TaskGlyph({ icon }: { icon: string }) {
  const id = useId().replace(/:/g, '');
  if (!['💻', '📖', '📙', '🏋️', '🪷', '🎨', '🎵', '☕'].includes(icon)) return <>{icon}</>;
  const paint = (name: string) => `url(#${id}-${name})`;
  return (
    <svg viewBox="0 0 72 72" fill="none" aria-hidden="true" className="task-glyph">
      <defs>
        <linearGradient
          id={`${id}-teal`}
          x1="13"
          y1="10"
          x2="54"
          y2="60"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#B2DBD6" />
          <stop offset=".45" stopColor="#77A7AA" />
          <stop offset="1" stopColor="#426F79" />
        </linearGradient>
        <linearGradient
          id={`${id}-screen`}
          x1="22"
          y1="15"
          x2="43"
          y2="48"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#D5E9DF" />
          <stop offset="1" stopColor="#97BDBB" />
        </linearGradient>
        <linearGradient
          id={`${id}-peach`}
          x1="20"
          y1="17"
          x2="52"
          y2="53"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#FFD5B1" />
          <stop offset=".5" stopColor="#FFB183" />
          <stop offset="1" stopColor="#E9845C" />
        </linearGradient>
        <linearGradient
          id={`${id}-coral`}
          x1="20"
          y1="15"
          x2="50"
          y2="57"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#FFCEAF" />
          <stop offset=".45" stopColor="#FDA07D" />
          <stop offset="1" stopColor="#DD7656" />
        </linearGradient>
        <linearGradient
          id={`${id}-rose`}
          x1="23"
          y1="15"
          x2="46"
          y2="60"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#FFE5D9" />
          <stop offset=".5" stopColor="#F5B5AD" />
          <stop offset="1" stopColor="#DC8685" />
        </linearGradient>
        <linearGradient
          id={`${id}-ivory`}
          x1="20"
          y1="23"
          x2="49"
          y2="63"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#FFFAED" />
          <stop offset=".45" stopColor="#F0E3D0" />
          <stop offset="1" stopColor="#B79E8A" />
        </linearGradient>
        <linearGradient
          id={`${id}-blue`}
          x1="23"
          y1="17"
          x2="53"
          y2="61"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#B4C5ED" />
          <stop offset=".45" stopColor="#879ED5" />
          <stop offset="1" stopColor="#566CA8" />
        </linearGradient>
        <filter id={`${id}-shadow`} x="-30%" y="-30%" width="160%" height="180%">
          <feDropShadow dx="0" dy="3" stdDeviation="1.5" floodColor="#665440" floodOpacity=".2" />
        </filter>
      </defs>
      <g filter={paint('shadow')}>
        {icon === '💻' && (
          <>
            <path d="M29 49H43L45 57H27L29 49Z" fill={paint('teal')} />
            <path d="M25 56H47C50 56 51 59 48 60H24C21 59 22 56 25 56Z" fill="#8BA9A6" />
            <rect x="9" y="14" width="54" height="37" rx="7" fill="#416B76" />
            <rect
              x="10"
              y="12"
              width="52"
              height="37"
              rx="7"
              fill={paint('teal')}
              stroke="#B9D7CF"
              strokeWidth="1.3"
            />
            <rect
              x="15"
              y="17"
              width="42"
              height="26"
              rx="3"
              fill={paint('screen')}
              stroke="#4D7D82"
              strokeWidth="1.5"
            />
            <path
              d="M19 19H52"
              stroke="#F1F7E8"
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity=".7"
            />
            <path d="M16 45H56" stroke="#DAE6D9" opacity=".7" />
          </>
        )}
        {(icon === '📖' || icon === '📙') && (
          <>
            <path
              d="M8 22C8 18 15 16 23 17C29 17 33 20 36 23C40 20 45 17 53 17C61 17 65 20 65 23V56C54 52 44 52 36 58C28 53 19 52 8 56V22Z"
              fill={icon === '📖' ? '#D97550' : '#DF9347'}
            />
            <path
              d="M9 20C18 16 27 18 35 23V53C27 48 19 49 9 52V20Z"
              fill={paint(icon === '📖' ? 'coral' : 'peach')}
              stroke="#FFD8B8"
              strokeWidth="1"
            />
            <path
              d="M63 20C54 16 45 18 37 23V53C45 48 54 49 63 52V20Z"
              fill={paint(icon === '📖' ? 'coral' : 'peach')}
              stroke="#FFDCC0"
              strokeWidth="1"
            />
            <path
              d="M36 25V55"
              stroke={icon === '📖' ? '#C86C4C' : '#D88C43'}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M13 23C21 21 27 23 31 25M13 46C21 44 27 46 31 48M42 25C48 22 54 22 59 23"
              stroke="#FFF0D2"
              strokeWidth="1"
              strokeLinecap="round"
              opacity=".55"
            />
          </>
        )}
        {icon === '🏋️' && (
          <>
            <rect
              x="18"
              y="32"
              width="36"
              height="9"
              rx="4.5"
              fill={paint('teal')}
              stroke="#C1D7D0"
            />
            <rect x="4" y="29" width="7" height="15" rx="3" fill="#74989E" />
            <rect x="61" y="29" width="7" height="15" rx="3" fill="#74989E" />
            <rect
              x="9"
              y="22"
              width="10"
              height="30"
              rx="4"
              fill={paint('teal')}
              stroke="#9BC0BD"
            />
            <rect
              x="18"
              y="17"
              width="9"
              height="40"
              rx="4"
              fill={paint('teal')}
              stroke="#B3D0C8"
            />
            <rect
              x="45"
              y="17"
              width="9"
              height="40"
              rx="4"
              fill={paint('teal')}
              stroke="#B3D0C8"
            />
            <rect
              x="54"
              y="22"
              width="10"
              height="30"
              rx="4"
              fill={paint('teal')}
              stroke="#9BC0BD"
            />
            <path
              d="M21 22V48M48 22V48M12 27V44M57 27V44"
              stroke="#D5E8DB"
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity=".55"
            />
          </>
        )}
        {icon === '🪷' && (
          <>
            <path
              d="M36 55C16 62 4 47 6 34C21 33 35 39 36 55Z"
              fill={paint('rose')}
              stroke="#F7C9BA"
            />
            <path
              d="M36 55C56 62 68 47 66 34C51 33 37 39 36 55Z"
              fill={paint('rose')}
              stroke="#F7C9BA"
            />
            <path
              d="M36 54C18 52 12 36 18 22C31 26 39 40 36 54Z"
              fill={paint('rose')}
              stroke="#FFE7D7"
            />
            <path
              d="M36 54C54 52 60 36 54 22C41 26 33 40 36 54Z"
              fill={paint('rose')}
              stroke="#FFE7D7"
            />
            <path
              d="M36 56C19 43 24 24 36 14C48 25 53 44 36 56Z"
              fill={paint('rose')}
              stroke="#FFEADD"
              strokeWidth="1.2"
            />
            <path
              d="M36 21C32 31 31 40 35 49"
              stroke="#FFF3E9"
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity=".6"
            />
          </>
        )}
        {icon === '🎨' && (
          <>
            <path
              d="M57 23C43 6 15 17 9 35C2 56 27 65 43 56C52 50 38 42 46 38C52 35 65 34 57 23Z"
              fill={paint('peach')}
              stroke="#FFDDC0"
              strokeWidth="1.2"
            />
            <ellipse cx="41" cy="29" rx="5" ry="4" transform="rotate(-20 41 29)" fill="#B47B57" />
            <circle cx="22" cy="28" r="4" fill="#E28B72" />
            <circle cx="16" cy="39" r="4" fill="#7EA9A1" />
            <circle cx="23" cy="50" r="4" fill="#D4A46C" />
            <circle cx="33" cy="21" r="3" fill="#9EAFBF" />
            <path d="M37 49L58 19L62 22L41 52Z" fill="#D69359" />
            <path d="M58 20L63 12L65 12L63 23Z" fill="#9B6651" />
            <path d="M40 49L59 23" stroke="#FFDBAF" strokeWidth="1.2" />
          </>
        )}
        {icon === '🎵' && (
          <>
            <path
              d="M28 22L59 16V51H52V27L35 31V56H28V22Z"
              fill={paint('blue')}
              stroke="#AFC2E6"
              strokeWidth="1.1"
            />
            <path d="M32 23L56 19" stroke="#DAE2F5" strokeWidth="1.5" strokeLinecap="round" />
            <ellipse
              cx="24"
              cy="56"
              rx="11"
              ry="7"
              transform="rotate(-18 24 56)"
              fill={paint('blue')}
              stroke="#9DB4DF"
            />
            <ellipse
              cx="49"
              cy="51"
              rx="10"
              ry="7"
              transform="rotate(-18 49 51)"
              fill={paint('blue')}
              stroke="#9DB4DF"
            />
          </>
        )}
        {icon === '☕' && (
          <>
            <ellipse cx="34" cy="59" rx="25" ry="5" fill="#D9C7B1" />
            <path d="M52 28C71 22 69 49 54 47" stroke="#C6AE96" strokeWidth="7" />
            <path d="M52 27C68 23 67 45 55 44" stroke="#F1E4D1" strokeWidth="3" />
            <path
              d="M10 27H57L53 47C49 62 19 62 15 47L10 27Z"
              fill={paint('ivory')}
              stroke="#EEE3D0"
            />
            <ellipse cx="33.5" cy="27" rx="23.5" ry="8" fill="#FAF0DE" stroke="#D3BDA4" />
            <ellipse cx="33.5" cy="28" rx="19" ry="5" fill="#896B56" />
            <path
              d="M16 27C22 23 39 21 49 26"
              stroke="#BE9B76"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M18 35L21 45"
              stroke="#FFF8EA"
              strokeWidth="2"
              strokeLinecap="round"
              opacity=".85"
            />
          </>
        )}
      </g>
    </svg>
  );
}
