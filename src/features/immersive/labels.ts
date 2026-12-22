import type { Language } from '../../i18n/translations';

/**
 * UI labels for the immersive medicine cards (French first — the BDPM
 * reference data this experience presents is French — with English and
 * Modern Standard Arabic equivalents).
 *
 * Only chrome/labels live here. Medicine record fields are displayed
 * exactly as supplied via props and are never translated or invented.
 */
export interface ImmersiveLabels {
  dialogLabel: string;
  close: string;
  readAloud: string;
  listView: string;
  cardView: string;
  previousCard: string;
  nextCard: string;
  goToCard: string; // "{index}" and "{title}" placeholders
  cardPosition: string; // "{current}" and "{total}" placeholders
  dragHint: string;
  dragHintReducedMotion: string;
  notAvailable: string;
  cards: {
    overview: string;
    composition: string;
    presentation: string;
    source: string;
    safety: string;
  };
  fields: {
    genericName: string;
    manufacturer: string;
    description: string;
    activeIngredients: string;
    strength: string;
    form: string;
    presentation: string;
    barcode: string;
    sourceName: string;
    sourceLink: string;
    verificationStatus: string;
    countryContext: string;
  };
  safety: {
    noVerifiedWarnings: string;
    checkLeaflet: string;
    franceNotMorocco: string;
    noDosage: string;
  };
}

const fr: ImmersiveLabels = {
  dialogLabel: 'Informations immersives sur le médicament',
  close: 'Fermer',
  readAloud: 'Lire à voix haute',
  listView: 'Vue liste',
  cardView: 'Vue cartes',
  previousCard: 'Carte précédente',
  nextCard: 'Carte suivante',
  goToCard: 'Aller à la carte {index} : {title}',
  cardPosition: 'Carte {current} sur {total}',
  dragHint: 'Attrapez la carte pour l’incliner · balayez pour changer de carte',
  dragHintReducedMotion: 'Utilisez les boutons ou les flèches du clavier pour changer de carte',
  notAvailable: 'Non disponible',
  cards: {
    overview: 'Aperçu',
    composition: 'Composition',
    presentation: 'Forme & présentation',
    source: 'Source & vérification',
    safety: 'Sécurité',
  },
  fields: {
    genericName: 'Nom générique',
    manufacturer: 'Laboratoire / fabricant',
    description: 'Description',
    activeIngredients: 'Substances actives',
    strength: 'Teneur',
    form: 'Forme pharmaceutique',
    presentation: 'Présentation',
    barcode: 'Code-barres',
    sourceName: 'Source',
    sourceLink: 'Consulter la source',
    verificationStatus: 'Statut de vérification',
    countryContext: 'Pays de référence',
  },
  safety: {
    noVerifiedWarnings:
      'Aucune mise en garde vérifiée n’est incluse dans cette fiche. L’absence d’avertissement ici ne signifie pas qu’il n’existe aucun risque.',
    checkLeaflet:
      'Vérifiez toujours la notice du produit et demandez conseil à un pharmacien ou à un professionnel de santé en cas de doute.',
    franceNotMorocco:
      'Cette fiche provient d’une référence française : elle ne signifie pas que ce médicament est enregistré ou autorisé au Maroc.',
    noDosage:
      'Aucune posologie n’est fournie ici. Ne commencez, ne modifiez et n’arrêtez aucun traitement sur la base de cette fiche.',
  },
};

const en: ImmersiveLabels = {
  dialogLabel: 'Immersive medicine information',
  close: 'Close',
  readAloud: 'Read aloud',
  listView: 'List view',
  cardView: 'Card view',
  previousCard: 'Previous card',
  nextCard: 'Next card',
  goToCard: 'Go to card {index}: {title}',
  cardPosition: 'Card {current} of {total}',
  dragHint: 'Grab the card to tilt it · swipe to change card',
  dragHintReducedMotion: 'Use the buttons or arrow keys to change card',
  notAvailable: 'Not available',
  cards: {
    overview: 'Overview',
    composition: 'Composition',
    presentation: 'Form & presentation',
    source: 'Source & verification',
    safety: 'Safety',
  },
  fields: {
    genericName: 'Generic name',
    manufacturer: 'Manufacturer',
    description: 'Description',
    activeIngredients: 'Active ingredients',
    strength: 'Strength',
    form: 'Pharmaceutical form',
    presentation: 'Presentation',
    barcode: 'Barcode',
    sourceName: 'Source',
    sourceLink: 'View source',
    verificationStatus: 'Verification status',
    countryContext: 'Reference country',
  },
  safety: {
    noVerifiedWarnings:
      'No verified warnings are included in this record. The absence of a warning here does not mean there is no risk.',
    checkLeaflet:
      'Always check the product leaflet and ask a pharmacist or healthcare professional if anything is unclear.',
    franceNotMorocco:
      'This record comes from a French reference: it does not mean this medicine is registered or authorised in Morocco.',
    noDosage:
      'No dosage information is provided here. Do not start, change or stop any treatment based on this record.',
  },
};

const ar: ImmersiveLabels = {
  dialogLabel: 'معلومات غامرة عن الدواء',
  close: 'إغلاق',
  readAloud: 'القراءة بصوت عالٍ',
  listView: 'عرض القائمة',
  cardView: 'عرض البطاقات',
  previousCard: 'البطاقة السابقة',
  nextCard: 'البطاقة التالية',
  goToCard: 'الانتقال إلى البطاقة {index}: {title}',
  cardPosition: 'البطاقة {current} من {total}',
  dragHint: 'أمسك البطاقة لإمالتها · مرّر لتغيير البطاقة',
  dragHintReducedMotion: 'استخدم الأزرار أو مفاتيح الأسهم لتغيير البطاقة',
  notAvailable: 'غير متوفر',
  cards: {
    overview: 'نظرة عامة',
    composition: 'التركيبة',
    presentation: 'الشكل والتقديم',
    source: 'المصدر والتحقق',
    safety: 'السلامة',
  },
  fields: {
    genericName: 'الاسم العام',
    manufacturer: 'الشركة المصنّعة',
    description: 'الوصف',
    activeIngredients: 'المواد الفعّالة',
    strength: 'التركيز',
    form: 'الشكل الصيدلاني',
    presentation: 'التقديم',
    barcode: 'الرمز الشريطي',
    sourceName: 'المصدر',
    sourceLink: 'عرض المصدر',
    verificationStatus: 'حالة التحقق',
    countryContext: 'بلد المرجع',
  },
  safety: {
    noVerifiedWarnings:
      'لا تتضمن هذه البطاقة أي تحذيرات موثّقة. غياب التحذير هنا لا يعني عدم وجود أي خطر.',
    checkLeaflet: 'تحقق دائمًا من نشرة المنتج واستشر صيدليًا أو مهنيًا صحيًا عند أي شك.',
    franceNotMorocco:
      'تأتي هذه البطاقة من مرجع فرنسي: وهذا لا يعني أن هذا الدواء مسجّل أو مرخّص في المغرب.',
    noDosage: 'لا تُقدَّم أي جرعة هنا. لا تبدأ أو تغيّر أو توقف أي علاج بناءً على هذه البطاقة.',
  },
};

export const immersiveLabels: Record<Language, ImmersiveLabels> = { fr, en, ar };

export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in vars ? String(vars[key]) : match,
  );
}
