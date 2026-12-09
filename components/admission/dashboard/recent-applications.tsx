"use client";
import Link from "next/link";
import { ArrowRight, Eye, FilePlus2 } from "lucide-react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, TableSkeleton } from "@/components/admission/states";
import { StatusBadge } from "@/components/admission/status-badge";
import { StudentAvatar } from "@/components/admission/student-avatar";
import { fileSrc } from "@/lib/admission/api";
import { formatDate } from "@/lib/admission/format";
import type { Application } from "@/lib/admission/types";

export function RecentApplications({ apps, loading }: { apps: Application[]; loading?: boolean }) {
  const recent = apps.slice(0, 6);
  return (
    <Card className="gap-0 overflow-hidden rounded-2xl py-0 shadow-sm">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b px-4 py-5 sm:px-6">
        <div className="space-y-1">
          <CardTitle className="text-base font-semibold tracking-tight">Recent applications</CardTitle>
          <CardDescription>The latest submissions across all courses</CardDescription>
        </div>
        <Link
          href="/admission/applications"
          className="inline-flex h-8 items-center justify-center gap-2 rounded-md border border-input bg-card px-3 text-xs font-medium text-foreground shadow-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          View all <ArrowRight aria-hidden className="size-4" />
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
              className="inline-flex h-10 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              New Admission
            </Link>
          }
        />
      ) : (
        <>
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 text-xs hover:bg-muted/50">
              <TableHead className="pl-4 sm:pl-6">Student</TableHead>
              <TableHead className="hidden md:table-cell">Course</TableHead>
              <TableHead className="hidden sm:table-cell">Applied</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-12 pr-4 sm:pr-6">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {recent.map((a) => (
              <TableRow key={a.id} className="group transition-colors hover:bg-muted/40">
                <TableCell className="py-3 pl-4 sm:pl-6">
                  <Link href={`/admission/${a.id}`} className="flex items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <StudentAvatar name={a.fullName} src={fileSrc(a.photo)} />
                    <div className="min-w-0 max-w-36 sm:max-w-56">
                      <div className="truncate font-medium text-foreground group-hover:text-primary">{a.fullName}</div>
                      <div className="truncate font-mono text-xs text-muted-foreground">{a.id}</div>
                      <div className="truncate text-xs text-muted-foreground md:hidden">
                        {a.course}
                        <span className="sm:hidden"> · {formatDate(a.applicationDate)}</span>
                      </div>
                    </div>
                  </Link>
                </TableCell>
                <TableCell className="hidden md:table-cell">{a.course}</TableCell>
                <TableCell className="hidden whitespace-nowrap tabular-nums text-muted-foreground sm:table-cell">{formatDate(a.applicationDate)}</TableCell>
                <TableCell>
                  <StatusBadge status={a.status} />
                </TableCell>
                <TableCell className="pr-4 sm:pr-6">
                  <Link
                    href={`/admission/${a.id}`}
                    className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    aria-label={`View ${a.fullName}`}
                    title="View application"
                  >
                    <Eye className="size-4" />
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <p className="border-t px-4 py-3 text-xs text-muted-foreground sm:px-6">
          Showing {recent.length} of {apps.length} applications
        </p>
        </>
      )}
    </Card>
  );
}