import { useState } from 'react';
import {
  Archive,
  Search,
  X,
  MoreHorizontal,
  Pencil,
  ChartNoAxesColumnIncreasing,
  Trash2,
  RotateCcw,
  Check,
  Plus,
  Library,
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
      <div className="page-toolbar">
        <div className="segmented">
          <button className={!archived ? 'active' : ''} onClick={() => setArchived(false)}>
            Tất cả công việc <span>{state.library.filter((t) => !t.archived).length}</span>
          </button>
          <button className={archived ? 'active' : ''} onClick={() => setArchived(true)}>
            <Archive size={14} />
            Đã lưu trữ
          </button>
        </div>
        <label className="search-box">
          <Search size={17} />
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
      </div>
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
                  <MoreHorizontal size={20} />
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
                            detail:
                              'Công việc sẽ được xóa khỏi kho. Các bản sao trong ngày và toàn bộ lịch sử được giữ nguyên.',
                            action: () => run({ type: 'library.delete', id: t.id }),
                          }),
                      },
                    ]}
                  />
                )}
              </div>
              <TaskIcon task={t} />
              <h3>{t.name}</h3>
              <p>Mặc định: {t.duration ? durationText(t.duration * 60000) : 'Linh hoạt'}</p>
              <button
                className={`card-add ${added ? 'is-added' : ''}`}
                disabled={added && !archived}
                onClick={async () => {
                  if (archived) {
                    await run({ type: 'library.archive', id: t.id, archived: false });
                  } else if (await run({ type: 'daily.add', libraryId: t.id }))
                    notify(`Đã thêm ${t.name} vào hôm nay.`);
                }}
              >
                {archived ? (
                  <RotateCcw size={14} />
                ) : added ? (
                  <Check size={14} />
                ) : (
                  <Plus size={14} />
                )}{' '}
                {archived ? 'Khôi phục' : added ? 'Đã có trong hôm nay' : 'Thêm vào hôm nay'}
              </button>
            </article>
          );
        })}
        <button className="new-task-card" onClick={() => edit({ scope: 'library' })}>
          <div>
            <Plus size={26} />
          </div>
          <strong>Thêm điều bạn muốn làm</strong>
          <span>Một công việc, nhiều ngày sử dụng</span>
        </button>
      </div>
      {!items.length && (
        <p className="small-empty">
          {search
            ? 'Không tìm thấy công việc phù hợp.'
            : archived
              ? 'Chưa có công việc được lưu trữ.'
              : 'Kho công việc đang trống. Hãy tạo việc đầu tiên.'}
        </p>
      )}
      <div className="library-bottom-note">
        <Library size={18} />
        <p>Kho lưu những việc bạn muốn quay lại. Chỉ thêm vào hôm nay khi bạn sẵn sàng.</p>
      </div>
    </div>
  );
}
