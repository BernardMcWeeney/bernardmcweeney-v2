import type { APIRoute } from "astro";
import { getEmDashCollection, getSiteSettingsWithCacheHint } from "emdash";
import { getRequestContext, runWithContext } from "emdash/request-context";

import { getPostPublishedAt } from "../utils/post-date";
import { getSiteLocale } from "../utils/locale";
import { resolveBlogSiteIdentity } from "../utils/site-identity";

const FEED_LIMIT = 20;

export const GET: APIRoute = async ({ cache, site, url }) => {
	const siteUrl = site ?? new URL(url.origin);
	const filter = {
		status: "published",
		orderBy: { published_at: "desc" },
		limit: FEED_LIMIT,
	} as const;
	// Feed readers always get the published revisions, even in a signed-in browser.
	const [posts, projects, settings] = await runWithContext(
		{ ...getRequestContext(), editMode: false, preview: undefined },
		() =>
			Promise.all([
				getEmDashCollection("posts", filter),
				getEmDashCollection("projects", filter),
				getSiteSettingsWithCacheHint(),
			]),
	);

	if (posts.error || projects.error) throw posts.error ?? projects.error;

	if (cache?.enabled) {
		cache.set(posts.cacheHint);
		cache.set(projects.cacheHint);
		cache.set(settings.cacheHint);
	}

	const { siteTitle, siteTagline } = resolveBlogSiteIdentity(settings.data);
	const items = [
		...posts.entries.map(({ id, data }) => ({
			path: `/blog/${id}/`,
			title: data.title,
			description: data.excerpt,
			publishedAt: getPostPublishedAt(data),
			category: "Blog",
		})),
		...projects.entries.map(({ id, data }) => ({
			path: `/projects/${id}`,
			title: data.title,
			description: data.excerpt,
			publishedAt: data.publishedAt,
			category: "Projects",
		})),
	]
		.flatMap(({ publishedAt, ...item }) => publishedAt ? [{ ...item, publishedAt }] : [])
		.sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime())
		.slice(0, FEED_LIMIT)
		.map((item) => {
			const link = escapeXml(new URL(item.path, siteUrl).href);

			return `    <item>
      <title>${escapeXml(item.title || "Untitled")}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <pubDate>${item.publishedAt.toUTCString()}</pubDate>
      <description>${escapeXml(item.description || "")}</description>
      <category>${item.category}</category>
    </item>`;
		})
		.join("\n");

	const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(`${siteTitle} — Blog and Projects`)}</title>
    <description>${escapeXml(siteTagline)}</description>
	<link>${siteUrl.href}</link>
	<atom:link href="${new URL("/rss.xml", siteUrl).href}" rel="self" type="application/rss+xml"/>
    <language>${getSiteLocale() ?? "en-ie"}</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>`;

	return new Response(rss, {
		headers: {
			"Content-Type": "application/rss+xml; charset=utf-8",
			"Cache-Control": "public, max-age=3600",
		},
	});
};

const XML_ESCAPE_PATTERNS = [
	[/&/g, "&amp;"],
	[/</g, "&lt;"],
	[/>/g, "&gt;"],
	[/"/g, "&quot;"],
	[/'/g, "&apos;"],
] as const;

function escapeXml(str: string): string {
	let result = str;
	for (const [pattern, replacement] of XML_ESCAPE_PATTERNS) {
		result = result.replace(pattern, replacement);
	}
	return result;
}
