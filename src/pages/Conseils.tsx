import React, { useState, useEffect } from 'react';
import { PageHeroHeader } from '../components/PageHeroHeader';
import { Clock, Youtube, ArrowRight, Search } from 'lucide-react';
import { motion } from 'motion/react';
import { Article } from '../types';
import { safeFetchJson } from '../lib/api';
import { APP_IMAGES, handleImageFallback, resolveOptimizedImage } from '../lib/images';

interface ConseilsProps {
  onSelectArticle: (slug: string) => void;
  setActiveTab: (tab: string) => void;
}

export const Conseils: React.FC<ConseilsProps> = ({ onSelectArticle, setActiveTab }) => {
  const [articles, setArticles] = useState<Article[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    safeFetchJson('/api/conseils').then((data) => {
      if (data?.success && Array.isArray(data.articles)) setArticles(data.articles);
    });
  }, []);

  const filteredArticles = articles.filter(
    (a) =>
      a.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.summary.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="pb-12"
    >
      <PageHeroHeader
        badge="Conseils & Guide Carrière Cameroun"
        title="Conseils Pratiques,"
        highlightText="Guides CV & Entretiens RH"
        description="Articles rédigés par nos experts RH, méthodes éprouvées et vidéos pour rédiger des candidatures impeccables, négocier votre salaire et réussir vos entretiens."
        image={APP_IMAGES.heroOfficeTeam}
        primaryActionText="Améliorer Mon CV avec Mboko Jobs"
        onPrimaryAction={() => setActiveTab('services')}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 pt-6">
        <div className="max-w-md mx-auto relative">
          <Search className="w-4 h-4 text-emerald-600 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Rechercher un conseil (ex: entretien, CV, stage)..."
            className="w-full bg-white border border-slate-200 rounded-2xl pl-11 pr-4 py-3 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600 shadow-sm transition font-medium"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {filteredArticles.map((art, idx) => (
            <motion.div
              key={art.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.35, delay: Math.min(idx * 0.05, 0.2) }}
              whileHover={{ y: -5 }}
              className="bg-white border border-slate-200/90 rounded-3xl overflow-hidden hover:border-emerald-400 transition shadow-lg shadow-slate-200/40 flex flex-col justify-between p-6 space-y-4 group cursor-pointer"
              onClick={() => onSelectArticle(art.slug)}
            >
              <div className="space-y-3">
                <img
                  src={resolveOptimizedImage(art.imageUrl, APP_IMAGES.heroOfficeTeam)}
                  alt={art.title}
                  loading="lazy"
                  decoding="async"
                  onError={(e) => handleImageFallback(e, APP_IMAGES.heroOfficeTeam)}
                  className="w-full h-44 object-cover rounded-2xl border border-slate-100 group-hover:scale-[1.02] transition duration-300"
                />

                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold border border-emerald-200">
                    {art.category}
                  </span>
                  <span className="flex items-center gap-1 font-medium">
                    <Clock className="w-3 h-3 text-slate-400" /> {art.readTime}
                  </span>
                </div>

                <h2 className="text-base font-extrabold text-slate-900 group-hover:text-emerald-700 transition">
                  {art.title}
                </h2>

                <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed font-medium">
                  {art.summary}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-400 text-[11px] font-medium">{art.author}</span>
                <span className="text-emerald-700 font-extrabold flex items-center gap-1">
                  Lire l'article <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </motion.div>
          ))}
        </div>

        <section className="bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl shadow-slate-200/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center text-red-600">
                <Youtube className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Chaîne YouTube Officielle Mboko Jobs
                </h2>
                <p className="text-xs text-slate-500 font-medium">
                  Conseils vidéos, tutoriels CV et interviews d'experts RH
                </p>
              </div>
            </div>

            <a
              href="https://youtube.com"
              target="_blank"
              rel="noreferrer"
              className="hidden sm:flex px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-extrabold rounded-xl text-xs transition items-center gap-2 shadow-md shadow-red-500/20"
            >
              <Youtube className="w-4 h-4" />
              <span>S'abonner à la chaîne</span>
            </a>
          </div>

          <div className="aspect-video w-full rounded-2xl overflow-hidden border border-slate-200 shadow-xl">
            <iframe
              className="w-full h-full"
              src="https://www.youtube.com/embed/dQw4w9WgXcQ"
              title="Mboko Jobs YouTube Channel"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            ></iframe>
          </div>
        </section>
      </div>
    </motion.div>
  );
};
