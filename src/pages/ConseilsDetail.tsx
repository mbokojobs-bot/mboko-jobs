import React, { useEffect, useState } from 'react';
import { ArrowLeft, Clock, User, Award } from 'lucide-react';
import { motion } from 'motion/react';
import { Article } from '../types';
import { safeFetchJson } from '../lib/api';
import { useSEO } from '../hooks/useSEO';
import { APP_IMAGES, handleImageFallback, resolveOptimizedImage } from '../lib/images';

interface ConseilsDetailProps {
  slug: string;
  onBack: () => void;
  setActiveTab: (tab: string) => void;
}

export const ConseilsDetail: React.FC<ConseilsDetailProps> = ({ slug, onBack, setActiveTab }) => {
  const [article, setArticle] = useState<Article | null>(null);
  const [loading, setLoading] = useState(true);

  useSEO(
    `article-${slug}`,
    article
      ? {
          title: `${article.title} | Conseils Carrière Mboko Jobs`,
          description: article.summary || article.content.substring(0, 160),
          ogImage: article.imageUrl || APP_IMAGES.heroOfficeTeam,
          canonicalUrl: window.location.href,
        }
      : undefined
  );

  useEffect(() => {
    safeFetchJson(`/api/conseils/${slug}`)
      .then((data) => {
        if (data?.success) setArticle(data.article);
      })
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="py-20 text-center text-slate-500 space-y-3">
        <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
        <p className="text-xs font-mono font-medium">Chargement de l'article...</p>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="py-16 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Article non trouvé</h2>
        <button
          onClick={onBack}
          className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-200 cursor-pointer"
        >
          Retour aux conseils
        </button>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-8 pb-12"
    >
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs border border-slate-200 transition cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4 text-emerald-600" />
        <span>Retour aux conseils carrière</span>
      </button>

      <div className="bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-3xl p-6 sm:p-10 space-y-6 shadow-xl shadow-slate-200/50">
        <div className="space-y-3 border-b border-slate-100 pb-6">
          <div className="flex items-center gap-3 text-xs text-slate-500 font-medium">
            <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold border border-emerald-200">
              {article.category}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-400" /> {article.readTime}
            </span>
            <span>•</span>
            <span>{article.publishedAt}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight">
            {article.title}
          </h1>

          <div className="flex items-center gap-2 text-xs text-emerald-700 font-bold">
            <User className="w-3.5 h-3.5" />
            <span>Par {article.author}</span>
          </div>
        </div>

        <img
          src={resolveOptimizedImage(article.imageUrl, APP_IMAGES.heroOfficeTeam)}
          alt={article.title}
          loading="eager"
          decoding="async"
          fetchPriority="high"
          onError={(e) => handleImageFallback(e, APP_IMAGES.heroOfficeTeam)}
          className="w-full h-64 object-cover rounded-2xl border border-slate-100 shadow-md"
        />

        <div
          className="prose text-slate-700 text-sm leading-relaxed space-y-4 font-normal"
          dangerouslySetInnerHTML={{ __html: article.content }}
        ></div>

        <div className="p-6 bg-gradient-to-r from-emerald-50 via-white to-teal-50 border border-emerald-200 rounded-2xl space-y-4 mt-8 shadow-md">
          <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm">
            <Award className="w-4 h-4 text-emerald-600" />
            Besoin d'un coup de pouce professionnel ?
          </div>
          <p className="text-xs text-slate-600 font-medium">
            Nos experts RH réécrivent votre CV et vous coachent pour vos futurs entretiens.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setActiveTab('services')}
              className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold rounded-xl text-xs shadow-md shadow-emerald-600/20 transition cursor-pointer"
            >
              Rédiger mon CV
            </button>
            <button
              onClick={() => setActiveTab('admission')}
              className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-extrabold rounded-xl text-xs transition cursor-pointer"
            >
              Déposer mon CV maintenant
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
