import { clsx } from '../../utils/format';

/**
 * Responsive table: a real <table> from md up, stacked cards on phones.
 * columns: [{ key, header, cell(row), primary?, hideMobile?, className? }]
 */
export default function DataTable({ columns, rows, onRowClick, rowKey = (r) => r.id, className }) {
  const primary = columns.find((c) => c.primary) || columns[0];
  return (
    <div className={className}>
      <div className="hidden overflow-x-auto rounded-2xl border border-line bg-surface shadow-card md:block">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="border-b border-line bg-surface-2/70 text-xs uppercase tracking-wide text-subtle"><tr>{columns.map((c) => <th key={c.key} scope="col" className={clsx('px-4 py-3 font-semibold', c.className)}>{c.header}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={rowKey(r)} onClick={onRowClick ? () => onRowClick(r) : undefined} onKeyDown={onRowClick ? (e) => e.key === 'Enter' && onRowClick(r) : undefined} tabIndex={onRowClick ? 0 : undefined} className={clsx(onRowClick && 'cursor-pointer transition hover:bg-surface-2/70 focus:bg-surface-2/70 focus:outline-none')}>
                {columns.map((c) => <td key={c.key} className={clsx('px-4 py-3 align-middle', c.className)}>{c.cell(r)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="space-y-3 md:hidden">
        {rows.map((r) => (
          <li key={rowKey(r)}>
            <div onClick={onRowClick ? () => onRowClick(r) : undefined} className={clsx('rounded-2xl border border-line bg-surface p-4 shadow-card', onRowClick && 'cursor-pointer active:bg-surface-2')}>
              <div className="mb-2">{primary.cell(r)}</div>
              <dl className="space-y-1.5">{columns.filter((c) => c !== primary && !c.hideMobile).map((c) => <div key={c.key} className="flex items-center justify-between gap-3 text-sm"><dt className="shrink-0 text-xs font-medium text-subtle">{c.header}</dt><dd className="min-w-0 text-right">{c.cell(r)}</dd></div>)}</dl>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
