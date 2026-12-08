// The built-in tasks' 3D icons, cut out of the reference art onto transparent backgrounds
// (scripts/cut-icons.py), so they sit cleanly on light and dark panels alike.
const icons: Record<string, string> = {
  '💻': 'laptop',
  '📖': 'book-red',
  '📙': 'book-orange',
  '🏋️': 'dumbbell',
  '🪷': 'lotus',
  '🎨': 'palette',
  '🎵': 'music',
  '☕': 'coffee',
};
export default function TaskGlyph({ icon }: { icon: string }) {
  const file = icons[icon];
  // Other emoji are drawn by the system emoji font.
  if (!file)
    return (
      <span className="task-emoji" aria-hidden="true">
        {icon}
      </span>
    );
  return <img className="task-glyph" src={`./art/icons/${file}.png`} alt="" draggable={false} />;
}
