import { useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useQuery } from "@tanstack/react-query";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Download, Search, UploadCloud } from "lucide-react";
import { api, Filters, qs } from "../lib/api";
import { money } from "../lib/utils";
import { Empty, ErrorState, Skeleton } from "../components/State";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { useDropzone } from "react-dropzone";
import { cn } from "../lib/utils";

const colors = ["#2563EB", "#10B981", "#8B5CF6", "#F59E0B", "#EF4444", "#3B82F6", "#06B6D4", "#EC4899"];
const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export default function Dashboard() {
  const [filters, setFilters] = useState<Filters>({});
  const [uploadStatus, setUploadStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<{ key: string; dir: "asc" | "desc" }>({ key: "date", dir: "desc" });

  const suffix = qs(filters);
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["dashboard", suffix],
    queryFn: async () => (await api.get(`/dashboard/summary?${suffix}`)).data
  });

  const onDrop = async (accepted: File[]) => {
    const file = accepted[0];
    if (!file) return;
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!["csv", "xlsx"].includes(ext ?? "")) {
      setUploadStatus("Only CSV and XLSX files are supported.");
      return;
    }
    const form = new FormData();
    form.append("file", file);
    setUploadStatus("Uploading and processing with Pandas...");
    try {
      const { data: resData } = await api.post("/upload", form);
      setUploadStatus(`Imported ${resData.rows} sales records successfully.`);
      refetch();
    } catch (err) {
      setUploadStatus("Upload failed. Confirm columns: date, product, category, quantity, revenue, profit.");
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    accept: {
      "text/csv": [".csv"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"]
    }
  });

  const rows = useMemo(() => {
    const filtered = (data?.sales ?? []).filter((r: any) =>
      JSON.stringify(r).toLowerCase().includes(search.toLowerCase())
    );
    return [...filtered].sort((a: any, b: any) => {
      const av = a[sort.key];
      const bv = b[sort.key];
      const result = typeof av === "number" ? av - bv : String(av).localeCompare(String(bv));
      return sort.dir === "asc" ? result : -result;
    });
  }, [data, search, sort]);

  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const visibleRows = rows.slice((page - 1) * pageSize, page * pageSize);

  function toggleSort(key: string) {
    setSort((current) => ({
      key,
      dir: current.key === key && current.dir === "asc" ? "desc" : "asc"
    }));
  }

  function exportCsv() {
    const csv = [
      ["date", "product", "category", "quantity", "revenue", "profit"],
      ...rows.map((r: any) => [r.date, r.product, r.category, r.quantity, r.revenue, r.profit])
    ]
      .map((r) => r.join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "sales-export.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <ErrorState message="Could not load analytics. Check the backend connection and try again." />
      </div>
    );
  }

  const hasData = data?.kpis?.orders > 0;

  const kpis = hasData
    ? [
        { label: "Total Revenue", value: money(data.kpis.revenue), meta: "Gross sales value" },
        { label: "Total Profit", value: money(data.kpis.profit), meta: "Net contribution" },
        { label: "Sales Volume", value: data.kpis.quantity.toLocaleString(), meta: "Units sold" },
        { label: "Total Orders", value: data.kpis.orders.toLocaleString(), meta: "Transactions" }
      ]
    : [];

  return (
    <div className="space-y-8">
      {/* Header and Selectors */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800/80 pb-6">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white">Dashboard</h2>
          <p className="text-sm text-slate-400">Analyze performance trends, sales, and profit distribution.</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {/* Year Dropdown */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Year</span>
            <select
              className="h-10 rounded-lg border border-slate-800 bg-slate-900 px-3 text-sm text-slate-200 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              value={filters.year || ""}
              onChange={(e) => {
                setFilters({ ...filters, year: e.target.value || undefined });
                setPage(1);
              }}
            >
              <option value="">All Years</option>
              {data.availableYears?.map((yr: number) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>
          {/* Month Dropdown */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Month</span>
            <select
              className="h-10 rounded-lg border border-slate-800 bg-slate-900 px-3 text-sm text-slate-200 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              value={filters.month || ""}
              onChange={(e) => {
                setFilters({ ...filters, month: e.target.value || undefined });
                setPage(1);
              }}
            >
              <option value="">All Months</option>
              {data.availableMonths?.map((m: number) => (
                <option key={m} value={monthNames[m - 1]}>
                  {monthNames[m - 1]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* CSV Drag and Drop Card */}
      <div className="glass rounded-xl p-5 border border-slate-800/80 bg-slate-900/40">
        <div
          {...getRootProps()}
          className={`grid cursor-pointer place-items-center rounded-lg border-2 border-dashed p-6 text-center transition duration-200 ${
            isDragActive
              ? "border-primary bg-primary/10 text-slate-100"
              : "border-slate-800 hover:border-slate-700 hover:bg-slate-900/20"
          }`}
        >
          <input {...getInputProps()} />
          <div className="flex flex-col items-center gap-2 sm:flex-row sm:gap-4">
            <div className="p-2 rounded-lg bg-blue-500/10 text-primary">
              <UploadCloud size={24} />
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold text-white">Drag & drop CSV or Excel file here</p>
              <p className="text-xs text-slate-500">
                Make sure headers match: date, product, category, quantity, revenue, profit.
              </p>
            </div>
          </div>
        </div>
        {uploadStatus && (
          <p
            className={cn(
              "mt-3 text-xs font-medium px-4 py-2.5 rounded-lg border text-center transition duration-200",
              uploadStatus.includes("failed") || uploadStatus.includes("Only")
                ? "bg-red-950/20 text-red-400 border-red-900/50"
                : "bg-emerald-950/20 text-emerald-400 border-emerald-900/50"
            )}
          >
            {uploadStatus}
          </p>
        )}
      </div>

      {!hasData ? (
        <Empty title="No data records available. Drag & drop a CSV or Excel file above to get started." />
      ) : (
        <>
          {/* KPI Cards */}
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {kpis.map((kpi) => (
              <div
                className="glass rounded-xl border border-slate-800/80 bg-slate-900/20 p-6 transition duration-200 hover:border-slate-700"
                key={kpi.label}
              >
                <p className="text-sm font-medium text-slate-400">{kpi.label}</p>
                <p className="mt-3 text-3xl font-extrabold tracking-tight text-white">{kpi.value}</p>
                <p className="mt-2 text-xs text-slate-500">{kpi.meta}</p>
              </div>
            ))}
          </section>

          {/* Charts Grid */}
          <section className="grid gap-6 lg:grid-cols-2">
            {/* Revenue Trend Chart */}
            <Chart title="Revenue Chart">
              <LineChart data={data.revenue} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", borderRadius: "8px" }}
                  labelClassName="text-slate-400 text-xs font-semibold"
                />
                <Line type="monotone" dataKey="revenue" stroke="#2563EB" strokeWidth={3} dot={false} />
              </LineChart>
            </Chart>

            {/* Revenue vs Profit Chart */}
            <Chart title="Revenue vs Profit Chart">
              <AreaChart data={data.revenueVsProfit} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorProf" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", borderRadius: "8px" }}
                  labelClassName="text-slate-400 text-xs font-semibold"
                />
                <Area type="monotone" dataKey="revenue" stroke="#2563EB" fillOpacity={1} fill="url(#colorRev)" strokeWidth={2.5} />
                <Area type="monotone" dataKey="profit" stroke="#10B981" fillOpacity={1} fill="url(#colorProf)" strokeWidth={2.5} />
              </AreaChart>
            </Chart>

            {/* Sales By Category Pie Chart */}
            <Chart title="Category Chart">
              <PieChart>
                <Pie
                  data={data.categories}
                  dataKey="revenue"
                  nameKey="category"
                  outerRadius={100}
                  innerRadius={60}
                  paddingAngle={3}
                  stroke="#0f172a"
                  strokeWidth={2}
                >
                  {data.categories.map((_: any, i: number) => (
                    <Cell key={i} fill={colors[i % colors.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", borderRadius: "8px" }}
                />
              </PieChart>
            </Chart>

            {/* Top Products Bar Chart */}
            <Chart title="Top Products Chart">
              <BarChart data={data.topProducts} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="product" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", borderRadius: "8px" }}
                />
                <Bar dataKey="revenue" fill="#2563EB" radius={[4, 4, 0, 0]} maxBarSize={45} />
              </BarChart>
            </Chart>
          </section>

          {/* Sales Records Data Table */}
          <section className="glass rounded-xl border border-slate-800/80 bg-slate-900/20 p-6">
            <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <h3 className="font-semibold text-white">Sales Records</h3>
                <p className="text-xs text-slate-500">Review detailed transaction histories.</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <Search className="absolute left-3 top-3 text-slate-500" size={16} />
                  <Input
                    className="pl-9 h-10 border border-slate-800 bg-slate-950 text-xs rounded-lg text-slate-200 outline-none w-60 focus:border-primary"
                    placeholder="Search transactions..."
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                  />
                </div>
                <Button variant="muted" className="h-10 text-xs font-semibold px-4 rounded-lg" onClick={exportCsv}>
                  <Download size={16} /> Export CSV
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-800/60 rounded-lg">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-900/50 text-slate-400 font-semibold uppercase tracking-wider">
                  <tr>
                    {[
                      ["date", "Date"],
                      ["product", "Product"],
                      ["category", "Category"],
                      ["quantity", "Qty"],
                      ["revenue", "Revenue"],
                      ["profit", "Profit"]
                    ].map(([key, label]) => (
                      <th className="border-b border-slate-800 p-3.5" key={key}>
                        <button
                          className="flex items-center gap-1 font-semibold hover:text-primary transition"
                          onClick={() => toggleSort(key)}
                        >
                          {label}
                          {sort.key === key ? (sort.dir === "asc" ? " ↑" : " ↓") : ""}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/40">
                  {visibleRows.map((r: any) => (
                    <tr className="hover:bg-slate-900/30 transition duration-150" key={r.id}>
                      <td className="p-3.5 font-mono">{r.date}</td>
                      <td className="p-3.5 font-medium text-white">{r.product}</td>
                      <td className="p-3.5">{r.category}</td>
                      <td className="p-3.5 font-mono">{r.quantity}</td>
                      <td className="p-3.5 font-mono text-white">{money(r.revenue)}</td>
                      <td className="p-3.5 font-mono text-emerald-400">{money(r.profit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-5 flex items-center justify-between text-xs text-slate-500">
              <span>
                Page {page} of {pageCount} | {rows.length} records
              </span>
              <div className="flex gap-2">
                <Button
                  variant="muted"
                  className="h-9 px-3 rounded-lg text-xs"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="muted"
                  className="h-9 px-3 rounded-lg text-xs"
                  disabled={page === pageCount}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function Chart({ title, children }: { title: string; children: ReactElement }) {
  return (
    <div className="glass rounded-xl border border-slate-800/80 bg-slate-900/20 p-6 transition duration-200 hover:border-slate-700">
      <h3 className="mb-4 font-semibold text-white">{title}</h3>
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
