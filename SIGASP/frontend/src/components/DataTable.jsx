export function DataTable({ columns, rows, data, emptyMessage = "Aucune donnee disponible.", isLoading = false, onEdit, onDelete }) {
  const tableRows = rows ?? data ?? [];
  const hasActions = Boolean(onEdit || onDelete);
  const totalColumns = columns.length + (hasActions ? 1 : 0);

  return (
    <div className="overflow-hidden rounded-[28px] bg-white shadow-lg">
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              {columns.map((column) => (
                <th key={column.key} className="px-5 py-4 font-medium">
                  {column.label || column.header || column.key}
                </th>
              ))}
              {hasActions && (
                <th className="px-5 py-4 font-medium">Actions</th>
              )}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr className="border-t border-slate-100">
                <td className="px-5 py-8 text-center text-slate-400" colSpan={totalColumns}>
                  Chargement en cours...
                </td>
              </tr>
            ) : tableRows.length ? (
              tableRows.map((row, index) => (
                <tr key={row.id || index} className="border-t border-slate-100 hover:bg-slate-50">
                  {columns.map((column) => (
                    <td key={column.key} className="px-5 py-4 text-slate-700">
                      {column.render ? column.render(row[column.key], row) : row[column.key]}
                    </td>
                  ))}
                  {hasActions && (
                    <td className="px-5 py-4 text-slate-700">
                      <div className="flex flex-wrap gap-2">
                        {onEdit && (
                          <button
                            type="button"
                            onClick={() => onEdit(row)}
                            className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                          >
                            Modifier
                          </button>
                        )}
                        {onDelete && (
                          <button
                            type="button"
                            onClick={() => onDelete(row)}
                            className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                          >
                            Supprimer
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            ) : (
              <tr className="border-t border-slate-100">
                <td className="px-5 py-8 text-center text-slate-400" colSpan={totalColumns}>
                  {emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
