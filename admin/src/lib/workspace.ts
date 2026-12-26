export const WORKSPACES = [
  { id: "sikh", label: "Sikh History" },
  { id: "book", label: "Book Animation" },
  { id: "space", label: "Space Videos" },
  { id: "satisfying", label: "Oddly Satisfying" },
] as const;

export type Workspace = (typeof WORKSPACES)[number]["id"];

export const WORKSPACE_COOKIE = "workspace";

/** Anything that is not a known Workspace is Sikh History: the panel before Book Animation existed. */
export const parseWorkspace = (value: string | undefined | null): Workspace =>
  WORKSPACES.find((w) => w.id === value)?.id ?? "sikh";
