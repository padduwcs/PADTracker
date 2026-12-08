// Keep the persisted emoji keys so existing tasks pick up the new artwork.
export const taskStickers: Readonly<Record<string, string>> = {
  '💻': 'laptop',
  '📖': 'book-red',
  '📙': 'book-orange',
  '🏋️': 'dumbbell',
  '🪷': 'lotus',
  '🎨': 'palette',
  '🎵': 'music',
  '☕': 'coffee',
  '📝': 'note',
  '🚶': 'walk',
  '🧹': 'broom',
  '🎯': 'target',
  '🌱': 'seedling',
  '🧠': 'brain',
  '🎸': 'guitar',
  '🍳': 'cooking',
};
export default function TaskGlyph({ icon }: { icon: string }) {
  const file = Object.hasOwn(taskStickers, icon) ? taskStickers[icon] : undefined;
  // Other emoji are drawn by the system emoji font.
  if (!file)
    return (
      <span className="task-emoji" aria-hidden="true">
        {icon}
      </span>
    );
  return (
    <img className="task-glyph" src={`./art/clay/icons/${file}.webp`} alt="" draggable={false} />
  );
}
