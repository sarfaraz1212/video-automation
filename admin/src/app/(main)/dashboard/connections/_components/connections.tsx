"use client";

import { useCallback, useEffect, useState } from "react";

import { useSearchParams } from "next/navigation";

import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type Provider = { provider: string; configured: boolean };
type Account = { id: string; provider: string; account_name: string; account_type: string; status: string };

const LABEL: Record<string, string> = { youtube: "YouTube", instagram: "Instagram" };
const SETUP: Record<string, string> = {
  youtube: "Fill in GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and GOOGLE_REDIRECT_URI in api/.env, then restart the API.",
  instagram: "Needs a public https address first (docs/TASK-social-publishing.md, step 5).",
};

const message = async (res: Response) => {
  const body = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
  return body.error?.message ?? `The API answered ${res.status}.`;
};

/** Connect the accounts films are published to. Google and Meta send the browser back here with ?status=. */
export function Connections() {
  const params = useSearchParams();
  const [providers, setProviders] = useState<Provider[] | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [off, setOff] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [p, a] = await Promise.all([fetch("/api/integrations"), fetch("/api/social-accounts")]);
      if (p.status === 404) return setOff(true); // the API mounts nothing without api/.env
      setProviders(p.ok ? ((await p.json()) as Provider[]) : []);
      setAccounts(a.ok ? ((await a.json()) as Account[]) : []);
    } catch {
      setProviders([]);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const status = params.get("status");
    const who = LABEL[params.get("provider") ?? ""] ?? "The account";
    if (status === "success") toast.success(`${who} is connected.`);
    if (status === "error") toast.error(`${who} did not connect (${params.get("error") ?? "unknown error"}).`);
  }, [params]);

  const connect = async (provider: string) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/integrations/${provider}/connect`);
      if (!res.ok) return toast.error(await message(res));
      window.location.href = ((await res.json()) as { authorization_url: string }).authorization_url;
    } catch {
      toast.error("Could not reach the API.");
    } finally {
      setBusy(false);
    }
  };

  const disconnect = async (account: Account) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/social-accounts/${account.id}`, { method: "DELETE" });
      if (!res.ok) return toast.error(await message(res));
      toast.success(`${account.account_name} is disconnected. Its waiting uploads are cancelled.`);
      await load();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-medium tracking-tight">Connections</h1>
      {off && (
        <p className="text-muted-foreground text-sm">
          Publishing is off: api/.env is missing or incomplete. The API prints what is missing when it starts.
        </p>
      )}
      {(providers ?? []).map((p) => {
        const mine = accounts.filter((a) => a.provider === p.provider);
        return (
          <Card key={p.provider}>
            <CardHeader>
              <CardTitle>{LABEL[p.provider] ?? p.provider}</CardTitle>
              <CardDescription>
                {p.configured ? "Films can be published to the accounts below." : SETUP[p.provider]}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {mine.map((a) => (
                <div key={a.id} className="flex items-center justify-between gap-2 rounded-md border p-3 text-sm">
                  <span>
                    {a.account_name}{" "}
                    <Badge variant={a.status === "active" ? "secondary" : "destructive"}>{a.status}</Badge>
                  </span>
                  <Button variant="outline" size="sm" disabled={busy} onClick={() => void disconnect(a)}>
                    Disconnect
                  </Button>
                </div>
              ))}
              {p.configured && (
                <Button className="self-start" disabled={busy} onClick={() => void connect(p.provider)}>
                  {mine.length ? "Connect another account" : `Connect ${LABEL[p.provider] ?? p.provider}`}
                </Button>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
