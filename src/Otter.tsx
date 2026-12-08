export type OtterMood = 'idle' | 'working' | 'happy';

export default function Otter({
  mood = 'idle',
  laptop = false,
  playful = false,
}: {
  mood?: OtterMood;
  laptop?: boolean;
  playful?: boolean;
}) {
  if (laptop) {
    return (
      <div className="hero-scene">
        <img className="hero-props" src="./art/clay/desk-props.webp" alt="" draggable={false} />
        <img className="hero-otter" src="./art/clay/otter-laptop.webp" alt="" draggable={false} />
      </div>
    );
  }

  return (
    <div className={`otter-rig ${mood}`} aria-hidden="true">
      <div className="otter-sprite">
        <img
          className={playful ? 'otter-body' : undefined}
          src="./art/clay/otter.webp"
          alt=""
          draggable={false}
        />
        {playful && (
          <div className="otter-head">
            <img src="./art/clay/otter.webp" alt="" draggable={false} />
          </div>
        )}
      </div>
      {playful && mood === 'working' && (
        <div className="otter-notes">
          <img src="./art/clay/icons/music.webp" alt="" draggable={false} />
          <img src="./art/clay/icons/music.webp" alt="" draggable={false} />
        </div>
      )}
      {mood === 'happy' && (
        <div className="otter-celebration">
          <img src="./art/clay/spark.webp" alt="" draggable={false} />
          <img src="./art/clay/spark.webp" alt="" draggable={false} />
        </div>
      )}
    </div>
  );
}
