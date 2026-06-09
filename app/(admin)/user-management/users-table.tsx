"use client";
import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DateRangePicker } from "@/components/date-range-picker";

interface User {
  id: string;
  username: string | null;
  email: string | null;
  avatar_url: string | null;
  kyc_status: string;
  risk_flag?: number;
  is_banned?: boolean;
  wallet_address: string | null;
  created_at: string;
}

const PAGE_SIZE = 50;

export function UsersTable({ users }: { users: User[] }) {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [kyc, setKyc] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [appliedFilters, setAppliedFilters] = useState({ username: "", email: "", kyc: "", dateFrom: "", dateTo: "" });

  const filtered = users.filter((u) => {
    const f = appliedFilters;
    if (f.username && !u.username?.toLowerCase().includes(f.username.toLowerCase())) return false;
    if (f.email && !u.email?.toLowerCase().includes(f.email.toLowerCase())) return false;
    if (f.kyc && u.kyc_status !== f.kyc) return false;
    if (f.dateFrom && u.created_at < f.dateFrom) return false;
    if (f.dateTo && u.created_at > `${f.dateTo}T23:59:59`) return false;
    return true;
  });

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const inputClass = "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 items-end">
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">Username</label>
          <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Username..." className={inputClass} />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">Email</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email..." className={inputClass} />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">KYC Status</label>
          <select value={kyc} onChange={(e) => setKyc(e.target.value)} className={inputClass}>
            <option value="">ALL</option>
            <option value="none">NONE</option>
            <option value="pending">PENDING</option>
            <option value="approved">APPROVED</option>
            <option value="rejected">REJECTED</option>
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">Date Range</label>
          <DateRangePicker from={dateFrom} to={dateTo} onChange={(f, t) => { setDateFrom(f); setDateTo(t); }} />
        </div>
        <div className="flex gap-2 items-end">
          <Button variant="outline" className="h-9" onClick={() => { setUsername(""); setEmail(""); setKyc(""); setDateFrom(""); setDateTo(""); setPage(1); setAppliedFilters({ username: "", email: "", kyc: "", dateFrom: "", dateTo: "" }); }}>Reset</Button>
          <Button className="h-9" onClick={() => { setPage(1); setAppliedFilters({ username, email, kyc, dateFrom, dateTo }); }}>Search</Button>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Avatar</TableHead>
            <TableHead>Username</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>KYC</TableHead>
            <TableHead>Wallet</TableHead>
            <TableHead>Created</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {paginated.map((user) => (
            <TableRow key={user.id}>
              <TableCell>
                {user.avatar_url ? (
                  <img src={user.avatar_url} alt="" className="h-8 w-8 rounded-full object-cover" />
                ) : (
                  <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-sm">👤</div>
                )}
              </TableCell>
              <TableCell className="font-medium">
                {user.username ?? "—"}
                {user.is_banned && <span className="ml-1" title="Banned">🚫</span>}
                {!user.is_banned && (user.risk_flag ?? 0) > 0 && (user.risk_flag ?? 0) < 3 && <span className="ml-1" title={`Risk flag: ${user.risk_flag}`}>🚩</span>}
              </TableCell>
              <TableCell>{user.email ?? "—"}</TableCell>
              <TableCell>
                <span className={`text-xs px-2 py-0.5 rounded ${
                  user.kyc_status === "approved" ? "bg-green-500/20 text-green-600" :
                  user.kyc_status === "pending" ? "bg-yellow-500/20 text-yellow-600" :
                  user.kyc_status === "rejected" ? "bg-red-500/20 text-red-600" : "bg-muted"
                }`}>
                  {user.kyc_status.toUpperCase()}
                </span>
              </TableCell>
              <TableCell className="text-xs text-muted-foreground max-w-[100px] truncate">
                {user.wallet_address ?? "—"}
              </TableCell>
              <TableCell className="text-xs text-muted-foreground">
                {new Date(user.created_at).toLocaleDateString()}
              </TableCell>
              <TableCell>
                <Link href={`/user-management/${user.id}`}>
                  <Button variant="outline" size="sm">View</Button>
                </Link>
              </TableCell>
            </TableRow>
          ))}
          {paginated.length === 0 && (
            <TableRow>
              <TableCell colSpan={7} className="text-center text-muted-foreground py-8">No users found</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      {totalPages > 1 && (
        <div className="flex items-center gap-2 justify-center">
          <Button variant="outline" size="sm" onClick={() => setPage(page - 1)} disabled={page <= 1}>Previous</Button>
          <span className="text-sm text-muted-foreground">Page {page} of {totalPages}</span>
          <Button variant="outline" size="sm" onClick={() => setPage(page + 1)} disabled={page >= totalPages}>Next</Button>
        </div>
      )}
    </>
  );
}
