/**
 * The otter mascot, cut from the design art into two layers (scripts/cut-otter.py) so it can
 * move: the head (with headphones) sits behind the body and paws and tilts around the neck.
 *
 *   idle     breathes slowly and dozes, with a drifting "z"
 *   working  bobs its head to the music; notes rise from the headphones
 *   happy    a little hop with sparkles (a task was just finished)
 *
 * Motion is CSS only (transforms), and stops under prefers-reduced-motion.
 */
export type OtterMood = 'idle' | 'working' | 'happy';

function Note({ className }: { className: string }) {
  return (
    <svg className={`otter-note ${className}`} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M9.5 17.5a3 3 0 1 1-2-2.83V5.2l11-2.2v12.5a3 3 0 1 1-2-2.83V7.4l-7 1.4z"
        fill="currentColor"
      />
    </svg>
  );
}

function Sparkle({ className }: { className: string }) {
  return (
    <svg className={`otter-spark ${className}`} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 2c.7 5 2.9 7.3 8 8-5.1.7-7.3 3-8 8-.7-5-2.9-7.3-8-8 5.1-.7 7.3-3 8-8z"
        fill="currentColor"
      />
    </svg>
  );
}

export default function Otter({
  mood = 'idle',
  working,
  laptop = false,
  effects = true,
  className = '',
}: {
  mood?: OtterMood;
  /** Shorthand for mood="working" (or idle). */
  working?: boolean;
  /** The otter-at-the-laptop scene of the focus card. */
  laptop?: boolean;
  /** Notes, "z" and sparkles around the otter. */
  effects?: boolean;
  className?: string;
}) {
  const m: OtterMood = working === undefined ? mood : working ? 'working' : 'idle';
  if (laptop)
    return (
      <div className={`hero-scene ${m} ${className}`} role="img" aria-label="Rái cá đang làm việc">
        <img src="./art/otter/hero.png" alt="" draggable={false} />
        {effects && m === 'working' && (
          <div className="otter-fx" aria-hidden="true">
            <Note className="n1" />
            <Note className="n2" />
            <Note className="n3" />
          </div>
        )}
      </div>
    );
  return (
    <div
      className={`otter-rig ${m} ${className}`}
      role="img"
      aria-label={m === 'working' ? 'Rái cá đang nghe nhạc' : 'Rái cá đeo tai nghe'}
    >
      <div className="otter-breath">
        <img className="otter-head" src="./art/otter/pet-head.png" alt="" draggable={false} />
        <img className="otter-body" src="./art/otter/pet-body.png" alt="" draggable={false} />
      </div>
      {effects && (
        <div className="otter-fx" aria-hidden="true">
          {m === 'working' && (
            <>
              <Note className="n1" />
              <Note className="n2" />
              <Note className="n3" />
            </>
          )}
          {m === 'idle' && (
            <>
              <i className="otter-z z1">z</i>
              <i className="otter-z z2">z</i>
            </>
          )}
          {m === 'happy' && (
            <>
              <Sparkle className="s1" />
              <Sparkle className="s2" />
              <Sparkle className="s3" />
            </>
          )}
        </div>
      )}
    </div>
  );
}
