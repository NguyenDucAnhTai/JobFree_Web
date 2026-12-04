import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import Container from "../../components/shared/Container";
import ArticleCard from "../../features/public/components/ArticleCard";
import { blogArticles, blogTopics } from "../../features/public/blog/blog.data";
import PublicPageMeta from "../../features/public/seo/PublicPageMeta";

const featuredArticle = blogArticles.find((article) => article.featured) ?? blogArticles[0];
const directoryTopics = blogTopics
  .map((topic) => ({
    ...topic,
    articles: blogArticles.filter(
      (article) => article.topic === topic.id && article.slug !== featuredArticle.slug,
    ),
  }))
  .filter((topic) => topic.articles.length > 0 || topic.id === "events");

export default function BlogPage() {
  return (
    <div className="bg-surface-cream text-ink">
      <PublicPageMeta
        title="Bài viết và sự kiện | JobFree"
        description="Hướng dẫn thực tế về cách chuẩn bị ca, cân nhắc công việc và theo dõi từng bước vận hành cho Employer và Worker."
        canonicalPath="/blog"
      />
      <section className="pt-[calc(var(--spacing-nav-h)+1.5rem)]">
        <Container className="grid items-center gap-9 pb-14 pt-7 md:pb-20 lg:min-h-[600px] lg:grid-cols-[0.85fr_1.15fr] lg:gap-16 lg:py-16">
          <div>
            <p className="text-body-xs font-black uppercase text-ink-amber">Bài viết và sự kiện</p>
            <h1 className="mt-5 max-w-[12ch] font-display text-title-hero font-bold leading-[1.1]">
              Hiểu ca làm trước khi bắt đầu.
            </h1>
            <p className="mt-6 max-w-[52ch] text-hero-desc font-medium leading-relaxed text-ink-soft">
              Hướng dẫn thực tế về cách chuẩn bị ca, cân nhắc công việc và theo dõi từng bước vận hành.
            </p>
          </div>
          <ArticleCard article={featuredArticle} heading="h2" priority />
        </Container>
      </section>

      <nav aria-label="Chủ đề bài viết" className="border-y border-ink/15 bg-white">
        <Container className="flex flex-wrap items-center gap-x-5 gap-y-1 py-4 sm:gap-x-7">
          <span className="mr-1 w-full text-lg font-bold text-ink sm:w-auto sm:text-xl">Chủ đề</span>
          {directoryTopics.map((topic) => (
            <a key={topic.id} href={`#topic-${topic.id}`} className="min-h-11 content-center text-base font-semibold sm:text-lg text-ink-soft underline-offset-4 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
              {topic.label}
            </a>
          ))}
        </Container>
      </nav>

      <section className="py-section-y">
        <Container className="grid gap-10 lg:grid-cols-[0.62fr_1.38fr] lg:gap-20">
          <div className="h-fit lg:sticky lg:top-28">
            <h2 className="max-w-[12ch] font-display text-title-section font-black leading-tight">Bài viết theo nhu cầu.</h2>
            <p className="mt-5 max-w-[36ch] text-body leading-relaxed text-ink-soft">
              Chọn một chủ đề để đọc những điều cần biết trước, trong và sau ca.
            </p>
          </div>

          <div>
            {directoryTopics.map((topic) => (
              <section key={topic.id} id={`topic-${topic.id}`} aria-labelledby={`heading-${topic.id}`} className="scroll-mt-28 border-t-2 border-ink pt-5 [&+section]:mt-12">
                <h3 id={`heading-${topic.id}`} className="font-display text-title-sub font-semibold">{topic.label}</h3>
                {topic.articles.length === 0 ? (
                  <p className="py-4 text-body-sm text-ink-soft">Chưa có sự kiện được công bố.</p>
                ) : (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    {topic.articles.map((article) => <ArticleCard key={article.slug} article={article} heading="h4" />)}
                  </div>
                )}
              </section>
            ))}
          </div>
        </Container>
      </section>

      <section className="bg-brand-yellow py-14 md:py-16">
        <Container className="grid gap-5 sm:grid-cols-[1fr_auto] sm:items-end">
          <div>
            <h2 className="max-w-[17ch] font-display text-title-sub font-semibold">Tìm hiểu các nhóm công việc JobFree hỗ trợ.</h2>
            <p className="mt-3 max-w-[54ch] text-body-sm leading-relaxed text-ink-soft">Xem bối cảnh, nhiệm vụ ví dụ và thông tin nên rõ trước khi xác nhận ca.</p>
          </div>
          <Link to="/services" className="inline-flex min-h-12 items-center gap-2 rounded-pill border-2 border-ink bg-ink px-6 py-3 text-body-sm font-black text-brand-yellow focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink">
            Xem loại công việc <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </Container>
      </section>
    </div>
  );
}
