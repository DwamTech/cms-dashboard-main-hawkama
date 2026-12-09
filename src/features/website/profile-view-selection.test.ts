import { describe, expect, it, vi } from "vitest";

const profile = vi.hoisted(() => ({
  enabled: false,
  shared: () => null,
  tourist: () => null,
}));
vi.mock("./deployment-context", () => ({ useTouristMecca: () => profile.enabled }));
vi.mock("../articles/components/shared-article-form", () => ({ ArticleForm: profile.shared }));
vi.mock("../articles/components/touristmecca-article-form", () => ({ ArticleForm: profile.tourist }));
vi.mock("../articles/components/shared-articles-list-view", () => ({ ArticlesListView: profile.shared }));
vi.mock("../articles/components/touristmecca-articles-list-view", () => ({ ArticlesListView: profile.tourist }));
vi.mock("../gallery-media/presentation/components/shared-gallery-media-grid", () => ({
  GalleryMediaGrid: profile.shared, GalleryMediaFilters: profile.shared,
}));
vi.mock("../gallery-media/presentation/components/touristmecca-gallery-media-grid", () => ({ GalleryMediaGrid: profile.tourist }));
vi.mock("../visuals/presentation/components/shared-visual-form", () => ({ VisualForm: profile.shared }));
vi.mock("../visuals/presentation/components/shared-visual-detail-view", () => ({ VisualDetailView: profile.shared }));
vi.mock("../visuals/presentation/components/shared-visuals-list-view", () => ({ VisualsListView: profile.shared }));

import { ArticleForm } from "../articles/components/article-form";
import { ArticlesListView } from "../articles/components/articles-list-view";
import { GalleryMediaGrid } from "../gallery-media/presentation/components/gallery-media-grid";
import { VisualForm } from "../visuals/presentation/components/visual-form";
import { VisualDetailView } from "../visuals/presentation/components/visual-detail-view";
import { VisualsListView } from "../visuals/presentation/components/visuals-list-view";

describe("project component selection", () => {
  it.each([false, true])("selects the profile views consistently with Tourist Mecca=%s", (enabled) => {
    profile.enabled = enabled;
    const rendered = [ArticleForm({} as never), ArticlesListView({} as never), GalleryMediaGrid({} as never)];
    for (const view of rendered) expect(view.type).toBe(enabled ? profile.tourist : profile.shared);
  });

  it.each([false, true])("uses the one shared dual-media Visuals interface with Tourist Mecca=%s", (enabled) => {
    profile.enabled = enabled;
    // No project identity selects a different Visuals form, list or detail view.
    expect(VisualForm).toBe(profile.shared);
    expect(VisualDetailView).toBe(profile.shared);
    expect(VisualsListView).toBe(profile.shared);
  });
});
