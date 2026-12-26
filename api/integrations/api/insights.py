"""Routes: video performance, low-view flags, re-upload and the API limits left."""

from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Query
from pydantic import BaseModel, Field

from integrations.api.dependencies import ContainerDep, LimitedUserDep, UserDep
from integrations.instagram.analytics import InstagramAnalytics
from integrations.models import ProviderName
from integrations.run_posts import RunPosts
from integrations.youtube.insights import LOW_DAYS, LOW_PCT, LOW_VIEWS, Insights

router = APIRouter(prefix="/api/insights")


class ReuploadBody(BaseModel):
    title: str | None = Field(default=None, max_length=100)
    caption: str | None = Field(default=None, max_length=5000)
    delete_old: bool = False


@router.get("/youtube/videos")
async def videos(
    user: UserDep, container: ContainerDep,
    days: Annotated[int, Query(ge=1, le=365)] = LOW_DAYS,
    views: Annotated[int, Query(ge=0)] = LOW_VIEWS,
    pct: Annotated[int, Query(ge=0, le=100)] = LOW_PCT,
) -> dict:
    insights = Insights(container, user.id)
    await insights.sweep()
    return await insights.videos(days, views, pct)


@router.get("/youtube/videos/{video_id}")
async def video(video_id: str, user: UserDep, container: ContainerDep) -> dict:
    return await Insights(container, user.id).report(video_id)


@router.post("/youtube/videos/{video_id}/reupload", status_code=201)
async def reupload(video_id: str, body: ReuploadBody, user: LimitedUserDep, container: ContainerDep) -> dict:
    return await Insights(container, user.id).reupload(video_id, body.title, body.caption, body.delete_old)


class LinkBody(BaseModel):
    asset_id: str = Field(min_length=3, max_length=400)


@router.post("/r2-link")
async def r2_link(body: LinkBody, user: UserDep, container: ContainerDep) -> dict:
    """Put one render on R2 (archive + temporary public copy) and return the public address Instagram will fetch."""
    return {"url": await container.assets.public_url(user.id, body.asset_id)}


@router.get("/limits")
async def limits(user: UserDep, container: ContainerDep) -> dict:
    return await Insights(container, user.id).limits()


@router.get("/instagram/videos")
async def instagram_videos(
    user: UserDep, container: ContainerDep,
    days: Annotated[int, Query(ge=1, le=365)] = LOW_DAYS,
    views: Annotated[int, Query(ge=0)] = LOW_VIEWS,
    pct: Annotated[int, Query(ge=0, le=100)] = LOW_PCT,
) -> dict:
    return await Insights(container, user.id).instagram_videos(days, views, pct)


@router.get("/instagram/videos/{media_id}")
async def instagram_video(media_id: str, user: UserDep, container: ContainerDep) -> dict:
    return await Insights(container, user.id).instagram_report(media_id)


@router.post("/instagram/videos/{media_id}/reupload", status_code=201)
async def instagram_reupload(media_id: str, body: ReuploadBody, user: LimitedUserDep, container: ContainerDep) -> dict:
    return await Insights(container, user.id).reupload(media_id, body.title, body.caption, body.delete_old, ProviderName.INSTAGRAM)


@router.get("/instagram/dashboard")
async def instagram_dashboard(user: UserDep, container: ContainerDep) -> dict:
    """The Instagram analytics page, from the database only: it never calls Instagram."""
    return await InstagramAnalytics(container, user.id).dashboard()


@router.post("/instagram/sync")
async def instagram_sync(user: LimitedUserDep, container: ContainerDep, tasks: BackgroundTasks) -> dict:
    """Read Instagram once into the database (at most every 15 minutes), then return the page. Claude then writes
    suggestions for the next videos in the background."""
    analytics = InstagramAnalytics(container, user.id)
    page = await analytics.sync()
    return await _advise(analytics, tasks) or page


@router.post("/instagram/advice")
async def instagram_advice(user: UserDep, container: ContainerDep, tasks: BackgroundTasks) -> dict:
    """Write the suggestions again from the stored numbers (no Instagram calls), e.g. after a failed attempt."""
    analytics = InstagramAnalytics(container, user.id)
    return await _advise(analytics, tasks) or await analytics.dashboard()


async def _advise(analytics: InstagramAnalytics, tasks: BackgroundTasks) -> dict | None:
    advice_id = await analytics.start_advice()
    if advice_id is None:
        return None
    tasks.add_task(analytics.write_advice, advice_id)
    return await analytics.dashboard()


@router.get("/instagram/reels/{media_id}")
async def instagram_reel(media_id: str, user: UserDep, container: ContainerDep) -> dict:
    """One reel's page, from the database only."""
    return await InstagramAnalytics(container, user.id).reel(media_id)


class RetentionBody(BaseModel):
    image: str = Field(min_length=1, max_length=6_000_000)  # a data: URL; 4 MB of image is about 5.4 MB of base64


@router.post("/instagram/reels/{media_id}/retention")
async def instagram_retention(media_id: str, body: RetentionBody, user: UserDep, container: ContainerDep) -> dict | None:
    """Saves the screenshot of a reel's retention graph (Instagram's app shows it; its API does not give it)."""
    return await InstagramAnalytics(container, user.id).save_retention(media_id, body.image)


class LinkRunBody(BaseModel):
    run_id: str | None = Field(default=None, max_length=200)


@router.post("/instagram/reels/{media_id}/link", status_code=204)
async def instagram_link(media_id: str, body: LinkRunBody, user: UserDep, container: ContainerDep) -> None:
    await InstagramAnalytics(container, user.id).link(media_id, body.run_id)


@router.get("/runs/posts")
async def run_posts(user: UserDep, container: ContainerDep) -> dict:
    """Where each pipeline video is posted, for the Videos list. Database only, except that a re-upload whose new copy
    is live has its old YouTube video deleted first (as the YouTube page does)."""
    await Insights(container, user.id).sweep()
    return await RunPosts(container, user.id).status()


class PostRef(BaseModel):
    provider: ProviderName
    post_id: str = Field(min_length=1, max_length=200)


@router.post("/runs/posts/delete", status_code=204)
async def delete_post(body: PostRef, user: LimitedUserDep, container: ContainerDep) -> None:
    await RunPosts(container, user.id).delete(body.provider, body.post_id)


@router.post("/runs/posts/unlink", status_code=204)
async def unlink_post(body: PostRef, user: UserDep, container: ContainerDep) -> None:
    await RunPosts(container, user.id).unlink(body.provider, body.post_id)


class ReplacedBody(PostRef):
    job_id: str = Field(min_length=1, max_length=64)
    delete_old: bool = False


@router.post("/runs/posts/replaced", status_code=204)
async def replaced_post(body: ReplacedBody, user: UserDep, container: ContainerDep) -> None:
    await RunPosts(container, user.id).replaced(body.provider, body.post_id, body.job_id, body.delete_old)
