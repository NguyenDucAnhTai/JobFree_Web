import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { ROUTER_URL } from "../../../routes/router.const";
import type { BlogArticle } from "../blog/blog.data";
import { browseCardClass } from "./BrowseCard.styles";

export function ArticleCover({ article, priority = false }: { article: BlogArticle; priority?: boolean }) {
  if (!article.cover) return null;

  const { file, alt } = article.cover;
  return (
    <img
      src={`/images/blog/${file}-800.webp`}
      srcSet={`/images/blog/${file}-400.webp 400w, /images/blog/${file}-800.webp 800w`}
      sizes={priority ? "(min-width: 1024px) 740px, 92vw" : "(min-width: 640px) 46vw, 92vw"}
      width={800}
      height={450}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      className="aspect-video w-full rounded-t-xl border-b border-ink/10 object-cover"
    />
  );
}

export default function ArticleCard({
  article,
  heading: Heading = "h3",
  priority = false,
}: {
  article: BlogArticle;
  heading?: "h2" | "h3" | "h4";
  priority?: boolean;
}) {
  const titleId = `card-title-${article.slug}`;
  return (
    <article className="min-w-0">
      <Link
        to={`${ROUTER_URL.PUBLIC.BLOG}/${article.slug}`}
        aria-labelledby={titleId}
        className={`${browseCardClass} flex h-full flex-col`}
      >
        <ArticleCover article={article} priority={priority} />
        <div className="flex flex-1 flex-col p-5 sm:p-6">
          <p className="text-body-xs font-semibold text-ink-amber">{article.topicLabel}</p>
          <Heading id={titleId} className="mt-2 text-balance text-lg font-semibold group-hover:underline group-hover:underline-offset-4">
            {article.title}
          </Heading>
          <p className="mt-2 max-w-[56ch] text-pretty text-body-sm text-ink-soft">{article.description}</p>
          <span aria-hidden="true" className="mt-auto inline-flex items-center gap-2 pt-4 text-sm font-semibold">
            Đọc bài <ArrowRight size={17} />
          </span>
        </div>
      </Link>
    </article>
  );
}
