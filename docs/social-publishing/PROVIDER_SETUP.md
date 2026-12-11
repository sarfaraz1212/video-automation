# Provider setup

Console menus and review rules change. Follow the current official pages; treat the steps below
as a checklist, not as verified instructions.

## Google (YouTube)

1. Create a Google Cloud project and enable **YouTube Data API v3**.
2. Configure the OAuth consent screen. Add the scopes
   `https://www.googleapis.com/auth/youtube.upload` and
   `https://www.googleapis.com/auth/youtube.readonly`.
3. Create an OAuth client of type *Web application*. Register the redirect URI
   `https://<api-host>/api/integrations/youtube/callback` exactly.
4. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`.

Before public launch:
- OAuth app verification for these scopes.
- The YouTube API compliance audit. Uploads from unverified API projects may be locked private.
- Check the project quota and request more if needed.
- While the consent screen is in *Testing*, refresh tokens expire quickly (check the current rule).

Docs: https://developers.google.com/youtube/v3/guides/uploading_a_video

## Meta (Instagram, Instagram Login)

1. Create a Meta developer app and add the Instagram product with *API setup with Instagram
   business login*.
2. Register the redirect URI `https://<api-host>/api/integrations/instagram/callback`.
3. Permissions: `instagram_business_basic`, `instagram_business_content_publish`.
4. Set `META_APP_ID` and `META_APP_SECRET` to the **Instagram** app ID and secret, plus
   `META_REDIRECT_URI` and `META_GRAPH_API_VERSION` (the current version).

Requirements:
- A Business or Creator account. No Facebook Page is needed.
- Videos must be publicly fetchable by Meta, over HTTPS, from a host in `ALLOWED_MEDIA_HOSTS`.
- Serving accounts you do not own needs Advanced Access through App Review, and possibly
  business verification.

Docs: https://developers.facebook.com/docs/instagram-platform/content-publishing/

### Alternative: Facebook Login

Not implemented. It uses `graph.facebook.com`, Facebook credentials, a Page linked to the
Instagram account and different permission names (`instagram_basic`,
`instagram_content_publish`, plus Page permissions). It would be a second OAuth and account
lookup module; the publish stages are similar.
