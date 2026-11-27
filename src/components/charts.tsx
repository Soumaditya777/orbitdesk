import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatCompactCurrency, formatCompactNumber, formatCurrency, formatNumber } from '@/lib/utils'

export const CHART_COLORS = ['#2563eb', '#7c3aed', '#0891b2', '#d97706', '#94a3b8']

const axisProps = {
  tickLine: false,
  axisLine: false,
  tick: { fontSize: 10.5, fill: '#94a3b8' },
  minTickGap: 24,
}

export function CurrencyTooltip({
  valueLabel = 'Revenue',
  compact = false,
}: {
  valueLabel?: string
  compact?: boolean
}) {
  return (
    <Tooltip
      cursor={{ stroke: '#cbd5e1', strokeWidth: 1, strokeDasharray: '3 3' }}
      contentStyle={{
        borderRadius: 10,
        border: '1px solid #e6eaf1',
        boxShadow: '0 12px 30px -12px rgba(15,23,42,0.18)',
        fontSize: 11,
        padding: '8px 10px',
        background: '#fff',
      }}
      labelStyle={{ color: '#0f172a', fontWeight: 600, marginBottom: 2 }}
      formatter={(value) => [
        compact ? formatCompactCurrency(Number(value)) : formatCurrency(Number(value)),
        valueLabel,
      ]}
    />
  )
}

export function Sparkline({ data, color = '#2563eb' }: { data: number[]; color?: string }) {
  const points = data.map((value, index) => ({ index, value }))
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={points} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id={`spark-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.22} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <Area
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={1.5}
          fill={`url(#spark-${color.replace('#', '')})`}
          dot={false}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function RevenueChart({
  data,
  metric,
}: {
  data: Array<{ label: string; revenue: number; orders: number }>
  metric: 'revenue' | 'orders'
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <defs>
          <linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563eb" stopOpacity={0.18} />
            <stop offset="100%" stopColor="#2563eb" stopOpacity={0.01} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="#eef1f6" strokeDasharray="3 3" />
        <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" />
        <YAxis
          {...axisProps}
          width={52}
          tickFormatter={(value) =>
            metric === 'revenue' ? formatCompactCurrency(Number(value)) : formatCompactNumber(Number(value))
          }
        />
        <Tooltip
          cursor={{ stroke: '#cbd5e1', strokeWidth: 1, strokeDasharray: '3 3' }}
          contentStyle={{
            borderRadius: 10,
            border: '1px solid #e6eaf1',
            boxShadow: '0 12px 30px -12px rgba(15,23,42,0.18)',
            fontSize: 11,
            padding: '8px 10px',
          }}
          labelStyle={{ color: '#0f172a', fontWeight: 600 }}
          formatter={(value) =>
            metric === 'revenue'
              ? [formatCurrency(Number(value)), 'Revenue']
              : [formatNumber(Number(value)), 'Orders']
          }
        />
        <Area
          type="monotone"
          dataKey={metric}
          stroke="#2563eb"
          strokeWidth={2}
          fill="url(#revenue-fill)"
          dot={false}
          activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function RetentionChart({ data }: { data: Array<{ label: string; retention: number; new: number; returning: number }> }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="#eef1f6" strokeDasharray="3 3" />
        <XAxis dataKey="label" {...axisProps} />
        <YAxis {...axisProps} width={38} domain={[0, 100]} tickFormatter={(value) => `${value}%`} />
        <Tooltip
          contentStyle={{
            borderRadius: 10,
            border: '1px solid #e6eaf1',
            boxShadow: '0 12px 30px -12px rgba(15,23,42,0.18)',
            fontSize: 11,
            padding: '8px 10px',
          }}
          labelStyle={{ color: '#0f172a', fontWeight: 600 }}
          formatter={(value, name) =>
            name === 'retention' ? [`${Number(value).toFixed(0)}%`, 'Returning share'] : [formatNumber(Number(value)), String(name)]
          }
        />
        <Line
          type="monotone"
          dataKey="retention"
          stroke="#7c3aed"
          strokeWidth={2}
          dot={{ r: 2.5, fill: '#7c3aed', strokeWidth: 0 }}
          activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

export function CampaignBarChart({
  data,
}: {
  data: Array<{ name: string; revenue: number; roi: number }>
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid horizontal={false} stroke="#eef1f6" strokeDasharray="3 3" />
        <XAxis type="number" {...axisProps} tickFormatter={(value) => formatCompactCurrency(Number(value))} />
        <YAxis
          type="category"
          dataKey="name"
          {...axisProps}
          width={118}
          tick={{ fontSize: 10.5, fill: '#475569' }}
        />
        <Tooltip
          cursor={{ fill: '#f8fafc' }}
          contentStyle={{
            borderRadius: 10,
            border: '1px solid #e6eaf1',
            boxShadow: '0 12px 30px -12px rgba(15,23,42,0.18)',
            fontSize: 11,
            padding: '8px 10px',
          }}
          formatter={(value) => [formatCurrency(Number(value)), 'Attributed revenue']}
        />
        <Bar dataKey="revenue" radius={[0, 4, 4, 0]} barSize={14}>
          {data.map((entry, index) => (
            <Cell key={entry.name} fill={index === 0 ? '#2563eb' : '#93b4f8'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export function ChannelDonut({ data }: { data: Array<{ name: string; value: number }> }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          innerRadius="62%"
          outerRadius="88%"
          paddingAngle={2}
          strokeWidth={0}
        >
          {data.map((entry, index) => (
            <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            borderRadius: 10,
            border: '1px solid #e6eaf1',
            boxShadow: '0 12px 30px -12px rgba(15,23,42,0.18)',
            fontSize: 11,
            padding: '8px 10px',
          }}
          formatter={(value) => [formatCurrency(Number(value)), 'Revenue']}
        />
        <Legend
          verticalAlign="bottom"
          iconType="circle"
          iconSize={6}
          formatter={(value) => <span style={{ fontSize: 10.5, color: '#64748b' }}>{value}</span>}
        />
      </PieChart>
    </ResponsiveContainer>
  )
}

export function CampaignFunnel({
  data,
}: {
  data: Array<{ stage: string; value: number }>
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="#eef1f6" strokeDasharray="3 3" />
        <XAxis dataKey="stage" {...axisProps} />
        <YAxis {...axisProps} width={48} tickFormatter={(value) => formatCompactNumber(Number(value))} />
        <Tooltip
          cursor={{ fill: '#f8fafc' }}
          contentStyle={{
            borderRadius: 10,
            border: '1px solid #e6eaf1',
            boxShadow: '0 12px 30px -12px rgba(15,23,42,0.18)',
            fontSize: 11,
            padding: '8px 10px',
          }}
          formatter={(value) => [formatNumber(Number(value)), 'People']}
        />
        <Bar dataKey="value" fill="#2563eb" radius={[4, 4, 0, 0]} barSize={38} />
      </BarChart>
    </ResponsiveContainer>
  )
}
