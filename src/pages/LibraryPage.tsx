import { useState } from 'react';
import {
  MoreHorizontal,
  Pencil,
  ChartNoAxesColumnIncreasing,
  Archive,
  ArchiveRestore,
  Trash2,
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
  const addedToday = new Set(
    state.tasks.filter((t) => t.date === state.today && !t.removed).map((t) => t.libraryId),
  );
  return (
    <div className="library-page">
      <div className="library-grid">
        {items.map((t) => {
          return (
            <article
              className="library-card panel"
              key={t.id}
              onContextMenu={(e) => {
                e.preventDefault();
                setMenu(t.id);
              }}
            >
              <div className="card-details">
                <TaskIcon task={t} />
                <div>
                  <h3 title={t.name}>{t.name}</h3>
                  <p>{t.duration ? durationText(t.duration * 60000) : 'Linh hoạt'}</p>
                </div>
              </div>
              <button
                className="icon-button card-action"
                aria-label={archived ? `Khôi phục ${t.name}` : `Thêm ${t.name} vào hôm nay`}
                title={archived ? 'Khôi phục' : 'Thêm vào hôm nay'}
                onClick={() =>
                  archived
                    ? run({ type: 'library.archive', id: t.id, archived: false })
                    : add(t.id, t.name)
                }
              >
                {archived ? <ArchiveRestore size={16} /> : <Plus size={17} />}
              </button>
              <div className="menu-holder card-menu">
                <button
                  className="icon-button"
                  aria-label={`Tùy chọn ${t.name}`}
                  aria-expanded={menu === t.id}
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
                              label: 'Thêm vào hôm nay',
                              icon: <Plus size={14} />,
                              action: () => void add(t.id, t.name),
                            },
                            ...(addedToday.has(t.id)
                              ? [
                                  {
                                    label: 'Bỏ khỏi hôm nay',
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
            'Chưa có công việc trong kho.'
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
