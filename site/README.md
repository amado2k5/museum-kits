# The documentation site

Built from the Markdown that lives beside the code, so there is one text to keep right. The question box is the [Ask kit](../packages/ask) itself.

```bash
npm ci
npm run site                      # writes dist/site
node tools/serve.mjs dist/site    # look at it
```

A new kit gets its line in `GROUPS` in `build.mjs`. The build stops at a link to nothing.

## Publishing (a person does this)

Nothing publishes on a push. One time:

1. In this repository: Settings, Pages, Source: **GitHub Actions**.
2. At the DNS provider of the domain, add a `CNAME` record: `developer`, pointing to `amado2k5.github.io`. On Cloudflare, set it to "DNS only" until GitHub has issued the certificate.
3. Settings, Pages, Custom domain: `developer.islam.museum`. Then tick "Enforce HTTPS" when it becomes available.

Each time: Actions, **Publish the docs site**, Run workflow.

Any other static host works too: upload `dist/site`.
