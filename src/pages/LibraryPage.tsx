import { useState } from 'react';
import {
  Check,
  MoreHorizontal,
  Pencil,
  ChartNoAxesColumnIncreasing,
  Archive,
  Trash2,
  Clock3,
  Plus,
  Minus,
} from 'lucide-react';
import { durationText, type Snapshot } from '../../shared/model';
import type { Editor, Run, Confirm } from '../types';
import { TaskIcon, PopupMenu } from '../components/ui';
import { addFromLibrary, removeOnePart } from '../libraryParts';

export default function LibraryPage({
  state,
  search,
  clearSearch,
  run,
  edit,
  confirm,
  notify,
  onStats,
}: {
  state: Snapshot;
  search: string;
  clearSearch: () => void;
  run: Run;
  edit: (e: Editor) => void;
  confirm: Confirm;
  notify: (text: string, undo?: () => void) => void;
  onStats: (id: string) => void;
}) {
  const [archived, setArchived] = useState(false);
  const [menu, setMenu] = useState('');
  async function add(id: string, name: string) {
    const added = await addFromLibrary(state, run, id);
    if (added)
      notify(`Đã thêm ${name} vào hôm nay`, () => {
        void run({ type: 'daily.remove', id: added });
      });
  }
  const items = state.library.filter(
    (t) =>
      t.archived === archived &&
      t.name.toLocaleLowerCase('vi').includes(search.toLocaleLowerCase('vi')),
  );
  return (
    <div className="library-page">
      <div className="library-grid">
        {items.map((t) => {
          const count = state.tasks.filter(
            (d) => d.date === state.today && !d.removed && d.libraryId === t.id,
          ).length;
          return (
            <article
              className="library-card panel"
              key={t.id}
              onContextMenu={(e) => {
                e.preventDefault();
                setMenu(t.id);
              }}
            >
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
                      ...(archived
                        ? []
                        : [
                            {
                              label: count ? 'Thêm một lần nữa' : 'Thêm vào hôm nay',
                              icon: <Plus size={14} />,
                              action: () => void add(t.id, t.name),
                            },
                            ...(count
                              ? [
                                  {
                                    label: 'Bỏ một lần khỏi hôm nay',
                                    icon: <Minus size={14} />,
                                    action: () => removeOnePart(state, run, confirm, t.id, t.name),
                                  },
                                ]
                              : []),
                          ]),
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
                aria-label={archived ? `Khôi phục ${t.name}` : `Thêm ${t.name} vào hôm nay`}
                title={
                  archived ? 'Khôi phục vào kho' : count ? 'Thêm một lần nữa' : 'Thêm vào hôm nay'
                }
                onClick={async () => {
                  if (archived) await run({ type: 'library.archive', id: t.id, archived: false });
                  else await add(t.id, t.name);
                }}
              >
                <TaskIcon task={t} />
                <h3>{t.name}</h3>
                <p>
                  <Clock3 size={12} />
                  {t.duration ? `Mặc định ${durationText(t.duration * 60000)}` : 'Linh hoạt'}
                </p>
                {count > 0 && !archived && (
                  <i className="card-added" title={`Đã thêm ${count} lần vào hôm nay`}>
                    <Check size={11} strokeWidth={3} />
                    {count > 1 ? `Hôm nay ×${count}` : 'Đã thêm'}
                  </i>
                )}
              </button>
            </article>
          );
        })}
      </div>
      {!items.length && (
        <div className="small-empty">
          {search ? (
            <>
              Không tìm thấy “{search}”.{' '}
              <button className="text-button" onClick={clearSearch}>
                Xóa tìm kiếm
              </button>
            </>
          ) : archived ? (
            'Chưa có công việc lưu trữ.'
          ) : (
            'Nhấn + để tạo công việc đầu tiên.'
          )}
        </div>
      )}
      {(archived || state.library.some((t) => t.archived)) && (
        <button className="archive-link" onClick={() => setArchived(!archived)}>
          <Archive size={13} />
          {archived
            ? 'Quay lại kho công việc'
            : `Đã lưu trữ (${state.library.filter((t) => t.archived).length})`}
        </button>
      )}
    </div>
  );
}
