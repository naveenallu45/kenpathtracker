import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

function StatGrid({ report }) {
  return (
    <div className="stat-row">
      <div className="stat-item">
        <span className="stat-label">Highest</span>
        <span className="stat-value">
          {report.highest}
          <small>mg/dl</small>
        </span>
      </div>
      <div className="stat-item">
        <span className="stat-label">Lowest</span>
        <span className="stat-value">
          {report.lowest}
          <small>mg/dl</small>
        </span>
      </div>
      <div className="stat-item">
        <span className="stat-label">Average</span>
        <span className="stat-value">
          {report.average}
          <small>mg/dl</small>
        </span>
      </div>
      <div className="stat-item">
        <span className="stat-label">Readings</span>
        <span className="stat-value">{report.count}</span>
      </div>
    </div>
  );
}

function EmptyReport({ report }) {
  return (
    <div className="empty compact">
      <p>No readings in this period.</p>
      <p className="muted">{report?.rangeLabel}</p>
    </div>
  );
}

export function ReportsView({ data, loading, error }) {
  if (error) return <div className="alert">{error}</div>;
  if (loading) return <p className="muted">Loading reports…</p>;
  if (!data) return null;

  const chartData = data.chartPoints || [];
  const daily = data.daily;
  const mtd = data.monthToDate;
  const monthly = data.monthly;

  return (
    <div className="reports-layout">
      <section className="report-panel report-panel-daily">
        <div className="report-panel-head">
          <div>
            <p className="report-kicker">Daily</p>
            <h2>{daily.rangeLabel}</h2>
          </div>
        </div>

        {daily.count === 0 ? (
          <EmptyReport report={daily} />
        ) : (
          <>
            <StatGrid report={daily} />
            <div className="daily-list">
              <h4>Readings on this day</h4>
              <ul>
                {daily.readings.map((r) => (
                  <li key={r.id}>
                    <span>{r.timeSlotLabel}</span>
                    <strong>
                      {r.value} <span className="unit">mg/dl</span>
                    </strong>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </section>

      <div className="report-summary-row">
        <section className="report-panel">
          <div className="report-panel-head">
            <div>
              <p className="report-kicker">Month to date</p>
              <h2>{mtd.rangeLabel}</h2>
            </div>
          </div>
          {mtd.count === 0 ? <EmptyReport report={mtd} /> : <StatGrid report={mtd} />}
        </section>

        <section className="report-panel">
          <div className="report-panel-head">
            <div>
              <p className="report-kicker">Previous month</p>
              <h2>{monthly.rangeLabel}</h2>
            </div>
          </div>
          {monthly.count === 0 ? (
            <EmptyReport report={monthly} />
          ) : (
            <StatGrid report={monthly} />
          )}
        </section>
      </div>

      <section className="report-panel">
        <div className="report-panel-head">
          <div>
            <p className="report-kicker">Trend</p>
            <h2>Month-to-date chart</h2>
          </div>
        </div>

        {chartData.length === 0 ? (
          <div className="empty compact">
            <p>No data to chart for this month yet.</p>
          </div>
        ) : (
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e3ebe6" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12, fill: '#667872' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={['auto', 'auto']}
                  tick={{ fontSize: 12, fill: '#667872' }}
                  axisLine={false}
                  tickLine={false}
                  width={40}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 10,
                    border: '1px solid #e3ebe6',
                    boxShadow: '0 8px 24px rgba(18,32,27,0.08)',
                    fontSize: 13,
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: 13, paddingTop: 8 }}
                  iconType="circle"
                />
                <Line
                  type="monotone"
                  dataKey="morning"
                  name="Morning"
                  stroke="#0d6b57"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  connectNulls
                />
                <Line
                  type="monotone"
                  dataKey="after_breakfast"
                  name="After breakfast"
                  stroke="#c45c2a"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  connectNulls
                />
                <Line
                  type="monotone"
                  dataKey="after_lunch"
                  name="After lunch"
                  stroke="#2f5d8a"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  connectNulls
                />
                <Line
                  type="monotone"
                  dataKey="after_dinner"
                  name="After dinner"
                  stroke="#6b4f7a"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  connectNulls
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}
