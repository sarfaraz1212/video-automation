import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getBooks, getStats } from "@/lib/api";

import { UploadBook } from "../books/_components/upload-book";
import { Prerequisites } from "./prerequisites";

const unreachable = (
  <Card>
    <CardHeader>
      <CardTitle>API is not running</CardTitle>
      <CardDescription>Start the FastAPI backend on port 8000.</CardDescription>
    </CardHeader>
  </Card>
);

/** The Overview page of the Book Animation Workspace: its own counts, none of the Sikh pipeline's status cards. */
export async function BookOverview() {
  let stats: Awaited<ReturnType<typeof getStats>>;
  try {
    stats = await getStats("book");
  } catch {
    return unreachable;
  }
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-medium tracking-tight">Book Animation</h1>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardDescription>Books</CardDescription>
          </CardHeader>
          <CardContent className="text-3xl font-medium tabular-nums">{stats.library}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Videos</CardDescription>
          </CardHeader>
          <CardContent className="text-3xl font-medium tabular-nums">{stats.runs}</CardContent>
        </Card>
      </div>
      <Prerequisites workspace="book" />
    </div>
  );
}

/** The Library page of the Book Animation Workspace: the uploaded Books. */
export async function BookLibrary() {
  let books: Awaited<ReturnType<typeof getBooks>>;
  try {
    books = await getBooks();
  } catch {
    return unreachable;
  }
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-medium tracking-tight">Books</h1>
          <p className="text-muted-foreground text-sm">Every uploaded Book and where its Chapters stand.</p>
        </div>
        <UploadBook />
      </div>
      <Card>
        <CardContent>
          {books.length === 0 ? (
            <p className="text-muted-foreground text-sm">No Books yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>File</TableHead>
                  <TableHead>Pages</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {books.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell className="font-medium">
                      <Link className="hover:underline" href={`/dashboard/books/${b.id}`}>
                        {b.title}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{b.filename}</TableCell>
                    <TableCell>{b.pages ?? "—"}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{b.status}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
