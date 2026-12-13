"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Layers,
  Tag,
  PlusCircle,
  FileSpreadsheet,
  Images,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
  RotateCcw,
  LogOut,
} from "lucide-react";
import { logout } from "@/lib/auth";
import { useAuth } from "@/hooks/useAuth";

type SidebarProps = {
  open?: boolean;
  onClose?: () => void;
};

export default function Sidebar({ open = false, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, role, isAdmin } = useAuth();

  const navItems = [
    { label: "Dashboard", path: "/admin/dashboard", icon: LayoutDashboard },
    { label: "Orders", path: "/admin/orders", icon: ShoppingBag },
    { label: "Returns", path: "/admin/returns", icon: RotateCcw },
    { label: "Products", path: "/admin/products", icon: Package },
    { label: "Add Product", path: "/admin/upload", icon: PlusCircle },
    { label: "Brands", path: "/admin/brands/view_brands", icon: Layers },
    // { label: "Add Brands", path: "/admin/add_brands", icon: PlusCircle },
    { label: "Homepage", path: "/admin/offer_section", icon: Tag },
    { label: "Stock Import", path: "/admin/stock-import", icon: PackageCheck },
    { label: "Photo Inbox", path: "/admin/photo-inbox", icon: Images },
    { label: "Bulk Import", path: "/admin/bulk-upload", icon: FileSpreadsheet },
    { label: "Admin Access", path: "/admin/users", icon: ShieldCheck },
  ];

  return (
    <>
      {/* Off-canvas backdrop */}
      {open && (
        <div
          role="presentation"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-[100dvh] w-72 max-w-[85vw] flex-col overflow-y-auto border-r border-slate-200 bg-white p-5 shadow-2xl transition-transform duration-300 lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:max-w-none lg:translate-x-0 lg:p-6 lg:shadow-none ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Logo */}
        <div className="mb-8 flex items-center gap-3 lg:mb-10">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#005bae] font-black text-white">
            Y
          </div>
          <span className="text-lg font-black uppercase tracking-tight text-slate-800">
            Yessare Admin
          </span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1.5">
          {navItems.map((item) => {
            // startsWith ensures the link stays highlighted even on sub-pages
            const isActive = pathname.startsWith(item.path);

            return (
              <Link
                key={item.label}
                href={item.path}
                onClick={onClose}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold transition-all duration-200 ${
                  isActive
                    ? "bg-blue-50 text-[#005bae] shadow-sm"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-700"
                }`}
              >
                <item.icon size={18} strokeWidth={isActive ? 2.5 : 2} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="mt-auto space-y-3 border-t border-slate-100 pt-6">
          {user && (
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-700">{user}</p>
                <span
                  className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    isAdmin
                      ? "bg-blue-50 text-[#005bae]"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {role === "admin" ? "Admin" : "Viewer"}
                </span>
              </div>
              <button
                onClick={() => {
                  logout();
                  router.replace("/login");
                  router.refresh();
                }}
                className="flex shrink-0 items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-red-600"
              >
                <LogOut size={14} /> Log out
              </button>
            </div>
          )}
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Admin Panel v1.0
          </p>
        </div>
      </aside>
    </>
  );
}
