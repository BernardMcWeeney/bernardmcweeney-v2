export function getPostPublishedAt(post: { legacy_published_at?: string | Date; publishedAt: Date | null }) {
	return post.legacy_published_at ? new Date(post.legacy_published_at) : post.publishedAt;
}
