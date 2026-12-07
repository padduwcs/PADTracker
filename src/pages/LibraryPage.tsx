import { useState } from 'react';
import {
  Search,
  X,
  MoreHorizontal,
  Pencil,
  ChartNoAxesColumnIncreasing,
  Archive,
  Trash2,
  Check,
} from 'lucide-react';
import { durationText, type Snapshot } from '../../shared/model';
import type { Editor, Run, Confirm } from '../types';
import { TaskIcon, PopupMenu } from '../components/ui';

export default function LibraryPage({
  state,
  run,
  edit,
  confirm,
  notify,
  onStats,
}: {
  state: Snapshot;
  run: Run;
  edit: (e: Editor) => void;
  confirm: Confirm;
  notify: (s: string) => void;
  onStats: (id: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [archived, setArchived] = useState(false);
  const [menu, setMenu] = useState('');
  const items = state.library.filter(
    (t) =>
      t.archived === archived &&
      t.name.toLocaleLowerCase('vi').includes(search.toLocaleLowerCase('vi')),
  );
  return (
    <div className="library-page">
      <label className="search-box library-search">
        <Search size={16} />
        <input
          placeholder="Tìm công việc…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search && (
          <button aria-label="Xóa tìm kiếm" onClick={() => setSearch('')}>
            <X size={14} />
          </button>
        )}
      </label>
      <div className="library-grid">
        {items.map((t) => {
          const added = state.tasks.some(
            (d) => d.date === state.today && !d.removed && d.libraryId === t.id,
          );
          return (
            <article className="library-card panel" key={t.id}>
              <div className="menu-holder card-menu">
                <button
                  className="icon-button"
                  aria-label={`Tùy chọn ${t.name}`}
                  onClick={() => setMenu(menu === t.id ? '' : t.id)}
                >
                  <MoreHorizontal size={19} />
                </button>
                {menu === t.id && (
                  <PopupMenu
                    close={() => setMenu('')}
                    items={[
                      {
                        label: 'Chỉnh sửa',
                        icon: <Pencil size={14} />,
                        action: () => edit({ scope: 'library', task: t }),
                      },
                      {
                        label: 'Xem thống kê',
                        icon: <ChartNoAxesColumnIncreasing size={14} />,
                        action: () => onStats(t.id),
                      },
                      {
                        label: archived ? 'Khôi phục vào kho' : 'Lưu trữ',
                        icon: <Archive size={14} />,
                        action: () => {
                          void run({ type: 'library.archive', id: t.id, archived: !archived });
                        },
                      },
                      {
                        label: 'Xóa công việc',
                        icon: <Trash2 size={14} />,
                        danger: true,
                        action: () =>
                          confirm({
                            title: `Xóa “${t.name}”?`,
                            detail: 'Các công việc trong ngày và lịch sử vẫn được giữ lại.',
                            action: () => run({ type: 'library.delete', id: t.id }),
                          }),
                      },
                    ]}
                  />
                )}
              </div>
              <button
                className="card-content"
                aria-label={
                  archived
                    ? `Khôi phục ${t.name}`
                    : added
                      ? `${t.name} đã có trong hôm nay`
                      : `Thêm ${t.name} vào hôm nay`
                }
                title={
                  archived
                    ? 'Khôi phục vào kho'
                    : added
                      ? 'Đã có trong hôm nay'
                      : 'Thêm vào hôm nay'
                }
                disabled={added && !archived}
                onClick={async () => {
                  if (archived) await run({ type: 'library.archive', id: t.id, archived: false });
                  else if (await run({ type: 'daily.add', libraryId: t.id }))
                    notify(`Đã thêm ${t.name} vào hôm nay.`);
                }}
              >
                <TaskIcon task={t} />
                <h3>{t.name}</h3>
                <p>Mặc định: {t.duration ? durationText(t.duration * 60000) : 'Linh hoạt'}</p>
              </button>
              {added && !archived && (
                <span className="card-added">
                  <Check size={11} />
                  Đã có trong hôm nay
                </span>
              )}
            </article>
          );
        })}
      </div>
      {!items.length && (
        <div className="small-empty">
          {search
            ? 'Không tìm thấy công việc.'
            : archived
              ? 'Chưa có công việc lưu trữ.'
              : 'Nhấn + để tạo công việc đầu tiên.'}
        </div>
      )}
      <button className="archive-link" onClick={() => setArchived(!archived)}>
        <Archive size={13} />
        {archived
          ? 'Quay lại kho công việc'
          : `Đã lưu trữ (${state.library.filter((t) => t.archived).length})`}
      </button>
    </div>
  );
}
