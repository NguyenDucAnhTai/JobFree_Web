import type { ReactNode } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export type AdminChartDatum = Readonly<Record<string, string | number>>;

const palette = ["var(--admin-chart-primary, #b89a00)", "var(--admin-chart-secondary, #344054)", "var(--admin-chart-tertiary, #7a8798)", "var(--admin-chart-quaternary, #d5dbe3)"];

function ChartFrame({ title, description, data, children }: { title: string; description?: string; data: readonly AdminChartDatum[]; children: ReactNode }) {
  const headers = data.length ? Object.keys(data[0]) : [];
  return <figure className="min-w-0" aria-label={title}>
    {description && <figcaption className="mb-2 text-sm text-[var(--admin-muted)]">{description}</figcaption>}
    <div className="h-64 min-w-0" role="img" aria-label={`${title}. ${data.length ? `${data.length} điểm dữ liệu.` : "Chưa có điểm dữ liệu."}`}>
      <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
    </div>
    {data.length > 0 && <table className="sr-only"><caption>{title} · dữ liệu biểu đồ</caption><thead><tr>{headers.map((header) => <th key={header} scope="col">{header}</th>)}</tr></thead><tbody>{data.map((item, index) => <tr key={index}>{headers.map((header) => <td key={header}>{String(item[header] ?? "")}</td>)}</tr>)}</tbody></table>}
  </figure>;
}

export function AdminLineChart({ title, description, data, xKey, yKey, seriesLabel }: { title: string; description?: string; data: readonly AdminChartDatum[]; xKey: string; yKey: string; seriesLabel: string }) {
  return <ChartFrame title={title} description={description} data={data}><LineChart data={data}><CartesianGrid strokeDasharray="3 3" stroke="var(--admin-border)" /><XAxis dataKey={xKey} tick={{ fill: "var(--admin-muted)", fontSize: 12 }} /><YAxis tick={{ fill: "var(--admin-muted)", fontSize: 12 }} /><Tooltip contentStyle={{ borderColor: "var(--admin-border)", borderRadius: 6, backgroundColor: "var(--admin-surface)", color: "var(--admin-foreground)" }} /><Line type="monotone" dataKey={yKey} name={seriesLabel} stroke={palette[0]} strokeWidth={2} dot={false} isAnimationActive={false} /></LineChart></ChartFrame>;
}

export function AdminAreaChart({ title, description, data, xKey, yKey, seriesLabel }: { title: string; description?: string; data: readonly AdminChartDatum[]; xKey: string; yKey: string; seriesLabel: string }) {
  return <ChartFrame title={title} description={description} data={data}><AreaChart data={data}><CartesianGrid strokeDasharray="3 3" stroke="var(--admin-border)" /><XAxis dataKey={xKey} tick={{ fill: "var(--admin-muted)", fontSize: 12 }} /><YAxis tick={{ fill: "var(--admin-muted)", fontSize: 12 }} /><Tooltip contentStyle={{ borderColor: "var(--admin-border)", borderRadius: 6, backgroundColor: "var(--admin-surface)", color: "var(--admin-foreground)" }} /><Area type="monotone" dataKey={yKey} name={seriesLabel} stroke={palette[0]} fill={palette[0]} fillOpacity={0.16} isAnimationActive={false} /></AreaChart></ChartFrame>;
}

export function AdminBarChart({ title, description, data, xKey, yKey, seriesLabel }: { title: string; description?: string; data: readonly AdminChartDatum[]; xKey: string; yKey: string; seriesLabel: string }) {
  return <ChartFrame title={title} description={description} data={data}><BarChart data={data}><CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--admin-border)" /><XAxis dataKey={xKey} tick={{ fill: "var(--admin-muted)", fontSize: 12 }} /><YAxis tick={{ fill: "var(--admin-muted)", fontSize: 12 }} /><Tooltip contentStyle={{ borderColor: "var(--admin-border)", borderRadius: 6, backgroundColor: "var(--admin-surface)", color: "var(--admin-foreground)" }} /><Bar dataKey={yKey} name={seriesLabel} fill={palette[0]} radius={[3, 3, 0, 0]} isAnimationActive={false} /></BarChart></ChartFrame>;
}

export function AdminDonutChart({ title, description, data, nameKey, valueKey }: { title: string; description?: string; data: readonly AdminChartDatum[]; nameKey: string; valueKey: string }) {
  return <ChartFrame title={title} description={description} data={data}><PieChart><Tooltip contentStyle={{ borderColor: "var(--admin-border)", borderRadius: 6, backgroundColor: "var(--admin-surface)", color: "var(--admin-foreground)" }} /><Pie data={data} dataKey={valueKey} nameKey={nameKey} innerRadius="58%" outerRadius="82%" paddingAngle={2} isAnimationActive={false}>{data.map((item, index) => <Cell key={String(item[nameKey] ?? index)} fill={palette[index % palette.length]} />)}</Pie></PieChart></ChartFrame>;
}
