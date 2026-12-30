import { useState } from 'react';
import { ArrowLeft, ArrowRight, Share2 } from 'lucide-react';
import { InnerPageBanner, PageShell } from '../components/PageShell';
import { useSite } from '../context/SiteContext';
import { BLOG_ARTICLES, BlogArticle, PHOTOS } from '../lib/siteData';

export function BlogPage() {
  const { showToast } = useSite();
  const [activeArticle, setActiveArticle] = useState<BlogArticle | null>(null);

  const featured = BLOG_ARTICLES[0];
  const secondary = BLOG_ARTICLES.slice(1);

  const shareArticle = async (article: BlogArticle) => {
    const shareUrl = `${window.location.origin}/blog.html#${article.slug}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Article link copied to clipboard.');
    } catch {
      showToast('Copy this URL from your address bar to share.');
    }
  };

  return (
    <PageShell currentPage="blog">
      <InnerPageBanner
        title="Our Blog"
        breadcrumb="Blog"
        imageUrl={PHOTOS.heroHealthcare}
        subtitle="Thoughtful perspectives on education support, responsible giving, and the role of NGOs in society."
      />

      <section className="py-20 bg-white">
        <div className="ghhf-container">
          {!activeArticle ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              {/* Featured Lead Article */}
              <article
                onClick={() => setActiveArticle(featured)}
                className="lg:col-span-7 group bg-white border border-[#dfe6ee] rounded-[4px] overflow-hidden cursor-pointer flex flex-col hover:shadow-lg transition-all"
              >
                <div className="aspect-[16/10] overflow-hidden bg-[#f3f5f7]">
                  <img
                    src={featured.imageUrl}
                    alt={featured.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                </div>
                <div className="p-8 flex-1 flex flex-col">
                  <div className="text-[12px] font-medium text-[#15803d] mb-2">
                    {featured.category} · {featured.readTime}
                  </div>
                  <h2 className="text-[28px] md:text-[34px] font-bold leading-[1.2] text-black group-hover:text-[#16a34a] transition-colors mb-4">
                    {featured.title}
                  </h2>
                  <p className="text-[15px] leading-[26px] text-[#666666] flex-1 mb-6">
                    {featured.excerpt}
                  </p>
                  <span className="inline-flex items-center gap-2 text-[14px] font-bold text-black group-hover:text-[#16a34a]">
                    Read Full Article
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </span>
                </div>
              </article>

              {/* Two Smaller Article Rows Beside It */}
              <div className="lg:col-span-5 flex flex-col gap-8">
                {secondary.map((article) => (
                  <article
                    key={article.slug}
                    onClick={() => setActiveArticle(article)}
                    className="group bg-[#f3f5f7] border border-[#dfe6ee] rounded-[4px] overflow-hidden cursor-pointer flex-1 flex flex-col hover:bg-white hover:shadow-md transition-all"
                  >
                    <div className="h-[170px] overflow-hidden bg-[#dfe6ee]">
                      <img
                        src={article.imageUrl}
                        alt={article.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                      />
                    </div>
                    <div className="p-6 flex-1 flex flex-col">
                      <div className="text-[12px] font-medium text-[#15803d] mb-1.5">
                        {article.category} · {article.readTime}
                      </div>
                      <h3 className="text-[21px] font-bold text-black group-hover:text-[#16a34a] transition-colors mb-2">
                        {article.title}
                      </h3>
                      <p className="text-[13.5px] leading-[22px] text-[#666666] flex-1 mb-4">
                        {article.excerpt}
                      </p>
                      <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-black group-hover:text-[#16a34a]">
                        Read Article
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ) : (
            /* Full Article View with Share Link & Donate Sidebar */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
              <article className="lg:col-span-8">
                <button
                  type="button"
                  onClick={() => setActiveArticle(null)}
                  className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#16a34a] hover:text-[#15803d] mb-6 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  Back to All Articles
                </button>
                <div className="text-[13px] font-medium text-[#15803d] mb-2">
                  {activeArticle.category} · {activeArticle.readTime}
                </div>
                <h2 className="text-[32px] md:text-[42px] font-bold leading-[1.15] tracking-[-1px] text-black mb-6">
                  {activeArticle.title}
                </h2>
                <div className="aspect-[16/9] overflow-hidden rounded-[4px] mb-8 bg-[#f3f5f7]">
                  <img
                    src={activeArticle.imageUrl}
                    alt={activeArticle.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="space-y-6 text-[16px] leading-[30px] text-[#4b5563] max-w-prose">
                  {activeArticle.paragraphs.map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
                </div>

                <div className="mt-10 pt-6 border-t border-[#dfe6ee] flex flex-wrap items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => shareArticle(activeArticle)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[4px] border border-[#dfe6ee] text-[13px] font-semibold text-black hover:border-[#16a34a] hover:text-[#16a34a] transition-colors cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" aria-hidden="true" />
                    Copy Share Link
                  </button>
                  <a href="/donate.html" className="btn-success text-[14px] py-3.5 px-6">
                    Support GHHF
                  </a>
                </div>
              </article>

              {/* Donate Sidebar */}
              <aside className="lg:col-span-4 space-y-6">
                <div className="bg-[#f3f5f7] border border-[#dfe6ee] rounded-[4px] p-8 sticky top-[115px]">
                  <h3 className="text-[22px] font-bold text-black mb-3">
                    Turn Compassion Into Action
                  </h3>
                  <p className="text-[14px] leading-[24px] text-[#666666] mb-6">
                    Your contribution supports educational resources, healthcare awareness, food distribution, and upcoming 2027 initiatives in Sultanpur near Ayodhya.
                  </p>
                  <a href="/donate.html" className="btn-success w-full mb-3">
                    Donate Now
                  </a>
                  <a href="/volunteer.html" className="btn-primary w-full">
                    Become a Volunteer
                  </a>
                </div>
              </aside>
            </div>
          )}
        </div>
      </section>
    </PageShell>
  );
}
