import { BarChart3, LogOut } from "lucide-react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { auth } from "../lib/auth";
import { useEffect } from "react";
import { cn } from "../lib/utils";

export default function Layout() {
  const navigate = useNavigate();
  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  const navClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition duration-200",
      isActive
        ? "bg-slate-900 text-slate-100"
        : "text-slate-400 hover:bg-slate-900/50 hover:text-slate-100"
    );

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(37,99,235,.12),transparent_40%),linear-gradient(180deg,#030712,#0f172a)] text-slate-50">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-slate-800/80 bg-slate-950/80 p-6 backdrop-blur-xl md:block">
        <div className="mb-8 flex items-center gap-3 px-2">
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary text-white shadow-lg shadow-blue-500/20">
            <BarChart3 size={20} />
          </div>
          <div>
            <p className="font-semibold tracking-tight text-white">Revenue IQ</p>
            <p className="text-xs text-slate-500">Sales analytics</p>
          </div>
        </div>
        <nav className="space-y-1">
          <NavLink className={navClass} to="/">
            <BarChart3 size={18} /> Dashboard
          </NavLink>
        </nav>
      </aside>
      <main className="md:pl-64">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-slate-800/80 bg-slate-950/80 px-6 backdrop-blur-xl md:px-8">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white">Sales & Revenue Dashboard</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="btn-muted flex h-10 w-10 items-center justify-center p-0 rounded-lg text-slate-400 hover:text-slate-100 transition"
              title="Logout"
              onClick={() => {
                auth.clear();
                navigate("/login");
              }}
            >
              <LogOut size={18} />
            </button>
          </div>
        </header>
        <div className="p-6 md:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
