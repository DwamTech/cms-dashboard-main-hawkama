import type { ArticleContentType } from "./articles.contracts";

export type ArticleChannelConfig = {
  contentType: ArticleContentType;
  basePath: string;
  apiPath: string;
  navigationLabel: string;
  singularLabel: string;
  pluralLabel: string;
};

export const newsArticleChannel: ArticleChannelConfig = {
  contentType: "news",
  basePath: "/dashboard/articles",
  apiPath: "/api/articles",
  navigationLabel: "الأخبار",
  singularLabel: "الخبر",
  pluralLabel: "الأخبار",
};

export const testimonialsArticleChannel: ArticleChannelConfig = {
  contentType: "testimonial",
  basePath: "/dashboard/testimonials",
  apiPath: "/api/testimonials",
  navigationLabel: "قالوا عنا",
  singularLabel: "المادة",
  pluralLabel: "قالوا عنا",
};

export const testimonialArticleChannel = testimonialsArticleChannel;

export const activityArticleChannel: ArticleChannelConfig = {
  contentType: "activity",
  basePath: "/dashboard/activity-articles",
  apiPath: "/api/activity-articles",
  navigationLabel: "إدارة المقالات",
  singularLabel: "المقال",
  pluralLabel: "مقالات الأنشطة والفعاليات",
};
