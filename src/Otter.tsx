import { useId } from 'react';
export default function Otter({
  working = false,
  laptop = false,
  className = '',
}: {
  working?: boolean;
  laptop?: boolean;
  className?: string;
}) {
  const id = useId().replace(/:/g, '');
  return (
    <svg
      viewBox="0 0 340 270"
      fill="none"
      className={`otter ${working ? 'working' : ''} ${className}`}
      aria-label="Rái cá nhỏ đeo tai nghe"
      role="img"
    >
      <defs>
        <linearGradient
          id={`${id}body`}
          x1="145"
          y1="80"
          x2="192"
          y2="241"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#D2A17C" />
          <stop offset=".55" stopColor="#B17C58" />
          <stop offset="1" stopColor="#87583F" />
        </linearGradient>
        <radialGradient
          id={`${id}face`}
          cx="0"
          cy="0"
          r="1"
          gradientTransform="translate(160 117) rotate(90) scale(101 104)"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#FFE2BE" />
          <stop offset=".65" stopColor="#F1CCAA" />
          <stop offset="1" stopColor="#CF9B75" />
        </radialGradient>
        <linearGradient
          id={`${id}headphones`}
          x1="80"
          y1="48"
          x2="259"
          y2="167"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#D4E8E5" />
          <stop offset=".4" stopColor="#6F9C9F" />
          <stop offset="1" stopColor="#335D65" />
        </linearGradient>
        <linearGradient
          id={`${id}paw`}
          x1="120"
          y1="184"
          x2="126"
          y2="238"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#D8AA86" />
          <stop offset="1" stopColor="#9F6C4F" />
        </linearGradient>
        <linearGradient
          id={`${id}laptop`}
          x1="173"
          y1="160"
          x2="267"
          y2="259"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#DFE6DD" />
          <stop offset="1" stopColor="#9EB5B0" />
        </linearGradient>
        <filter
          id={`${id}shadow`}
          x="0"
          y="0"
          width="340"
          height="280"
          filterUnits="userSpaceOnUse"
        >
          <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#233E3E" floodOpacity=".22" />
        </filter>
      </defs>
      <ellipse cx="174" cy="244" rx="126" ry="15" fill="#213F42" opacity=".14" />
      <g filter={`url(#${id}shadow)`}>
        <path d="M240 196C295 180 319 212 303 232C290 251 245 241 220 229" fill="#A27050" />
        <path
          d="M90 167C59 192 62 232 92 242C129 253 219 254 247 234C272 216 258 181 239 165Z"
          fill={`url(#${id}body)`}
        />
        <ellipse cx="162" cy="192" rx="65" ry="46" fill="#D6AD89" />
        <ellipse cx="97" cy="95" rx="25" ry="24" fill="#AB7856" />
        <ellipse cx="97" cy="96" rx="14" ry="14" fill="#D9A58A" />
        <ellipse cx="238" cy="96" rx="24" ry="24" fill="#AB7856" />
        <ellipse cx="238" cy="96" rx="13" ry="14" fill="#D9A58A" />
        <path
          d="M88 130C85 90 111 57 164 56C218 54 250 90 249 130C248 171 216 194 167 194C117 194 89 174 88 130Z"
          fill={`url(#${id}body)`}
        />
        <path
          d="M101 128C102 101 123 83 144 94C160 103 171 101 185 94C209 83 235 102 238 129C245 163 216 186 167 185C122 185 96 165 101 128Z"
          fill={`url(#${id}face)`}
        />
        <path
          d="M116 121Q126 111 137 121M193 121Q204 111 215 121"
          stroke="#5D3D32"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <ellipse cx="119" cy="140" rx="15" ry="8" fill="#E8A394" opacity=".65" />
        <ellipse cx="214" cy="140" rx="15" ry="8" fill="#E8A394" opacity=".65" />
        <ellipse cx="152" cy="145" rx="22" ry="18" fill="#FFE2BE" />
        <ellipse cx="181" cy="145" rx="22" ry="18" fill="#FFE2BE" />
        <path
          d="M157 132C160 128 174 128 178 132C181 136 173 143 167 143C162 143 154 137 157 132Z"
          fill="#654435"
        />
        <path
          d="M167 142V150M154 152Q161 158 167 150Q174 158 181 152"
          stroke="#77513E"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <g stroke="#80533D" strokeWidth="1.7" strokeLinecap="round" opacity=".65">
          <path d="M130 145L95 140M130 151L94 154M203 145L237 140M204 151L239 154" />
        </g>
        <path
          d="M79 117C78 72 112 37 164 36C222 33 257 68 258 117"
          stroke="#345C64"
          strokeWidth="15"
          strokeLinecap="round"
        />
        <path
          d="M80 113C81 68 114 38 165 38C214 37 251 67 256 111"
          stroke={`url(#${id}headphones)`}
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M96 67C116 45 145 38 168 39"
          stroke="#EDF5EE"
          strokeWidth="3"
          strokeLinecap="round"
          opacity=".75"
        />
        <rect
          x="67"
          y="104"
          width="29"
          height="54"
          rx="14.5"
          transform="rotate(-12 67 104)"
          fill="#3E646A"
        />
        <rect
          x="68"
          y="105"
          width="20"
          height="47"
          rx="10"
          transform="rotate(-12 68 105)"
          fill={`url(#${id}headphones)`}
        />
        <rect
          x="242"
          y="99"
          width="29"
          height="54"
          rx="14.5"
          transform="rotate(12 242 99)"
          fill="#365B62"
        />
        <rect
          x="250"
          y="104"
          width="20"
          height="47"
          rx="10"
          transform="rotate(12 250 104)"
          fill={`url(#${id}headphones)`}
        />
        <path
          d="M119 181C96 175 82 189 84 210C85 228 102 233 116 220L132 201"
          fill={`url(#${id}paw)`}
        />
        <path
          d="M214 181C236 178 249 192 245 211C242 229 223 232 213 218L199 201"
          fill={`url(#${id}paw)`}
        />
        <ellipse
          cx="119"
          cy="230"
          rx="32"
          ry="19"
          transform="rotate(-12 119 230)"
          fill={`url(#${id}paw)`}
        />
        <ellipse
          cx="207"
          cy="230"
          rx="32"
          ry="19"
          transform="rotate(12 207 230)"
          fill={`url(#${id}paw)`}
        />
        <g stroke="#855D46" strokeWidth="2" strokeLinecap="round">
          <path d="M101 234L103 241M111 231L113 241M121 230L124 240M204 231L202 241M214 232L212 242M224 235L222 242" />
        </g>
      </g>
      {laptop && (
        <g filter={`url(#${id}shadow)`}>
          <path
            d="M160 179Q160 173 167 172L289 159Q298 158 296 167L281 242L154 247Z"
            fill={`url(#${id}laptop)`}
            stroke="#E7EEE5"
            strokeWidth="2"
          />
          <path
            d="M128 244L280 240L299 249Q301 252 296 254L150 259Q142 259 137 255Z"
            fill="#DCE5DC"
          />
          <path
            d="M219 202C224 191 231 192 230 198C228 203 224 208 221 210L218 217L213 218L215 210C212 204 216 200 219 202Z"
            fill="#DB976F"
          />
          <path d="M156 248L271 244" stroke="#899E98" strokeWidth="2" />
        </g>
      )}
      {working && (
        <g className="music-notes" fill="#F5C89C">
          <path d="M284 63V44L300 40V59H296V47L288 49V64Z" />
          <circle cx="282" cy="64" r="5" />
          <circle cx="294" cy="60" r="5" />
          <path d="M51 86L48 72L59 67L62 81L58 83L56 74L53 76L55 85Z" />
        </g>
      )}
    </svg>
  );
}
