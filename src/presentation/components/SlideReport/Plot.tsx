import type { SlideReportPage } from './types'

const ink = 'var(--report-accent-text, var(--accent))'
const fills = [ink, '#739477', '#bd8a48', '#6788a0']
const format = (value: number) => String(Number(value.toPrecision(12)))

/** A trend or stacked count chart for reports. Keep raw values available at small widths. */
export function Plot({ page }: { page: Extract<SlideReportPage, { type: 'trend' | 'bars' }> }) {
  const trend = page.type === 'trend'
  const series = !trend && page.series?.length ? page.series : [page.unit || '数值']
  const data = page.rows.map(([label, ...cells]) => {
    const values = cells.map((cell) => (String(cell).trim() ? Number(cell) : NaN))
    return { label, values, total: values.reduce((a, b) => a + b, 0) }
  })
  if (
    !data.length ||
    series.length > fills.length ||
    data.some((d) => d.values.length !== series.length || !Number.isFinite(d.total) || d.values.some((n) => n < 0))
  ) {
    return <p role="status">请填写非负数值，每行与系列一一对应，最多四个系列。</p>
  }

  const max = Math.max(...data.map((d) => d.total)) || 1
  const step = max >= 4 ? Math.ceil(max / 4) : max / 4
  const width = 1200,
    bottom = 370
  const slot = (width - 144) / data.length
  // Reserve enough vertical room for wrapped category names, including explicit breaks.
  const labelSize = slot < 90 ? 17 : 20
  const columns = Math.max(1, Math.floor((slot - 6) / labelSize))
  const lines = data.map(({ label }) =>
    label.split('\n').flatMap((part) => {
      const chars = Array.from(part)
      return Array.from({ length: Math.ceil(chars.length / columns) }, (_, i) =>
        chars.slice(i * columns, (i + 1) * columns).join('')
      )
    })
  )
  const height = 435 + 24 * (Math.max(1, ...lines.map((row) => row.length)) - 1)
  const bar = Math.min(slot * 0.6, 72)
  const x = (i: number) => 104 + (i + 0.5) * slot
  const y = (v: number) => bottom - (v / step) * 72
  const label = (i: number) => data[i].label + ' ' + series.map((name, j) => name + ' ' + data[i].values[j]).join('，')
  return (
    <>
      <svg className="report-plot" viewBox={'0 0 1200 ' + height} role="img" aria-label={page.title}>
        <title>{page.title}</title>
        <desc>{data.map((_, i) => label(i)).join('。')}</desc>
        <g fill="var(--ink)" fontSize={20}>
          <text x={32} y={26}>
            {page.unit}
          </text>
          {series.length > 1 &&
            series.map((name, i) => (
              <g key={i} transform={'translate(' + (width - (series.length - i) * 200) + ' 9)'}>
                <rect width={17} height={17} rx={2} fill={fills[i]} />
                <text x={26} y={16}>
                  {name}
                </text>
              </g>
            ))}
          {[0, 1, 2, 3, 4].map((tick) => (
            <g key={tick} transform={'translate(0 ' + y(step * tick) + ')'}>
              <line x1={96} x2={1168} stroke="var(--line)" />
              <text x={84} y={7} textAnchor="end">
                {format(step * tick)}
              </text>
            </g>
          ))}
          {trend && (
            <polyline
              points={data.map((d, i) => x(i) + ',' + y(d.total)).join(' ')}
              stroke={ink}
              fill="none"
              strokeWidth={4}
              strokeLinejoin="round"
            />
          )}
          {data.map((d, i) => (
            <g key={i}>
              <title>{label(i)}</title>
              {trend ? (
                <circle cx={x(i)} cy={y(d.total)} r={6} fill={ink} />
              ) : (
                d.values.map((v, j) => {
                  const base = d.values.slice(0, j).reduce((a, b) => a + b, 0)
                  return (
                    <rect
                      key={j}
                      x={x(i) - bar / 2}
                      y={y(base + v)}
                      width={bar}
                      height={y(base) - y(base + v)}
                      fill={fills[j]}
                    />
                  )
                })
              )}
            </g>
          ))}
          {data.map((d, i) => (
            <g key={i} textAnchor="middle">
              <text
                x={x(i)}
                y={y(d.total) - 15}
                fontSize={24}
                fontWeight={600}
                paintOrder="stroke"
                stroke="var(--paper)"
                strokeWidth={6}
              >
                {format(d.total)}
              </text>
              <text x={x(i)} y={408} fontSize={labelSize}>
                {lines[i].map((line, j) => (
                  <tspan key={j} x={x(i)} dy={j ? 24 : 0}>
                    {line}
                  </tspan>
                ))}
              </text>
            </g>
          ))}
        </g>
      </svg>
      <table className="report-plot-data" aria-label={page.title}>
        <thead>
          <tr>
            <th scope="col">项目</th>
            {series.map((name, i) => (
              <th key={i} scope="col">
                {name}
              </th>
            ))}
            {series.length > 1 && <th scope="col">合计</th>}
          </tr>
        </thead>
        <tbody>
          {data.map((d, i) => (
            <tr key={i}>
              <th scope="row">{d.label}</th>
              {d.values.map((v, j) => (
                <td key={j}>{format(v)}</td>
              ))}
              {series.length > 1 && <td>{format(d.total)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
