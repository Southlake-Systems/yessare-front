"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  Lock,
  RefreshCw,
  Shield,
  ShieldCheck,
  UserPlus,
  Users,
  X,
  XCircle,
} from "lucide-react";
import {
  createPanelUser,
  getPanelUsers,
  setPanelUserPassword,
  updatePanelUser,
  type PanelUser,
} from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";

function RoleBadge({ user }: { user: PanelUser }) {
  if (user.is_superuser) {
    return (
      <span className="inline-flex items-center gap-1 rounded border border-purple-200 bg-purple-50 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-purple-700">
        <ShieldCheck size={10} /> Superadmin
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[9px] font-black uppercase tracking-wider ${
        user.role === "admin"
          ? "border-blue-200 bg-blue-50 text-blue-700"
          : "border-slate-200 bg-slate-50 text-slate-600"
      }`}
    >
      <Shield size={10} /> {user.role}
    </span>
  );
}

export default function AdminUsersPage() {
  const { isAdmin, user: currentUsername, ready } = useAuth();

  const [users, setUsers] = useState<PanelUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<
    { kind: "ok" | "error"; text: string } | null
  >(null);

  const [form, setForm] = useState({
    username: "",
    email: "",
    first_name: "",
    last_name: "",
    password: "",
    role: "admin" as "admin" | "viewer",
  });
  const [adding, setAdding] = useState(false);

  const [resetTarget, setResetTarget] = useState<PanelUser | null>(null);
  const [resetPassword, setResetPassword] = useState("");
  const [resetBusy, setResetBusy] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setUsers(await getPanelUsers());
    } catch (err) {
      setMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Could not load users.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (ready && isAdmin) refresh();
  }, [ready, isAdmin, refresh]);

  const handleAdd = async () => {
    if (!form.username.trim() && !form.email.trim()) {
      setMessage({
        kind: "error",
        text: "Enter a username or an email address.",
      });
      return;
    }
    if (!form.password) {
      setMessage({ kind: "error", text: "Enter a password." });
      return;
    }
    setAdding(true);
    setMessage(null);
    try {
      const created = await createPanelUser({
        username: form.username.trim() || form.email.trim(),
        email: form.email.trim() || undefined,
        first_name: form.first_name.trim() || undefined,
        last_name: form.last_name.trim() || undefined,
        password: form.password,
        role: form.role,
      });
      setMessage({
        kind: "ok",
        text: `${created.username} now has ${created.role} access. Login username: ${created.username}.`,
      });
      setForm({
        username: "",
        email: "",
        first_name: "",
        last_name: "",
        password: "",
        role: "admin",
      });
      refresh();
    } catch (err) {
      setMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Could not add user.",
      });
    } finally {
      setAdding(false);
    }
  };

  const handleRole = async (target: PanelUser, role: "admin" | "viewer") => {
    setBusy(`role-${target.id}`);
    setMessage(null);
    try {
      const updated = await updatePanelUser(target.id, { role });
      setUsers((current) =>
        current.map((item) => (item.id === updated.id ? updated : item))
      );
      setMessage({
        kind: "ok",
        text: `${updated.username} is now ${updated.role}.`,
      });
    } catch (err) {
      setMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Could not change role.",
      });
    } finally {
      setBusy(null);
    }
  };

  const handleToggleActive = async (target: PanelUser) => {
    if (
      target.is_active &&
      !window.confirm(`Deactivate ${target.username}? They will be logged out.`)
    ) {
      return;
    }
    setBusy(`active-${target.id}`);
    setMessage(null);
    try {
      const updated = await updatePanelUser(target.id, {
        is_active: !target.is_active,
      });
      setUsers((current) =>
        current.map((item) => (item.id === updated.id ? updated : item))
      );
      setMessage({
        kind: "ok",
        text: updated.is_active
          ? `${updated.username} can log in again.`
          : `${updated.username} has been deactivated.`,
      });
    } catch (err) {
      setMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Could not update user.",
      });
    } finally {
      setBusy(null);
    }
  };

  const handleResetPassword = async () => {
    if (!resetTarget || !resetPassword) return;
    setResetBusy(true);
    try {
      await setPanelUserPassword(resetTarget.id, resetPassword);
      setMessage({
        kind: "ok",
        text: `Password updated for ${resetTarget.username}.`,
      });
      setResetTarget(null);
      setResetPassword("");
    } catch (err) {
      setMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Could not reset password.",
      });
    } finally {
      setResetBusy(false);
    }
  };

  if (ready && !isAdmin) {
    return (
      <div className="min-h-screen bg-[#fafafa] p-6 md:p-10">
        <h1 className="text-3xl font-black text-gray-900 tracking-tight mb-4">
          Admin Access
        </h1>
        <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm rounded-xl px-4 py-3">
          Only admins can manage panel users. Ask an admin to grant you access.
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fafafa] p-6 md:p-10 space-y-6">
      <div className="border-b border-gray-200 pb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#005bae]">
            Permissions
          </p>
          <h1 className="text-3xl font-black text-gray-900 tracking-tight mt-1">
            Admin Access
          </h1>
          <p className="text-sm text-gray-500 mt-1 max-w-2xl">
            Add staff accounts and choose who can change products, imports,
            photos and orders. Viewers can read the panel but cannot write.
          </p>
        </div>
        <button
          onClick={refresh}
          disabled={loading}
          className="flex items-center gap-2 text-xs font-bold text-gray-500 hover:text-gray-800 disabled:opacity-40"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {message && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm flex items-start gap-2 ${
            message.kind === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          {message.kind === "ok" ? (
            <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
          ) : (
            <XCircle size={16} className="mt-0.5 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      <div className="grid lg:grid-cols-[380px_1fr] gap-6 items-start">
        {/* Add user */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <UserPlus size={16} className="text-[#005bae]" />
            <h2 className="font-black text-sm uppercase tracking-wider text-gray-900">
              Give panel access
            </h2>
          </div>
          <p className="text-[11px] text-gray-500 leading-relaxed">
            Create a new staff account. If the email already belongs to a
            customer, that account is upgraded instead of duplicated.
          </p>

          <div className="space-y-3">
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-gray-500 mb-1">
                Username
              </label>
              <input
                value={form.username}
                onChange={(e) =>
                  setForm((current) => ({ ...current, username: e.target.value }))
                }
                placeholder="e.g. anand"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-gray-500 mb-1">
                Email
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) =>
                  setForm((current) => ({ ...current, email: e.target.value }))
                }
                placeholder="staff@example.com"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-gray-500 mb-1">
                  First name
                </label>
                <input
                  value={form.first_name}
                  onChange={(e) =>
                    setForm((current) => ({
                      ...current,
                      first_name: e.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-gray-500 mb-1">
                  Last name
                </label>
                <input
                  value={form.last_name}
                  onChange={(e) =>
                    setForm((current) => ({
                      ...current,
                      last_name: e.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-gray-500 mb-1">
                Temporary password
              </label>
              <input
                type="password"
                value={form.password}
                onChange={(e) =>
                  setForm((current) => ({ ...current, password: e.target.value }))
                }
                placeholder="At least 8 characters"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-gray-500 mb-1">
                Role
              </label>
              <select
                value={form.role}
                onChange={(e) =>
                  setForm((current) => ({
                    ...current,
                    role: e.target.value as "admin" | "viewer",
                  }))
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
              >
                <option value="admin">Admin — full write access</option>
                <option value="viewer">Viewer — read only</option>
              </select>
            </div>
          </div>

          <button
            onClick={handleAdd}
            disabled={adding}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#005bae] hover:bg-blue-700 py-2.5 text-[10px] font-black uppercase tracking-widest text-white transition disabled:opacity-40"
          >
            {adding ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <UserPlus size={13} />
            )}
            Add / grant access
          </button>
          <p className="text-[10px] text-gray-400">
            The new user can log in at <span className="font-mono">/login</span>{" "}
            with this username and password. Ask them to change it after the
            first login.
          </p>
        </div>

        {/* User list */}
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50 flex items-center gap-2">
            <Users size={15} className="text-[#005bae]" />
            <h2 className="font-black text-sm uppercase tracking-wider text-gray-900">
              Panel users
            </h2>
            <span className="text-[10px] font-bold text-gray-400">
              {users.length} account{users.length === 1 ? "" : "s"}
            </span>
          </div>

          {loading ? (
            <div className="p-12 text-center text-gray-400 text-sm">
              <Loader2 className="animate-spin mx-auto mb-2" size={20} />
              Loading users…
            </div>
          ) : users.length === 0 ? (
            <div className="p-12 text-center text-gray-300 text-sm font-bold">
              No panel users yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    {[
                      "User",
                      "Email",
                      "Role",
                      "Status",
                      "Last login",
                      "Actions",
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="px-4 py-3 text-left text-[10px] font-black uppercase tracking-wider text-gray-500"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {users.map((user) => {
                    const isSelf = user.username === currentUsername;
                    const roleLocked = user.is_superuser || isSelf;
                    return (
                      <tr key={user.id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3">
                          <p className="text-xs font-bold text-gray-800">
                            {user.full_name}
                            {isSelf && (
                              <span className="ml-1.5 rounded bg-blue-50 px-1.5 py-0.5 text-[9px] font-black uppercase text-blue-600">
                                you
                              </span>
                            )}
                          </p>
                          <p className="text-[10px] text-gray-400 font-mono">
                            {user.username}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-[11px] text-gray-500">
                          {user.email || "—"}
                        </td>
                        <td className="px-4 py-3">
                          {user.is_superuser ? (
                            <RoleBadge user={user} />
                          ) : (
                            <select
                              value={user.role}
                              disabled={roleLocked || busy === `role-${user.id}`}
                              onChange={(e) =>
                                handleRole(
                                  user,
                                  e.target.value as "admin" | "viewer"
                                )
                              }
                              className={`rounded-lg border px-2 py-1 text-[11px] font-bold outline-none ${
                                user.role === "admin"
                                  ? "border-blue-200 bg-blue-50 text-blue-800"
                                  : "border-slate-200 bg-white text-slate-600"
                              } disabled:opacity-60`}
                              title={
                                isSelf
                                  ? "You cannot change your own role"
                                  : undefined
                              }
                            >
                              <option value="admin">Admin</option>
                              <option value="viewer">Viewer</option>
                            </select>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`text-[9px] font-black uppercase rounded px-2 py-0.5 border ${
                              user.is_active
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-red-50 text-red-600 border-red-200"
                            }`}
                          >
                            {user.is_active ? "active" : "disabled"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[10px] text-gray-400">
                          {user.last_login
                            ? new Date(user.last_login).toLocaleString()
                            : "never"}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => setResetTarget(user)}
                              className="flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-black uppercase tracking-wider text-slate-500 hover:border-blue-300 hover:text-blue-700"
                            >
                              <Lock size={10} /> Password
                            </button>
                            {!user.is_superuser && !isSelf && (
                              <button
                                onClick={() => handleToggleActive(user)}
                                disabled={busy === `active-${user.id}`}
                                className={`rounded-lg border px-2 py-1 text-[10px] font-black uppercase tracking-wider disabled:opacity-40 ${
                                  user.is_active
                                    ? "border-red-200 text-red-600 hover:bg-red-50"
                                    : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                                }`}
                              >
                                {user.is_active ? "Disable" : "Enable"}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-black text-gray-900">
                  Reset password
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  Set a new password for{" "}
                  <span className="font-bold">{resetTarget.username}</span>.
                </p>
              </div>
              <button
                onClick={() => {
                  setResetTarget(null);
                  setResetPassword("");
                }}
                className="text-gray-400 hover:text-gray-700"
              >
                <X size={18} />
              </button>
            </div>
            <input
              type="password"
              value={resetPassword}
              onChange={(e) => setResetPassword(e.target.value)}
              placeholder="New password"
              className="mt-4 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => {
                  setResetTarget(null);
                  setResetPassword("");
                }}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold text-slate-500"
              >
                Cancel
              </button>
              <button
                onClick={handleResetPassword}
                disabled={!resetPassword || resetBusy}
                className="flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-white disabled:opacity-40"
              >
                {resetBusy ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : (
                  <Lock size={12} />
                )}
                Save password
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
