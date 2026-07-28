import { CompanyMiniSite, RecruitmentEvent, JobService, Article, PlatformStats } from '../types';

export const initialStats: PlatformStats = {
  cvsProcessed: 1420,
  partnerCompanies: 185,
  eventsOrganized: 28,
  successfulMatches: 640,
};

export const initialMiniSites: CompanyMiniSite[] = [
  {
    id: 'ms-1',
    slug: 'kumba-tech-solutions',
    companyName: 'Kumba Tech Solutions',
    domain: 'Services Informatiques & Digital',
    description: 'Agence de développement informatique, maintenance réseau et transformation digitale pour les PME à Yaoundé et Douala. Nous formons également des jeunes développeurs en alternance.',
    logoUrl: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=300&auto=format&fit=crop&q=80',
    photos: [
      'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=600&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=600&auto=format&fit=crop&q=80'
    ],
    phone: '+237 6 99 00 11 22',
    whatsApp: '+237699001122',
    email: 'contact@kumbatech.cm',
    location: 'Bastos, Yaoundé - Cameroun',
    isVerified: true,
    createdAt: '2026-02-10',
    openPositions: [
      {
        title: 'Développeur Fullstack React/Node.js',
        type: 'CDI / Plein temps',
        description: 'Conception et maintenance de solutions web pour clients locaux et internationaux.'
      },
      {
        title: 'Stagiaire Web Designer UI/UX',
        type: 'Stage académique (3 mois)',
        description: 'Prototypage de maquettes Figma pour applications mobiles.'
      }
    ]
  },
  {
    id: 'ms-2',
    slug: 'sanaga-logistique',
    companyName: 'Sanaga Logistics & Transport',
    domain: 'Transport, Transit & Logistique',
    description: 'Spécialiste du fret terrestre et de la gestion de stock portuaire à Douala. Partenaire privilégié des importateurs et exportateurs d\'Afrique Centrale.',
    logoUrl: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=300&auto=format&fit=crop&q=80',
    photos: [
      'https://images.unsplash.com/photo-1578575437130-527eed3abbec?w=600&auto=format&fit=crop&q=80'
    ],
    phone: '+237 6 77 44 55 66',
    whatsApp: '+237677445566',
    email: 'rh@sanagalogistics.cm',
    location: 'Zone Portuaire, Douala - Cameroun',
    isVerified: true,
    createdAt: '2026-03-15',
    openPositions: [
      {
        title: 'Responsable de Parcs Automobile',
        type: 'CDI',
        description: 'Supervision de la flotte de camionnettes et contrôle de maintenance préventive.'
      }
    ]
  },
  {
    id: 'ms-3',
    slug: 'bamiléké-agri-agro',
    companyName: 'Bami Agro Business',
    domain: 'Agroalimentaire & Transformation',
    description: 'Unité de transformation de fruits locaux (jus naturels, fruits séchés) et distribution dans les supermarchés du Cameroun et sous-région CEMAC.',
    logoUrl: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=300&auto=format&fit=crop&q=80',
    photos: [
      'https://images.unsplash.com/photo-1595855759920-86582396756a?w=600&auto=format&fit=crop&q=80'
    ],
    phone: '+237 6 55 12 34 56',
    whatsApp: '+237655123456',
    email: 'recrutement@bamiagro.com',
    location: 'Bafoussam / Dschang - Cameroun',
    isVerified: true,
    createdAt: '2026-04-01',
    openPositions: [
      {
        title: 'Agents Commerciaux de Terrain',
        type: 'Commission + Prime',
        description: 'Prospection et développement du réseau de revendeurs en région Ouest et Littoral.'
      }
    ]
  }
];

export const initialEvents: RecruitmentEvent[] = [
  {
    id: 'evt-1',
    title: 'Forum Job & Speed Recruiting Yaoundé 2026',
    date: '15 Août 2026',
    time: '09h00 - 17h00',
    location: 'Palais des Sports, Yaoundé',
    format: 'Présentiel',
    description: 'Rencontrez en direct plus de 25 entreprises qui recrutent dans le digital, la gestion, la vente, le BTP et la logistique. Des ateliers de révision de CV seront animés sur place par les experts Mboko Jobs.',
    targetProfiles: ['Développeurs', 'Comptables', 'Commerciaux', 'Chauffeurs', 'Infirmiers', 'Stagiaires'],
    participatingCompanies: ['Kumba Tech Solutions', 'Sanaga Logistics', 'Orange Cameroun Partner', 'Bami Agro', 'Brasseries Reps'],
    imageUrl: 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=800&auto=format&fit=crop&q=80',
    registeredCount: 342,
    isUpcoming: true,
  },
  {
    id: 'evt-2',
    title: 'Webinaire : Réussir son Entretien de Recrutement à l\'International',
    date: '28 Août 2026',
    time: '18h30 - 20h00 (Heure de Yaoundé)',
    location: 'En ligne via Zoom & YouTube Live',
    format: 'En ligne',
    description: 'Un atelier virtuel interactif pour apprendre à pitcher son profil, répondre aux questions pièges des recrooteurs et décrocher un job à distance ou au sein d\'une multinationale.',
    targetProfiles: ['Diplômés universitaires', 'Cadres en reconversion', 'Diaspora africaine'],
    participatingCompanies: ['Mboko Jobs Academy', 'RH Consultants International'],
    imageUrl: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=800&auto=format&fit=crop&q=80',
    registeredCount: 189,
    isUpcoming: true,
  },
  {
    id: 'evt-3',
    title: 'Journée Recrutement Spéciale Stagiaires & Jeunes Diplômés Douala',
    date: '10 Septembre 2026',
    time: '10h00 - 16h00',
    location: 'Hôtel Akwa Palace, Douala',
    format: 'Présentiel',
    description: 'Déposez votre CV directement auprès des responsables RH qui cherchent des stagiaires académiques et professionnels prêts à démarrer dès octobre.',
    targetProfiles: ['Étudiants BTS/Licence/Master', 'Débutants sans expérience'],
    participatingCompanies: ['TotalEnergies Partners', 'Sanaga Logistics', 'SABC Distributeurs'],
    imageUrl: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&auto=format&fit=crop&q=80',
    registeredCount: 215,
    isUpcoming: true,
  }
];

export const initialServices: JobService[] = [
  {
    id: 'srv-1',
    title: 'Rédaction Professionnelle de CV',
    category: 'Rédaction',
    shortDesc: 'Valorisez votre parcours avec un CV moderne, percutant et conforme aux standards ATS des recruteurs.',
    fullDesc: 'Nous restructurons intégralement votre CV pour faire ressortir vos compétences clés, vos réalisations chiffrées et votre potentiel. Design sur-mesure adapté à votre métier, livrable en PDF et Word modifiable.',
    benefits: [
      'Analyse approfondie de votre parcours',
      'Mise en page moderne et professionnelle',
      'Optmisation mots-clés ATS pour grands groupes',
      'Format PDF imprimable + Word modifiable',
      'Livraison sous 24h à 48h'
    ],
    processSteps: [
      'Dépôt de votre ancien CV et objectifs',
      'Échange avec un consultant RH Mboko Jobs',
      'Rédaction et design de la première version',
      'Ajustements et validation finale'
    ],
    startingPrice: '5 000 FCFA',
    iconName: 'FileText',
    popular: true,
  },
  {
    id: 'srv-2',
    title: 'Rédaction de Letter de Motivation Sur-Mesure',
    category: 'Rédaction',
    shortDesc: 'Une lettre personnalisée et captivante qui convainc l\'employeur de vous convoquer en entretien.',
    fullDesc: 'Fini les lettres génériques copiées sur Internet ! Nous rédigeons une lettre personnalisée alignée exactement sur l\'offre d\'emploi ou la candidature spontanée visée.',
    benefits: [
      'Accroche personnalisée et persuasive',
      'Mise en valeur de la synergie profil/entreprise',
      'Ton professionnel et adapté au secteur',
      'Corrections illimitées pendant 7 jours'
    ],
    processSteps: [
      'Fourniture du poste visé et de vos infos',
      'Rédaction personnalisée',
      'Relecture attentive et envoi'
    ],
    startingPrice: '3 500 FCFA',
    iconName: 'Mail',
  },
  {
    id: 'srv-3',
    title: 'Rédaction Administrative & Rapports de Stage',
    category: 'Rédaction',
    shortDesc: 'Rédaction de demandes d\'emploi, lettres de réclamation, plaintes et mise en forme de rapports de stage.',
    fullDesc: 'Assistance rédactionnelle pour vos documents administratifs officiels, demandes de stage académique, lettres formelles et relecture/mise en page de rapports de fin d\'études.',
    benefits: [
      'Respect strict du style administratif formel',
      'Structure académique parfaite pour rapports',
      'Correction d\'orthographe et de grammaire'
    ],
    processSteps: [
      'Transmission du brouillon ou des consignes',
      'Correction & structuration',
      'Remise du document final prêt à déposer'
    ],
    startingPrice: '7 000 FCFA',
    iconName: 'Award',
  },
  {
    id: 'srv-4',
    title: 'Matching & Mise en Relation Candidat / Entreprise',
    category: 'Candidats',
    shortDesc: 'Transmettez votre profil directement dans notre vivier prioritaire diffusé aux PME et recruteurs.',
    fullDesc: 'Mboko Jobs agit comme votre agent de carrière. Dès qu\'une entreprise partenaire exprime un besoin correspondant à votre métier, nous leur proposons votre candidature en priorité.',
    benefits: [
      'Présentation directe aux décisionnaires RH',
      'Soutien et recommandation par Mboko Jobs',
      'Suivi régulier des opportunités correspondantes'
    ],
    processSteps: [
      'Évaluation et qualification du profil',
      'Inclusion dans la CVthèque certifiée',
      'Push direct lors des appels d\'offres RH'
    ],
    startingPrice: 'Gratuit / Option Premium 10 000 FCFA',
    iconName: 'Users',
    popular: true,
  },
  {
    id: 'srv-5',
    title: 'Coaching & Simulation d\'Entretien',
    category: 'Candidats',
    shortDesc: '30 à 60 minutes de simulation intensive par visio ou téléphone pour réussir vos entretiens.',
    fullDesc: 'Entraînez-vous en conditions réelles avec un recruteur expérimenté. Apprenez à répondre à la fameuse question "Parlez-moi de vous", négocier votre salaire et gérer le stress.',
    benefits: [
      'Simulation d\'entretien avec débriefing immédiat',
      'Fiche de synthèse de vos points forts & axes d\'amélioration',
      'Techniques de réponse P.A.R. (Problème, Action, Résultat)'
    ],
    processSteps: [
      'Fixation du RDV par WhatsApp ou appel',
      'Session de coaching à distance',
      'Plan d\'action personnalisé'
    ],
    startingPrice: '10 000 FCFA',
    iconName: 'UserCheck',
  },
  {
    id: 'srv-6',
    title: 'Création de Mini-Site Vitrine d\'Entreprise',
    category: 'Entreprises',
    shortDesc: 'Donnez une visibilité web immédiate et professionnelle à votre PME sans payer de nom de domaine coûteux.',
    fullDesc: 'Une page web complète hébergée sur Mboko Jobs avec vos services, photos, localisation, formulaire de contact et intégration WhatsApp direct.',
    benefits: [
      'Adresse web dédiée (mbokojobs.com/entreprise/votre-nom)',
      'Hébergement & maintenance inclus',
      'Boutons WhatsApp et appel direct',
      'Abonnement annuel très abordable'
    ],
    processSteps: [
      'Envoi des logos, photos et informations',
      'Création et mise en ligne sous 48h',
      'Diffusion sur nos canaux sociaux'
    ],
    startingPrice: '25 000 FCFA / an',
    iconName: 'Globe',
    popular: true,
  },
  {
    id: 'srv-7',
    title: 'Audit CV & Optimisation Profil LinkedIn',
    category: 'Candidats',
    shortDesc: 'Transformez votre profil LinkedIn en aimant à recruteurs et chasseurs de têtes.',
    fullDesc: 'Analyse complète de votre bannière, titre de profil, section "À propos", compétences et recommandations pour booster votre visibilité dans les recherches de recruteurs.',
    benefits: [
      'Audit écrit complet de votre profil',
      'Proposition de rédaction clé en main pour chaque section',
      'Recommandations stratégiques pour le réseau'
    ],
    processSteps: [
      'Analyse du lien LinkedIn',
      'Rapport d\'optimisation livré',
      'Ajustements en direct'
    ],
    startingPrice: '8 000 FCFA',
    iconName: 'Linkedin',
  },
  {
    id: 'srv-8',
    title: 'Organisation d\'Événements de Recrutement Sur-Mesure',
    category: 'Événements',
    shortDesc: 'Pour les entreprises : trouvez rapidement 10 à 50 profils ciblés lors d\'une journée dédiée.',
    fullDesc: 'Organisation de A à Z de votre job dating ou session de recrutement : présélection des candidats, logistique de la salle, communication et modération.',
    benefits: [
      'Sourcing ciblé parmi +1 000 candidats',
      'Gain de temps précieux pour la DRH',
      'Visibilité de marque employeur renforcée'
    ],
    processSteps: [
      'Définition du besoin et du timing',
      'Lancement de la campagne d\'appels',
      'Journée de recrutement opérationnelle'
    ],
    startingPrice: 'Sur Devis',
    iconName: 'Calendar',
  }
];

export const initialArticles: Article[] = [
  {
    id: 'art-1',
    slug: 'comment-faire-un-bon-cv-au-cameroun-en-2026',
    title: 'Comment faire un bon CV adapté aux entreprises au Cameroun en 2026',
    category: 'Conseils CV',
    readTime: '4 min de lecture',
    publishedAt: '2026-07-20',
    summary: 'Découvrez les règles d\'or indispensables pour structurer votre CV, capter l\'attention des recruteurs en moins de 10 secondes et éviter les erreurs éliminatoires.',
    content: `
      <h2>Le CV moderne au Cameroun : ce que recherchent VRAIMENT les recruteurs</h2>
      <p>Au Cameroun et en Afrique centrale, le marché de l'emploi est devenu extrêmement compétitif. Un recruteur consacre en moyenne <strong>7 secondes</strong> à la première lecture d'un CV.</p>

      <h3>1. L'en-tête : Soyez clair et joignable immédiatement</h3>
      <p>Indiquez clairement votre nom, prénom, ville actuelle (ex: Yaoundé, Cameroun), numéro WhatsApp joignable et adresse email professionnelle. Évitez les adresses fantaisistes du type <i>coolboy99@gmail.com</i>.</p>

      <h3>2. L'intitulé du poste (Titre)</h3>
      <p>Ne laissez jamais un CV sans titre ! Indiquez précisément ce que vous cherchez : <i>"Comptable Junior - Spécialiste Sage Saari"</i> ou <i>"Chauffeur de Flotte Logistique - Permis C"</i>.</p>

      <h3>3. Mettez en avant les résultats chiffrés</h3>
      <p>Au lieu d'écrire simplement <i>"Gestion du stock"</i>, écrivez plutôt : <i>"Gestion d'un stock de +500 références avec zéro perte sur 12 mois"</i>. Les chiffres rassurent l'employeur sur vos compétences réelles.</p>

      <h3>4. Format PDF obligatoire</h3>
      <p>Envoyez TOUJOURS votre CV au format PDF sous le nom <strong>CV_Nom_Prenom_IntitulePoste.pdf</strong>. Évitez les formats Word (.docx) qui se déforment sur le téléphone du recruteur.</p>
    `,
    imageUrl: 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?w=800&auto=format&fit=crop&q=80',
    youtubeUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    author: 'Expert RH Mboko Jobs'
  },
  {
    id: 'art-2',
    slug: 'les-5-erreurs-fatalites-en-entretien-dembauche',
    title: 'Les 5 erreurs fatales à éviter lors d\'un entretien d\'embauche',
    category: 'Entretien',
    readTime: '5 min de lecture',
    publishedAt: '2026-07-15',
    summary: 'De la ponctualité à la maîtrise du pitch professionnel, voici les pièges les plus fréquents qui font rater un emploi et comment les surmonter.',
    content: `
      <h2>Pourquoi de bons candidats échouent-ils en entretien ?</h2>
      <p>Avoir un bon CV vous obtient l'entretien, mais c'est votre comportement et votre préparation lors du face-à-face qui vous décrochent le contrat.</p>

      <h3>1. Arriver en retard (ou trop en avance)</h3>
      <p>L'embouteillage à Yaoundé ou Douala n'est pas une excuse acceptable aux yeux d'un DRH. Prévoyez 45 minutes de marge et arrivez sur place 10 minutes avant l'heure fixée.</p>

      <h3>2. Ne rien savoir sur l'entreprise</h3>
      <p>Visitez le site internet ou le mini-site Mboko Jobs de l'entreprise avant l'entretien. Sachez ce qu'elle vend, qui sont ses clients et ses valeurs principales.</p>

      <h3>3. Critiquer son ancien employeur</h3>
      <p>Même si votre précédente expérience s'est mal terminée, restez toujours courtois et orienté solution. Parlez de ce que vous avez appris.</p>

      <h3>4. Ne pas poser de questions à la fin</h3>
      <p>Quand le recruteur vous demande : <i>"Avez-vous des questions ?"</i>, ne dites jamais "Non". Posez une question sur l'équipe ou les objectifs prioritaires du poste.</p>
    `,
    imageUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=800&auto=format&fit=crop&q=80',
    author: 'Conseiller Carrière'
  },
  {
    id: 'art-3',
    slug: 'trouver-un-stage-academique-au-cameroun',
    title: 'Guide complet pour trouver un stage académique ou professionnel au Cameroun',
    category: 'Stages & Jeunes',
    readTime: '6 min de lecture',
    publishedAt: '2026-07-02',
    summary: 'Méthode pas à pas pour les étudiants en BTS, Licence et Master afin d\'obtenir une convention et transformer son stage en premier emploi.',
    content: `
      <h2>Le stage : la meilleure passerelle vers votre premier emploi</h2>
      <p>Trouver un stage peut paraître difficile quand on manque d'expérience. Voici la stratégie qui fonctionne auprès des TPE/PME camerounaises.</p>

      <h3>1. Ne pas attendre les derniers jours de l'université</h3>
      <p>Lancez vos démarches au moins 2 à 3 mois avant le début officiel de la période de stage.</p>

      <h3>2. Ciblez les PME locales qui recherchent des bras</h3>
      <p>Les grandes multinationales reçoivent des milliers de demandes. Consultez l'onglet <strong>Demandes Entreprises</strong> et <strong>Visibilité</strong> sur Mboko Jobs pour contacter directement les gérants de PME.</p>

      <h3>3. Proposez un sujet de projet concret</h3>
      <p>Dans votre lettre de motivation, ne demandez pas seulement "un stage". Dites ce que vous apportez : <i>"Je propose d'aider votre entreprise à automatiser la gestion des factures durant mes 3 mois de stage."</i></p>
    `,
    imageUrl: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800&auto=format&fit=crop&q=80',
    author: 'Équipe Mboko Jobs'
  }
];
