export const CAMEROON_CONTRACT_TYPES = [
  'CDI',
  'CDD',
  'Stage',
  'Fonction Publique',
  'Freelance',
  'Bourse',
] as const;

export type CameroonContractType = (typeof CAMEROON_CONTRACT_TYPES)[number];

export const CAMEROON_SECTORS = [
  'Informatique & Télécoms',
  'Administration & Fonction Publique',
  'Finance, Banque & Comptabilité',
  'Agroalimentaire & Industrie',
  'Commerce, Vente & Marketing',
  'BTP, Transport & Logistique',
  'Santé & Éducation',
  'Énergie & Mines',
] as const;

export type CameroonSector = (typeof CAMEROON_SECTORS)[number];

export const CAMEROON_CITIES = [
  'Yaoundé',
  'Douala',
  'Bafoussam',
  'Garoua',
  'Bamenda',
  'Kribi',
  'Buea',
  'Maroua',
  'Ngaoundéré',
  'En ligne / Télétravail',
] as const;
