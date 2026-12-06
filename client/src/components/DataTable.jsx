// A table of items: one column per entry in `columns`, plus "#" first and an optional actions column.
//
//   columns = [{ field: 'price', label: 'Price', format: euros }, { label: 'Table', render: item => <select/> }]
//   - format(value, item) turns the value into text
//   - render(item) returns any element (e.g. a <select> in the cell)
// React escapes every value it renders, so data from the API is never read as HTML.
export default function DataTable({ columns, rows, actions }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">#</th>
            {columns.map(column => <th scope="col" key={column.label}>{column.label}</th>)}
            {actions && <th scope="col">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map(item => (
            <tr key={item.id}>
              <td>{item.id}</td>
              {columns.map(column => (
                <td key={column.label}>{cellContent(column, item)}</td>
              ))}
              {actions && <td className="actions">{actions(item)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function cellContent(column, item) {
  if (column.render) return column.render(item);
  const value = item[column.field];
  return column.format ? column.format(value, item) : value;
}
