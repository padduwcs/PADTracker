export default function Otter({ laptop = false }: { laptop?: boolean }) {
  if (laptop) {
    return (
      <div className="hero-scene">
        <img className="hero-props" src="./art/clay/desk-props.webp" alt="" draggable={false} />
        <img className="hero-otter" src="./art/clay/otter-laptop.webp" alt="" draggable={false} />
      </div>
    );
  }

  return <img className="otter-rig" src="./art/clay/otter.webp" alt="" draggable={false} />;
}
