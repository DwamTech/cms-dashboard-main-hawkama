import { serverApiClient } from "@/core/api/server-api-client";
import { testimonialArticleChannel } from "@/features/articles/article-channel";
import { deleteArticle, getArticle, toArticlesHttpResponse, updateArticle } from "@/features/articles/articles-bff.core";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
import { isSameOriginMutation } from "@/server/security/same-origin-request";

export const runtime = "nodejs";
export const maxDuration = 300;
type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: Context) {
  const { id } = await context.params;
  return toArticlesHttpResponse(await getArticle(id, serverApiClient, testimonialArticleChannel.contentType, createAuthBffRequestContext(request).token, request.signal));
}

export async function PATCH(request: Request, context: Context) {
  if (!isSameOriginMutation(request)) return toArticlesHttpResponse({ status: 403, body: { success: false, error: { code: "AUTH_FORBIDDEN", message: "Invalid request origin." } } });
  const { id } = await context.params;
  return toArticlesHttpResponse(await updateArticle(id, request, serverApiClient, testimonialArticleChannel.contentType, createAuthBffRequestContext(request).token));
}

export async function DELETE(request: Request, context: Context) {
  if (!isSameOriginMutation(request)) return toArticlesHttpResponse({ status: 403, body: { success: false, error: { code: "AUTH_FORBIDDEN", message: "Invalid request origin." } } });
  const { id } = await context.params;
  return toArticlesHttpResponse(await deleteArticle(id, serverApiClient, testimonialArticleChannel.contentType, createAuthBffRequestContext(request).token));
}
