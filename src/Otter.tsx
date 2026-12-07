import { useId } from 'react';
/** The reference's original 3D art, rendered through a cropped viewport. */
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
  if (laptop)
    return (
      <svg
        viewBox="0 0 185 126"
        className={`otter hero-art ${className}`}
        role="img"
        aria-label="Rái cá 3D đang làm việc"
      >
        <image href="./art/padtracker-reference.png" x="-338" y="-92" width="1536" height="1024" />
      </svg>
    );
  return (
    <svg
      viewBox="0 0 230 145"
      className={`otter ${working ? 'working' : ''} ${className}`}
      role="img"
      aria-label="Rái cá 3D đeo tai nghe"
    >
      <defs>
        <clipPath id={id}>
          <path d="M16 105C16 92 27 82 39 77C31 68 36 47 46 37C50 35 55 34 58 34C65 16 88 10 111 10C146 10 173 28 178 56C187 60 191 82 185 97C203 98 216 109 219 126L220 141C211 129 199 124 188 119C176 115 164 115 152 117C147 124 127 125 112 120L98 115C81 119 61 118 50 113C40 108 25 105 16 105Z" />
        </clipPath>
      </defs>
      <image
        href="./art/padtracker-reference.png"
        x="-908"
        y="-738"
        width="1536"
        height="1024"
        clipPath={`url(#${id})`}
      />
    </svg>
  );
}
