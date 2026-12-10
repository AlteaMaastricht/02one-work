# 02one.work — website

A responsive, single-page static website for 02one.work. No build step or framework is required.

## Preview locally

Open `index.html` in a browser. For a local web server, run:

```bash
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## Before publishing

1. Confirm that `hello@02one.work` is the email address you want to receive enquiries at. If not, replace it in `index.html`.
2. Review the positioning and service descriptions so they accurately reflect what you offer.
3. The Google Fonts connection is optional; the page falls back to system fonts if unavailable.

## Deploy to Cloudflare Pages (no build command)

1. Sign in at https://dash.cloudflare.com/
2. Open **Workers & Pages** → **Create** → **Pages** → **Upload assets** (wording may vary).
3. Give the project a name, for example `02one-work`.
4. Upload the contents of this folder (the files themselves, with `index.html` at the root).
5. Deploy.

## Connect your domain

1. Open the Pages project → **Custom domains** → **Set up a custom domain**.
2. Enter `02one.work` and follow Cloudflare's prompts.
3. Add `www.02one.work` as a second custom domain if desired. Set a redirect from `www` to the root domain (or vice versa) once both are configured.

Because the domain is already on Cloudflare, DNS setup should be straightforward. Wait for the domain and HTTPS certificate to become active.

## Updating the site

For the easiest first launch, upload the files directly. For ongoing development, put this folder in a GitHub repository and connect that repository to Cloudflare Pages so each push can trigger a deployment.
