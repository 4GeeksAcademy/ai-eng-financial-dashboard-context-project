interface ChartDataTableColumn<Row> {
  header: string
  render: (row: Row) => string
}

interface ChartDataTableProps<Row> {
  caption: string
  rowHeader: string
  rows: Row[]
  getRowLabel: (row: Row) => string
  columns: ChartDataTableColumn<Row>[]
}

// Text alternative for an SVG chart (WCAG 1.1.1, "complex image"): the same
// values as a table, visually hidden but read by screen readers.
export function ChartDataTable<Row>({
  caption,
  rowHeader,
  rows,
  getRowLabel,
  columns,
}: ChartDataTableProps<Row>) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">{rowHeader}</th>
          {columns.map((column) => (
            <th key={column.header} scope="col">
              {column.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={getRowLabel(row)}>
            <th scope="row">{getRowLabel(row)}</th>
            {columns.map((column) => (
              <td key={column.header}>{column.render(row)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
