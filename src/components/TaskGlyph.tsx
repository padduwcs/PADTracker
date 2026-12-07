const sprites: Record<string, [number, number, number, number]> = {
  '💻': [1020, 110, 56, 52],
  '📖': [1144, 110, 58, 52],
  '📙': [1267, 110, 58, 52],
  '🏋️': [1394, 110, 62, 52],
  '🪷': [1016, 236, 64, 46],
  '🎨': [1146, 237, 58, 46],
  '🎵': [1269, 237, 58, 47],
  '☕': [1396, 239, 61, 45],
};
export default function TaskGlyph({ icon }: { icon: string }) {
  const sprite = sprites[icon];
  // Emoji the reference art has no 3D sprite for: lifted with light and shadow to sit beside them.
  if (!sprite) return <span className="task-emoji">{icon}</span>;
  const [x, y, w, h] = sprite;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="task-glyph" aria-hidden="true">
      <image href="./art/padtracker-reference.png" x={-x} y={-y} width="1536" height="1024" />
    </svg>
  );
}
