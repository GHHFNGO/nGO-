import { useEffect, useState } from 'react';
import { Calendar, Play, X } from 'lucide-react';
import { InnerPageBanner, PageShell } from '../components/PageShell';
import { useSite } from '../context/SiteContext';
import { GalleryItemData, PHOTOS, extractYouTubeId } from '../lib/siteData';

type FilterTab = 'all' | 'photo' | 'video' | 'news';

export function GalleryPage() {
  const { gallery, news, settings } = useSite();
  const [tab, setTab] = useState<FilterTab>('all');
  const [lightboxItem, setLightboxItem] = useState<GalleryItemData | null>(null);

  useEffect(() => {
    if (!lightboxItem) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxItem(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxItem]);

  const photos = gallery.filter((g) => g.mediaType === 'photo');
  const videos = gallery.filter((g) => g.mediaType === 'video');

  const tabs: { key: FilterTab; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'photo', label: 'Photo Gallery' },
    { key: 'video', label: 'Video Gallery' },
    { key: 'news', label: 'News & Events' },
  ];

  return (
    <PageShell currentPage="gallery">
      <InnerPageBanner
        title="Media & Gallery"
        breadcrumb="Gallery"
        imageUrl={PHOTOS.heroCommunity}
        subtitle="Glimpses from our programs, upcoming 2027 visions, community videos, and latest announcements."
      />

      <section className="py-16 bg-white">
        <div className="ghhf-container">
          {/* Interactive Filter Tabs */}
          <div
            role="tablist"
            aria-label="Gallery media filter"
            className="flex flex-wrap items-center gap-2 border-b border-[#dfe6ee] pb-4 mb-12"
          >
            {tabs.map((item) => (
              <button
                key={item.key}
                role="tab"
                type="button"
                aria-selected={tab === item.key}
                onClick={() => setTab(item.key)}
                className={`px-5 py-2.5 rounded-[4px] text-[14px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  tab === item.key
                    ? 'bg-[#16a34a] text-white'
                    : 'bg-[#f3f5f7] text-black hover:bg-[#ecfdf3] hover:text-[#15803d]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Photo Masonry Grid */}
          {(tab === 'all' || tab === 'photo') && (
            <div className="mb-16">
              {tab === 'all' && (
                <h2 className="text-[28px] font-bold text-black mb-6">Photo Gallery</h2>
              )}
              <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
                {photos.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLightboxItem(item)}
                    className="group block w-full text-left break-inside-avoid bg-white border border-[#dfe6ee] rounded-[4px] overflow-hidden cursor-pointer hover:shadow-lg transition-all"
                  >
                    <div className={`overflow-hidden bg-[#f3f5f7] ${idx % 2 === 0 ? 'aspect-[4/3]' : 'aspect-[16/11]'}`}>
                      <img
                        src={item.mediaUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.05]"
                      />
                    </div>
                    <div className="p-5">
                      <div className="text-[12px] text-[#15803d] font-medium mb-1">{item.category}</div>
                      <h3 className="text-[18px] font-bold text-black group-hover:text-[#16a34a] transition-colors">
                        {item.title}
                      </h3>
                      {item.caption && (
                        <p className="text-[13px] leading-[21px] text-[#949494] mt-1.5">
                          {item.caption}
                        </p>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Video Tiles */}
          {(tab === 'all' || tab === 'video') && (
            <div className="mb-16">
              {tab === 'all' && (
                <h2 className="text-[28px] font-bold text-black mb-6">Video Gallery</h2>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {videos.map((item) => {
                  const ytId = extractYouTubeId(item.mediaUrl || settings.youtubeVideoId || '');
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setLightboxItem({ ...item, mediaUrl: ytId || '' })}
                      className="group text-left bg-white border border-[#dfe6ee] rounded-[4px] overflow-hidden cursor-pointer hover:shadow-lg transition-all"
                    >
                      <div className="relative aspect-video bg-black overflow-hidden">
                        <img
                          src={PHOTOS.videoBannerJoy}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover opacity-75 transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                        <span className="absolute inset-0 flex items-center justify-center">
                          <span className="w-16 h-16 rounded-full bg-[#16a34a] text-white flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform">
                            <Play className="w-7 h-7 fill-white ml-1" aria-hidden="true" />
                          </span>
                        </span>
                      </div>
                      <div className="p-6">
                        <div className="text-[12px] text-[#15803d] font-medium mb-1">{item.category}</div>
                        <h3 className="text-[20px] font-bold text-black group-hover:text-[#16a34a] transition-colors">
                          {item.title}
                        </h3>
                        {item.caption && (
                          <p className="text-[13px] leading-[22px] text-[#949494] mt-2">{item.caption}</p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* News & Events Feed (synced with Admin/news) */}
          {(tab === 'all' || tab === 'news') && (
            <div>
              {tab === 'all' && (
                <h2 className="text-[28px] font-bold text-black mb-6">News & Events</h2>
              )}
              <div className="divide-y divide-[#dfe6ee] border-t border-b border-[#dfe6ee]">
                {news.map((item) => (
                  <article key={item.id} className="py-6 flex flex-col md:flex-row md:items-start gap-4">
                    <div className="md:w-44 shrink-0 flex items-center gap-2 text-[13px] font-medium text-[#15803d]">
                      <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{item.date}</span>
                    </div>
                    <div>
                      <div className="text-[12px] uppercase tracking-[0.04em] text-[#949494] mb-1">
                        {item.category}
                      </div>
                      <h3 className="text-[19px] font-bold text-black mb-1.5">{item.title}</h3>
                      {item.summary && (
                        <p className="text-[14px] leading-[24px] text-[#666666]">{item.summary}</p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Lightbox Modal */}
      {lightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
          onClick={() => setLightboxItem(null)}
          className="fixed inset-0 z-[110] bg-black/90 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full bg-white rounded-[4px] overflow-hidden shadow-2xl"
          >
            <button
              type="button"
              aria-label="Close lightbox"
              onClick={() => setLightboxItem(null)}
              className="absolute top-3 right-3 z-20 w-10 h-10 rounded-full bg-black/70 text-white hover:bg-[#16a34a] flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            {lightboxItem.mediaType === 'photo' ? (
              <div className="bg-black max-h-[70vh] overflow-hidden flex items-center justify-center">
                <img
                  src={lightboxItem.mediaUrl}
                  alt={lightboxItem.title}
                  referrerPolicy="no-referrer"
                  className="max-h-[70vh] w-auto object-contain"
                />
              </div>
            ) : lightboxItem.mediaUrl ? (
              <div className="aspect-video w-full bg-black">
                <iframe
                  className="w-full h-full"
                  src={`https://www.youtube.com/embed/${lightboxItem.mediaUrl}?autoplay=1`}
                  title={lightboxItem.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="aspect-video w-full bg-[#111111] text-white flex flex-col items-center justify-center p-8 text-center">
                <Play className="w-10 h-10 text-[#22c55e] mb-3" />
                <p className="text-[16px] font-bold mb-1">Video Coming Soon</p>
                <p className="text-[13px] text-white/75 max-w-sm">
                  Add an official YouTube video URL in the Admin Portal to enable playback here.
                </p>
              </div>
            )}
            <div className="p-6">
              <div className="text-[12px] font-medium text-[#15803d] mb-1">{lightboxItem.category}</div>
              <h3 className="text-[22px] font-bold text-black">{lightboxItem.title}</h3>
              {lightboxItem.caption && (
                <p className="text-[14px] text-[#666666] mt-2">{lightboxItem.caption}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </PageShell>
  );
}
