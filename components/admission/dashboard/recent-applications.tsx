"use client";

import Link from "next/link";
import { ArrowRight, Eye, FilePlus2 } from "lucide-react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, TableSkeleton } from "@/components/admission/states";
import { StatusBadge } from "@/components/admission/status-badge";
import { StudentAvatar } from "@/components/admission/student-avatar";
import { formatDate } from "@/lib/admission/format";
import type { Application } from "@/lib/admission/types";

export function RecentApplications({ apps, loading }: { apps: Application[]; loading?: boolean }) {
  const recent = apps.slice(0, 6);
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <CardHeader className="flex-row items-center justify-between gap-4 border-b py-5">
        <div className="space-y-1">
          <CardTitle>Recent applications</CardTitle>
          <CardDescription>The latest submissions across all courses</CardDescription>
        </div>
        <Link
          href="/admission/applications"
          className="inline-flex h-8 items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          View all <ArrowRight className="size-4" />
        </Link>
      </CardHeader>
      {loading ? (
        <TableSkeleton rows={5} />
      ) : recent.length === 0 ? (
        <EmptyState
          icon={FilePlus2}
          title="No applications yet"
          description="Create the first admission application to see it here."
          action={
            <Link
              href="/admission/new"
              className="inline-flex h-10 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-white shadow-sm transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              New Admission
            </Link>
          }
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Student</TableHead>
              <TableHead className="hidden md:table-cell">Course</TableHead>
              <TableHead className="hidden sm:table-cell">Applied</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {recent.map((a) => (
              <TableRow key={a.id}>
                <TableCell>
                  <Link href={`/admission/${a.id}`} className="flex items-center gap-3">
                    <StudentAvatar name={a.fullName} src={a.photo?.dataUrl} />
                    <div className="min-w-0">
                      <div className="truncate font-medium">{a.fullName}</div>
                      <div className="font-mono text-xs text-muted-foreground">{a.id}</div>
                    </div>
                  </Link>
                </TableCell>
                <TableCell className="hidden md:table-cell">{a.course}</TableCell>
                <TableCell className="hidden text-muted-foreground sm:table-cell">{formatDate(a.applicationDate)}</TableCell>
                <TableCell>
                  <StatusBadge status={a.status} />
                </TableCell>
                <TableCell>
                  <Link
                    href={`/admission/${a.id}`}
                    className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground transition hover:bg-slate-100 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    aria-label={`View ${a.fullName}`}
                  >
                    <Eye className="size-4" />
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Card>
  );
}
