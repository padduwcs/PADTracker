/** The whole character moves together so the headphones and paws stay aligned. */
export type OtterMood = 'idle' | 'working' | 'happy';

export default function Otter({
  mood = 'idle',
  laptop = false,
}: {
  mood?: OtterMood;
  laptop?: boolean;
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
      <img className="otter-sprite" src="./art/clay/otter.webp" alt="" draggable={false} />
      {mood === 'happy' && (
        <div className="otter-celebration">
          <img src="./art/clay/spark.webp" alt="" draggable={false} />
          <img src="./art/clay/spark.webp" alt="" draggable={false} />
        </div>
      )}
    </div>
  );
}
