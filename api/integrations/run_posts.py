"""Where each pipeline video is posted (2026-12-24), for the Videos list's platform pills, and taking a post down.

From the database only: the panel's own upload jobs (asset_id "<run>/<render>"), plus posts matched by hand (ig_links for
Instagram, yt_links for YouTube). A post deleted from here, unlinked, or replaced by a re-upload whose old copy was deleted
no longer counts. Instagram does not let apps delete a post, so an Instagram post is deleted in the app and then unlinked here."""

import json
from typing import Any

from integrations.bootstrap import Container
from integrations.errors import PermissionDenied, ResourceNotFound, ValidationFailed
from integrations.models import ProviderName
from integrations.timestamps import format_ts
from integrations.youtube.capabilities import SCOPE_MANAGE
from integrations.youtube.insights import DATA, DELETE_COST, Insights

RANK = {"posted": 3, "uploading": 2, "scheduled": 1, "failed": 0}
STATE = {"PUBLISHED": "posted", "SCHEDULED": "scheduled", "QUEUED": "uploading", "IN_PROGRESS": "uploading",
         "PROCESSING": "uploading", "NEEDS_RECONCILIATION": "uploading", "FAILED": "failed"}   # CANCELLED: not shown
NO_DELETE_SCOPE = ("Deleting needs one more YouTube permission. Set GOOGLE_ALLOW_DELETE=true in api/.env, restart the API, "
                   "disconnect YouTube and connect it again.")


def pick(entries: list[dict[str, Any]]) -> dict[str, Any]:
    """The entry a pill shows: posted before uploading before scheduled before failed, newest first among equals. A
    re-upload on its way beside a live post rides along as `pending`."""
    best = max(entries, key=lambda e: (RANK[e["state"]], e["at"] or ""))
    pending = [e for e in entries if e["state"] in ("scheduled", "uploading") and e is not best]
    return best | ({"pending": max(pending, key=lambda e: e["at"] or "")} if best["state"] == "posted" and pending else {})


class RunPosts:
    def __init__(self, container: Container, user_id: str) -> None:
        self._c = container
        self._user = user_id

    async def _db(self, sql: str, params: tuple = ()) -> list[dict[str, Any]]:
        return (await self._c.db.execute(sql, params)).rows

    async def status(self) -> dict[str, Any]:
        """{"runs": {run_id: {"youtube": entry, "instagram": entry}}, "can_delete_youtube", "best_times"}; a platform
        missing from a run's entry means the video is not there."""
        gone = {(r["provider"], r["post_id"]) for r in await self._db("SELECT provider, post_id FROM removed_posts")}
        gone |= {("youtube", r["old_post_id"]) for r in await self._db(
            "SELECT old_post_id FROM publish_links WHERE old_deleted_at IS NOT NULL")}
        found: dict[tuple[str, str], list[dict[str, Any]]] = {}

        def add(run: str, provider: str, entry: dict[str, Any]) -> None:
            if entry.get("post_id") and (provider, entry["post_id"]) in gone:
                return
            found.setdefault((run, provider), []).append(entry)

        for j in await self._db(
            "SELECT id, provider, asset_id, status, scheduled_at, external_post_id, external_url, published_at, "
            "error_message, created_at FROM publishing_jobs WHERE user_id = ?", (self._user,)):
            state = STATE.get(j["status"])
            if state:
                at = j["published_at"] if state == "posted" else j["scheduled_at"] or j["created_at"]
                add(j["asset_id"].split("/", 1)[0], j["provider"], {
                    "state": state, "post_id": j["external_post_id"], "url": j["external_url"], "at": at, "job_id": j["id"],
                    "message": j["error_message"]})
        for r in await self._db("SELECT l.run_id, m.media_id, m.permalink, m.posted_at FROM ig_links l "
                                "JOIN ig_media m ON m.media_id = l.media_id"):
            add(r["run_id"], "instagram", {"state": "posted", "post_id": r["media_id"], "url": r["permalink"],
                                           "at": r["posted_at"], "job_id": None, "message": None})
        for r in await self._db("SELECT run_id, video_id, url, posted_at FROM yt_links"):
            add(r["run_id"], "youtube", {"state": "posted", "post_id": r["video_id"], "url": r["url"], "at": r["posted_at"],
                                         "job_id": None, "message": None})
        runs: dict[str, dict[str, Any]] = {}
        for (run, provider), entries in found.items():
            runs.setdefault(run, {})[provider] = pick(entries)
        return {"runs": runs, "can_delete_youtube": await self._can_delete_youtube(), "best_times": await self._best_times()}

    async def _can_delete_youtube(self) -> bool:
        try:
            account = await Insights(self._c, self._user)._account(ProviderName.YOUTUBE)
            return SCOPE_MANAGE in (await self._c.tokens.credentials_for(account)).scopes
        except Exception:  # noqa: BLE001 - not connected: the dialog says deleting is not available
            return False

    async def _best_times(self) -> list[str]:
        """The three Indian-time hours most followers are online, best first, as HH:MM. Instagram counts Pacific hours,
        which start at half past in India, so each is hh:30."""
        rows = await self._db("SELECT online FROM ig_snapshots WHERE online IS NOT NULL ORDER BY sync_id DESC LIMIT 1")
        hours = json.loads(rows[0]["online"]) if rows else []
        return [f"{h['hour']:02d}:30" for h in sorted(hours, key=lambda h: -h["value"])[:3] if h["value"]]

    async def _forget(self, provider: str, post_id: str) -> None:
        await self._c.db.execute("INSERT OR IGNORE INTO removed_posts (provider, post_id, removed_at) VALUES (?, ?, ?)",
                                 (provider, post_id, format_ts(self._c.clock())))
        table, key = ("ig_links", "media_id") if provider == "instagram" else ("yt_links", "video_id")
        await self._c.db.execute(f"DELETE FROM {table} WHERE {key} = ?", (post_id,))

    async def delete(self, provider: ProviderName, post_id: str) -> None:
        """Takes a YouTube video down. Instagram has no way for apps to do it."""
        if provider is ProviderName.INSTAGRAM:
            raise ValidationFailed("Instagram does not let apps delete a post. Delete it in the Instagram app, then press "
                                   "Unlink here.", provider="instagram")
        insights = Insights(self._c, self._user)
        account = await insights._account(ProviderName.YOUTUBE)
        if SCOPE_MANAGE not in (await self._c.tokens.credentials_for(account)).scopes:
            raise PermissionDenied(NO_DELETE_SCOPE, provider="youtube")
        try:
            await insights._call(account, "DELETE", f"{DATA}/videos", {"id": post_id}, units=DELETE_COST, need=SCOPE_MANAGE)
        except ResourceNotFound:
            pass  # already gone
        await self._forget("youtube", post_id)

    async def unlink(self, provider: ProviderName, post_id: str) -> None:
        """The post was taken down elsewhere (Instagram's app): stop counting the video as on that platform."""
        await self._forget(provider.value, post_id)

    async def replaced(self, provider: ProviderName, old_post_id: str, job_id: str, delete_old: bool) -> None:
        """A new upload (job_id) replaces a live post. With delete_old (YouTube only), the old video is deleted once the
        new one is live (Insights.sweep)."""
        if delete_old and provider is ProviderName.INSTAGRAM:
            raise ValidationFailed("Instagram does not let apps delete a post.", provider="instagram")
        if delete_old and not await self._can_delete_youtube():
            raise PermissionDenied(NO_DELETE_SCOPE, provider="youtube")
        if not await self._db("SELECT 1 FROM publishing_jobs WHERE id = ? AND user_id = ?", (job_id, self._user)):
            raise ResourceNotFound("No such upload.")
        await self._c.db.execute(
            "INSERT OR IGNORE INTO publish_links (job_id, old_post_id, delete_old, created_at) VALUES (?, ?, ?, ?)",
            (job_id, old_post_id, int(delete_old), format_ts(self._c.clock())))
