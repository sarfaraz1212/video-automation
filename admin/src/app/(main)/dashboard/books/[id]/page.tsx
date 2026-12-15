import Link from "next/link";
import { notFound } from "next/navigation";

import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ApiError, getBook, getBookChapters, getBookStyle } from "@/lib/api";

import { BookActions } from "../_components/book-actions";
import { GenerateChapter } from "../_components/generate-chapter";

export const metadata: Metadata = {
  title: "Book",
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let loaded: [
    Awaited<ReturnType<typeof getBook>>,
    Awaited<ReturnType<typeof getBookChapters>>,
    Awaited<ReturnType<typeof getBookStyle>>,
  ];
  try {
    loaded = await Promise.all([getBook(id), getBookChapters(id), getBookStyle()]);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound();
    return (
      <Card>
        <CardHeader>
          <CardTitle>Could not load this Book</CardTitle>
          <CardDescription>The FastAPI backend on port 8000 did not answer.</CardDescription>
        </CardHeader>
      </Card>
    );
  }
  const [book, chapters, style] = loaded;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted-foreground text-sm">
        <Link href="/dashboard/library" className="hover:underline">
          ← Books
        </Link>
      </p>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-medium tracking-tight">{book.title}</h1>
          <p className="text-muted-foreground text-sm">
            {book.pages ?? "?"} pages · extraction version {book.extraction_version} ·{" "}
            <Badge variant="outline">{book.status}</Badge> ·{" "}
            <a className="underline" href={`/api/books/${book.id}/pdf`} target="_blank" rel="noreferrer">
              Open the PDF
            </a>
          </p>
          {book.error ? <p className="text-destructive mt-2 text-sm">{book.error}</p> : null}
        </div>
        <BookActions id={book.id} title={book.title} />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Chapters</CardTitle>
          <CardDescription>
            {style.style
              ? `Videos use the "${style.style}" style.`
              : "Chapter videos stay off until a style is chosen from the six Style clips."}{" "}
            A Chapter is made only when you ask.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {chapters.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {book.status === "processing" ? "Extracting the Chapters…" : "No Chapters."}
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Pages</TableHead>
                  <TableHead>Kind</TableHead>
                  <TableHead>Extraction</TableHead>
                  <TableHead>Video</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {chapters.map((c) => (
                  <TableRow key={c.n}>
                    <TableCell className="tabular-nums">{c.n}</TableCell>
                    <TableCell>
                      <span className="font-medium">{c.title}</span>
                      {c.subtitle ? <span className="text-muted-foreground"> — {c.subtitle}</span> : null}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {c.page_from}–{c.page_to}
                    </TableCell>
                    <TableCell>{c.kind}</TableCell>
                    <TableCell title={c.note}>
                      <Badge variant={c.status === "ok" ? "outline" : "destructive"}>
                        {c.status === "ok" ? "ok" : "check boundary"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {c.video ? (
                        <Link className="underline" href={`/dashboard/books/video/${c.video.run_id}`}>
                          v{c.video.version} · {c.video.stage ?? c.video.status}
                        </Link>
                      ) : (
                        <span className="text-muted-foreground">none</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {["chapter", "intro", "appendix"].includes(c.kind) && book.status === "ready" ? (
                        <GenerateChapter
                          bookId={book.id}
                          n={c.n}
                          hasVideo={c.video !== null}
                          styleChosen={style.style !== null}
                        />
                      ) : null}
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
