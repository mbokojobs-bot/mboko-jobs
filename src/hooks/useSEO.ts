import { useEffect } from 'react';

export interface SEOConfig {
  title?: string;
  description?: string;
  canonicalUrl?: string;
  ogImage?: string;
}

const PAGE_SEO_DATA: Record<string, SEOConfig> = {
  'home': {
    title: "Mboko Jobs Cameroun | Portail Officiel Emploi, Concours & Recrutement",
    description: "Trouvez votre emploi au Cameroun : offres d'emploi à Douala, Yaoundé, annonces de concours administratifs, dépôt de CV en ligne et services RH d'entreprises.",
    ogImage: "https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=1200&auto=format&fit=crop&q=80"
  },
  'annonces': {
    title: "Offres d'Emploi & Concours au Cameroun | Mboko Jobs",
    description: "Consultez toutes les offres d'emploi vérifiées et les arrêtés de concours administratifs au Cameroun. Filtrez par ville (Douala, Yaoundé, Bafoussam, Garoua) et secteur.",
    ogImage: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1200&auto=format&fit=crop&q=80"
  },
  'annonces-concours': {
    title: "Offres d'Emploi & Concours au Cameroun | Mboko Jobs",
    description: "Consultez toutes les offres d'emploi vérifiées et les arrêtés de concours administratifs au Cameroun. Filtrez par ville (Douala, Yaoundé, Bafoussam, Garoua) et secteur.",
    ogImage: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1200&auto=format&fit=crop&q=80"
  },
  'admission': {
    title: "Déposez votre CV & Candidature Spontanée | Mboko Jobs Cameroun",
    description: "Inscrivez-vous et déposez votre CV dans la cvthèque nationale Mboko Jobs pour être contacté directement par les recruteurs et entreprises du Cameroun.",
    ogImage: "https://images.unsplash.com/photo-1586281380349-632531db7ed4?w=1200&auto=format&fit=crop&q=80"
  },
  'demandes-entreprises': {
    title: "Espace Entreprises & Recrutement RH Cameroun | Mboko Jobs",
    description: "Publiez vos offres d'emploi, accédez à la banque de CV vérifiés et lancez vos campagnes de recrutement d'élite avec le support Mboko Jobs.",
    ogImage: "https://images.unsplash.com/photo-1556761175-5973dc0f32e7?w=1200&auto=format&fit=crop&q=80"
  },
  'visibilite': {
    title: "Mini-Sites Vitrines & Branding d'Entreprises | Mboko Jobs Cameroun",
    description: "Découvrez les mini-sites d'entreprises certifiées au Cameroun. Présentez votre marque employeur et vos offres exclusives.",
    ogImage: "https://images.unsplash.com/photo-1497366216548-37526070297c?w=1200&auto=format&fit=crop&q=80"
  },
  'evenements': {
    title: "Forums Emploi & Salons de Recrutement Cameroun | Mboko Jobs",
    description: "Participez aux webinaires, salons d'orientation et événements professionnels RH à Douala, Yaoundé et en visioconférence.",
    ogImage: "https://images.unsplash.com/photo-1511578314322-379afb476865?w=1200&auto=format&fit=crop&q=80"
  },
  'services': {
    title: "Services RH, Conseils & Audit CV | Mboko Jobs Cameroun",
    description: "Accompagnement RH sur-mesure pour candidats et entreprises : révision de CV, coaching d'entretien et audit de recrutement.",
    ogImage: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=1200&auto=format&fit=crop&q=80"
  },
  'conseils': {
    title: "Conseils Carrière & Guides de Recherche d'Emploi | Mboko Jobs",
    description: "Conseils d'experts pour réussir vos entretiens d'embauche, rédiger une lettre de motivation percutante et réussir les concours administratifs.",
    ogImage: "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=1200&auto=format&fit=crop&q=80"
  },
  'a-propos': {
    title: "À Propos de Mboko Jobs Cameroun | Mission, Porteurs de Projet & Engagements RH",
    description: "Découvrez l'ambition, les porteurs de projet (Romaric & Thomas) et la mission de Mboko Jobs : connecter les talents camerounais aux opportunités d'emploi.",
    ogImage: "https://images.unsplash.com/photo-1531482615713-2afd69097998?w=1200&auto=format&fit=crop&q=80"
  },
  'contact': {
    title: "Contact & Assistance RH 7j/7 | Mboko Jobs Cameroun",
    description: "Contactez l'équipe Mboko Jobs via WhatsApp direct, téléphone ou e-mail pour tout renseignement sur vos candidatures ou vos recrutements.",
    ogImage: "https://images.unsplash.com/photo-1423666639041-f56000c27a9a?w=1200&auto=format&fit=crop&q=80"
  },
};

// Route normalizer utility function
function normalizeKey(pathOrTab: string): string {
  if (!pathOrTab) return 'home';
  let cleaned = pathOrTab.trim().toLowerCase();
  if (cleaned.startsWith('#/')) cleaned = cleaned.replace('#/', '');
  if (cleaned.startsWith('/')) cleaned = cleaned.replace('/', '');
  if (cleaned.endsWith('/')) cleaned = cleaned.slice(0, -1);
  
  if (cleaned === '' || cleaned === 'accueil' || cleaned === 'home') return 'home';
  if (cleaned === 'annonces' || cleaned === 'opportunites' || cleaned === 'annonces-concours') return 'annonces-concours';
  if (cleaned === 'depot-cv' || cleaned === 'admission') return 'admission';
  if (cleaned === 'entreprises' || cleaned === 'demandes-entreprises') return 'demandes-entreprises';
  if (cleaned === 'mini-sites' || cleaned === 'visibilite') return 'visibilite';
  if (cleaned === 'events' || cleaned === 'evenements') return 'evenements';
  if (cleaned === 'about' || cleaned === 'a-propos') return 'a-propos';
  if (cleaned === 'contact') return 'contact';
  
  return cleaned;
}

export const useSEO = (activeTabOrPath: string, customSEO?: SEOConfig) => {
  useEffect(() => {
    const key = normalizeKey(activeTabOrPath);
    const config = customSEO || PAGE_SEO_DATA[key] || PAGE_SEO_DATA['home'];
    const fullTitle = config.title || "Mboko Jobs Cameroun | Portail Officiel Emploi & Recrutement";
    const fullDesc = config.description || "Portail emploi certifié au Cameroun pour candidats et recruteurs.";
    const currentUrl = config.canonicalUrl || window.location.href;
    const ogImage = config.ogImage || "https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=1200&auto=format&fit=crop&q=80";

    // 1. Update Document Title
    document.title = fullTitle;

    // Helper to update or create meta tag
    const setMetaTag = (selector: string, attrName: string, attrVal: string, content: string) => {
      let element = document.querySelector(selector);
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attrName, attrVal);
        document.head.appendChild(element);
      }
      element.setAttribute('content', content);
    };

    // 2. Meta Description
    setMetaTag('meta[name="description"]', 'name', 'description', fullDesc);

    // 3. OpenGraph Social Sharing Tags (Facebook, WhatsApp, LinkedIn, Twitter)
    setMetaTag('meta[property="og:site_name"]', 'property', 'og:site_name', 'Mboko Jobs Cameroun');
    setMetaTag('meta[property="og:type"]', 'property', 'og:type', 'website');
    setMetaTag('meta[property="og:title"]', 'property', 'og:title', fullTitle);
    setMetaTag('meta[property="og:description"]', 'property', 'og:description', fullDesc);
    setMetaTag('meta[property="og:url"]', 'property', 'og:url', currentUrl);
    setMetaTag('meta[property="og:image"]', 'property', 'og:image', ogImage);

    // 4. Twitter Card Tags
    setMetaTag('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');
    setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', fullTitle);
    setMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', fullDesc);
    setMetaTag('meta[name="twitter:image"]', 'name', 'twitter:image', ogImage);

    // 5. Canonical Link Tag
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', currentUrl);

  }, [activeTabOrPath, customSEO?.title, customSEO?.description, customSEO?.canonicalUrl, customSEO?.ogImage]);
};

