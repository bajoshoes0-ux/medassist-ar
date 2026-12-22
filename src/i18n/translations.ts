/**
 * Core UI translations (PROMPT 11): English, French and Modern Standard
 * Arabic.
 *
 * Honest coverage: this dictionary covers navigation, page titles,
 * dashboard headings/CTAs, scanner tabs, catalog search/filter, medicine
 * detail headings, voice controls, the short safety disclaimer and
 * Settings. Deeper explanatory copy (scanner/OCR guidance, AR capability
 * detail, matching explanations, design-system showcase) and the medicine
 * record data itself remain in English for now — record fields are never
 * machine-translated, because altering displayed medicine information
 * would break the "voice reads existing information unchanged" rule.
 * The Settings page states this coverage limit to the user.
 */
export type Language = 'en' | 'fr' | 'ar';

export const LANGUAGES: {
  code: Language;
  label: string;
  speechLang: string;
  dir: 'ltr' | 'rtl';
}[] = [
  { code: 'en', label: 'English', speechLang: 'en-GB', dir: 'ltr' },
  { code: 'fr', label: 'Français', speechLang: 'fr-FR', dir: 'ltr' },
  { code: 'ar', label: 'العربية', speechLang: 'ar-SA', dir: 'rtl' },
];

export function languageMeta(language: Language) {
  return LANGUAGES.find((entry) => entry.code === language) ?? LANGUAGES[0];
}

export function isLanguage(value: unknown): value is Language {
  return value === 'en' || value === 'fr' || value === 'ar';
}

const en = {
  'nav.dashboard': 'Dashboard',
  'nav.dashboardShort': 'Home',
  'nav.scanner': 'Scanner',
  'nav.scannerShort': 'Scan',
  'nav.medicines': 'My Medicines',
  'nav.medicinesShort': 'Medicines',
  'nav.ar': 'AR Experience',
  'nav.arShort': 'AR',
  'nav.reminders': 'Reminders',
  'nav.settings': 'Settings',
  'nav.primary': 'Primary',
  'nav.primaryMobile': 'Primary mobile',
  'nav.skipToContent': 'Skip to content',
  'nav.online': 'Online',
  'nav.offline': 'Offline',
  'nav.guest': 'Guest',
  'nav.educationalPrototype': 'Educational prototype',
  'nav.designSystem': 'Design system',
  'nav.designSystemShowcase': 'Design system showcase',
  'nav.home': 'home',
  'nav.notifications': 'Notifications',
  'nav.noNotifications': 'No notifications yet',
  'nav.noNotificationsBody':
    'Reminder notifications will appear here in a later prompt. Nothing is scheduled yet.',
  'nav.guestProfileMenu': 'Guest profile menu',
  'nav.guestProfile': 'Guest profile',
  'nav.noAccountYet': 'No account yet — accounts arrive in a later prompt, if at all.',
  'route.dashboardDescription': 'Overview of the prototype and its modules.',
  'route.scannerDescription': 'Camera, barcode and OCR recognition of medicine packaging.',
  'route.medicinesDescription': 'Structured medication information from recognised products.',
  'route.arDescription': 'Augmented visual guidance overlaid on the camera view.',
  'route.remindersDescription': 'Personal medication reminder scheduling.',
  'route.settingsDescription': 'Language, accessibility and application preferences.',
  'route.medicineDetails': 'Medicine details',
  'route.medicineDetailsDescription': 'Structured information for one recognised medicine.',
  'route.pageNotFound': 'Page not found',

  'dashboard.welcome': 'Welcome to MedAssist AR',
  'dashboard.intro':
    'Scan medicine packaging with your smartphone camera and explore clear, structured medication information through an augmented visual interface.',
  'dashboard.scanMedicine': 'Scan a Medicine',
  'dashboard.exploreMedicines': 'Explore Medicines',
  'dashboard.scanPackage': 'Scan a medicine package',
  'dashboard.scanPackageBody':
    'Point the camera at the box so the barcode and printed name can be recognised, then review the structured information before saving it.',
  'dashboard.scanMedicineShort': 'Scan medicine',
  'dashboard.quickActions': 'Quick actions',
  'dashboard.open': 'Open',
  'dashboard.recentScans': 'Recent scans',
  'dashboard.recentScansBody':
    'Example scans shown for demonstration. These are not your scans — real scan history is not connected yet.',
  'dashboard.scanned': 'Scanned',
  'dashboard.details': 'Details',
  'dashboard.openDetailsFor': 'Open details for',
  'dashboard.staySafe': 'Stay safe',
  'dashboard.verifyPackaging': 'Always verify the packaging',
  'dashboard.safetyBody':
    'Check the medicine name and expiry date printed on the physical box, and compare them with what the app shows. If anything is unclear or does not match, consult a qualified healthcare professional or pharmacist before using the medicine.',
  'dashboard.safetyBody2':
    'MedAssist AR is an educational information tool. It does not diagnose conditions or prescribe medication.',
  'dashboard.activity': 'Your activity',
  'dashboard.activityBody':
    'Demonstration statistics calculated from the example data above. Real user data is not connected yet.',
  'dashboard.totalScans': 'Total scans',
  'dashboard.savedMedicines': 'Saved medicines',
  'dashboard.activeReminders': 'Active reminders',
  'dashboard.demonstrationData': 'Demonstration data',
  'quick.scan': 'Scan Medicine',
  'quick.scanDescription': 'Use the camera to recognise packaging.',
  'quick.medicinesDescription': 'See structured medicine information.',
  'quick.ar': 'AR Guide',
  'quick.arDescription': 'Explore the augmented visual guide.',
  'quick.remindersDescription': 'Plan personal medication reminders.',

  'catalog.title': 'My Medicines',
  'catalog.intro':
    'Browse the medicine catalog and open a record for structured information. Search by brand name, generic name or active ingredient, or filter by form.',
  'catalog.searchLabel': 'Search medicines',
  'catalog.searchPlaceholder': 'Brand, generic name or active ingredient',
  'catalog.filterByForm': 'Filter by form',
  'catalog.allForms': 'All forms',
  'catalog.searching': 'Searching the catalog…',
  'catalog.oneFound': '1 medicine found',
  'catalog.manyFound': '{count} medicines found',
  'catalog.loading': 'Loading medicines…',
  'catalog.clearFilters': 'Clear search and filters',
  'catalog.noResults': 'No medicines found',

  'scanner.title': 'Scanner',
  'scanner.intro':
    'Scan the barcode on medicine packaging with your smartphone camera, type the barcode value manually, or photograph the packaging text and read it with OCR. Supported barcode formats: EAN-13, EAN-8, UPC-A, UPC-E, Code 128 and QR Code.',
  'scanner.mode': 'Scanner mode',
  'scanner.barcodeTab': 'Barcode',
  'scanner.ocrTab': 'OCR text',

  'detail.medicineInformation': 'Medicine information',
  'detail.genericName': 'Generic name',
  'detail.manufacturer': 'Manufacturer',
  'detail.demonstrationData': 'Demonstration data',
  'detail.demonstrationRecord': 'Demonstration record',
  'detail.backToCatalog': 'Back to catalog',
  'detail.backToMedicines': 'Back to My Medicines',
  'detail.scanAnother': 'Scan another medicine',
  'detail.viewInAr': 'View in AR',
  'detail.keyFacts': 'Key facts',
  'detail.activeIngredients': 'Active ingredients',
  'detail.verifiedWarnings': 'Verified warnings',
  'detail.verifiedStorage': 'Verified storage instructions',
  'detail.sourceVerification': 'Source & verification',
  'detail.safetyGuidance': 'Safety guidance',
  'detail.safetyShort':
    'Always verify the name, form and expiry date on the physical packaging, and read the packaging leaflet. If anything is unclear, ask a pharmacist or healthcare professional. This app does not diagnose, prescribe, or recommend a dosage, and it cannot say whether a medicine is safe or right for you.',

  'detail.safety1':
    'Always verify the name, form and expiry date on the physical packaging, and read the packaging leaflet.',
  'detail.safety2':
    'If anything is unclear or does not match your packaging, ask a pharmacist or healthcare professional before relying on this page.',
  'detail.safety3':
    'MedAssist AR does not diagnose, prescribe, or recommend a dosage, and it does not advise starting or stopping a medicine.',
  'detail.safety4':
    'This app cannot say whether a medicine is safe or right for you. Only a qualified healthcare professional who knows your situation can advise on that.',
  'detail.safety5':
    'If you feel unwell after taking a medicine, seek professional advice promptly. This app cannot tell whether a medicine caused any symptom.',
  'voice.heading': 'Voice guidance',
  'voice.description':
    'Listen to the information shown on this page, read aloud exactly as displayed. Voice guidance never adds medical recommendations.',
  'voice.readInfo': 'Read medicine information aloud',
  'voice.readWarnings': 'Read warnings aloud',
  'voice.play': 'Play',
  'voice.pause': 'Pause',
  'voice.resume': 'Resume',
  'voice.stop': 'Stop',
  'voice.language': 'Voice language',
  'voice.voice': 'Voice',
  'voice.ready': 'Ready to read aloud.',
  'voice.speaking': 'Speaking…',
  'voice.paused': 'Paused.',
  'voice.error': 'Speech could not be played. The text remains available to read on this page.',
  'voice.unavailable':
    'Voice guidance is not available in this browser. The information remains available to read as text on this page.',
  'voice.noVoiceForLanguage':
    'No voice for the selected language was found on this device. The default voice will be used with the selected language setting; pronunciation may not be correct.',
  'voice.defaultVoice': 'Default voice',

  'settings.title': 'Settings',
  'settings.intro': 'Language, accessibility and application preferences.',
  'settings.language': 'Language',
  'settings.languageDescription':
    'Choose the interface and voice-guidance language. Arabic uses a right-to-left layout.',
  'settings.textSize': 'Text size',
  'settings.textSizeDescription': 'Make text larger across the application.',
  'settings.textStandard': 'Standard',
  'settings.textLarge': 'Large',
  'settings.accessibility': 'Accessibility',
  'settings.accessibilityBody':
    'Voice guidance is available on medicine detail pages. The interface supports keyboard navigation with a visible focus indicator, a skip-to-content link, labelled landmarks, and reduced motion when your device requests it.',
  'settings.coverage': 'Translation coverage',
  'settings.coverageBody':
    'Navigation, page titles, dashboard, catalog search, scanner tabs, medicine detail headings, voice controls and these settings are translated. Some detailed guidance and the medicine record data itself remain in English for now, so displayed medicine information is never altered.',
  'settings.about': 'About',
  'settings.aboutBody':
    'MedAssist AR is an educational prototype. It does not diagnose, prescribe, or recommend dosage.',

  'safety.disclaimerTitle': 'Educational prototype',
  'safety.disclaimer':
    'Educational prototype only. MedAssist AR does not diagnose, prescribe medication, or recommend dosage. Always follow your doctor or pharmacist and the official medicine leaflet.',

  'reminders.title': 'Reminders',
  'reminders.description':
    'Personal reminders the user configures themselves, based on their own prescription or leaflet.',
  'common.retry': 'Retry',
  'common.loadingPage': 'Loading page…',
  'notFound.title': 'Page not found',
  'notFound.body': 'The page you are looking for does not exist in MedAssist AR.',
  'notFound.back': 'Back to dashboard',
  'ar.title': 'AR Experience',
  'ar.chooseRecord': 'Choose a medicine record',
} as const;

export type TranslationKey = keyof typeof en;

const fr: Record<TranslationKey, string> = {
  'nav.dashboard': 'Tableau de bord',
  'nav.dashboardShort': 'Accueil',
  'nav.scanner': 'Scanner',
  'nav.scannerShort': 'Scanner',
  'nav.medicines': 'Mes médicaments',
  'nav.medicinesShort': 'Médicaments',
  'nav.ar': 'Expérience RA',
  'nav.arShort': 'RA',
  'nav.reminders': 'Rappels',
  'nav.settings': 'Paramètres',
  'nav.primary': 'Navigation principale',
  'nav.primaryMobile': 'Navigation principale mobile',
  'nav.skipToContent': 'Aller au contenu',
  'nav.online': 'En ligne',
  'nav.offline': 'Hors ligne',
  'nav.guest': 'Invité',
  'nav.educationalPrototype': 'Prototype éducatif',
  'nav.designSystem': 'Système de design',
  'nav.designSystemShowcase': 'Présentation du système de design',
  'nav.home': 'accueil',
  'nav.notifications': 'Notifications',
  'nav.noNotifications': 'Aucune notification pour le moment',
  'nav.noNotificationsBody':
    'Les notifications de rappel apparaîtront ici dans une prochaine étape. Rien n’est programmé pour le moment.',
  'nav.guestProfileMenu': 'Menu du profil invité',
  'nav.guestProfile': 'Profil invité',
  'nav.noAccountYet':
    'Pas encore de compte — les comptes arriveront dans une prochaine étape, le cas échéant.',
  'route.dashboardDescription': 'Aperçu du prototype et de ses modules.',
  'route.scannerDescription':
    'Reconnaissance par caméra, code-barres et OCR des emballages de médicaments.',
  'route.medicinesDescription': 'Informations structurées sur les médicaments reconnus.',
  'route.arDescription': 'Guidage visuel augmenté superposé à la vue caméra.',
  'route.remindersDescription': 'Programmation de rappels personnels de médicaments.',
  'route.settingsDescription': 'Langue, accessibilité et préférences de l’application.',
  'route.medicineDetails': 'Détails du médicament',
  'route.medicineDetailsDescription': 'Informations structurées sur un médicament reconnu.',
  'route.pageNotFound': 'Page introuvable',
  'dashboard.welcome': 'Bienvenue dans MedAssist AR',
  'dashboard.intro':
    'Scannez l’emballage d’un médicament avec l’appareil photo de votre smartphone et explorez des informations claires et structurées grâce à une interface visuelle augmentée.',
  'dashboard.scanMedicine': 'Scanner un médicament',
  'dashboard.exploreMedicines': 'Explorer les médicaments',
  'dashboard.scanPackage': 'Scanner un emballage de médicament',
  'dashboard.scanPackageBody':
    'Pointez l’appareil photo vers la boîte pour reconnaître le code-barres et le nom imprimé, puis vérifiez les informations structurées avant de les enregistrer.',
  'dashboard.scanMedicineShort': 'Scanner un médicament',
  'dashboard.quickActions': 'Actions rapides',
  'dashboard.open': 'Ouvrir',
  'dashboard.recentScans': 'Scans récents',
  'dashboard.recentScansBody':
    'Exemples de scans présentés à titre de démonstration. Ce ne sont pas vos scans — l’historique réel n’est pas encore connecté.',
  'dashboard.scanned': 'Scanné le',
  'dashboard.details': 'Détails',
  'dashboard.openDetailsFor': 'Ouvrir les détails de',
  'dashboard.staySafe': 'Restez en sécurité',
  'dashboard.verifyPackaging': 'Vérifiez toujours l’emballage',
  'dashboard.safetyBody':
    'Vérifiez le nom du médicament et la date de péremption imprimés sur la boîte physique, et comparez-les avec ce que l’application affiche. En cas de doute ou de différence, consultez un professionnel de santé qualifié ou un pharmacien avant d’utiliser le médicament.',
  'dashboard.safetyBody2':
    'MedAssist AR est un outil d’information éducatif. Il ne pose pas de diagnostic et ne prescrit pas de médicaments.',
  'dashboard.activity': 'Votre activité',
  'dashboard.activityBody':
    'Statistiques de démonstration calculées à partir des exemples ci-dessus. Les données réelles ne sont pas encore connectées.',
  'dashboard.totalScans': 'Scans au total',
  'dashboard.savedMedicines': 'Médicaments enregistrés',
  'dashboard.activeReminders': 'Rappels actifs',
  'dashboard.demonstrationData': 'Données de démonstration',
  'quick.scan': 'Scanner un médicament',
  'quick.scanDescription': 'Utilisez l’appareil photo pour reconnaître l’emballage.',
  'quick.medicinesDescription': 'Consultez les informations structurées sur les médicaments.',
  'quick.ar': 'Guide RA',
  'quick.arDescription': 'Explorez le guide visuel augmenté.',
  'quick.remindersDescription': 'Planifiez vos rappels personnels de médicaments.',
  'catalog.title': 'Mes médicaments',
  'catalog.intro':
    'Parcourez le catalogue de médicaments et ouvrez une fiche pour des informations structurées. Recherchez par nom de marque, nom générique ou principe actif, ou filtrez par forme.',
  'catalog.searchLabel': 'Rechercher des médicaments',
  'catalog.searchPlaceholder': 'Marque, nom générique ou principe actif',
  'catalog.filterByForm': 'Filtrer par forme',
  'catalog.allForms': 'Toutes les formes',
  'catalog.searching': 'Recherche dans le catalogue…',
  'catalog.oneFound': '1 médicament trouvé',
  'catalog.manyFound': '{count} médicaments trouvés',
  'catalog.loading': 'Chargement des médicaments…',
  'catalog.clearFilters': 'Effacer la recherche et les filtres',
  'catalog.noResults': 'Aucun médicament trouvé',
  'scanner.title': 'Scanner',
  'scanner.intro':
    'Scannez le code-barres sur l’emballage du médicament avec l’appareil photo de votre smartphone, saisissez la valeur manuellement, ou photographiez le texte de l’emballage pour le lire avec l’OCR. Formats pris en charge : EAN-13, EAN-8, UPC-A, UPC-E, Code 128 et QR Code.',
  'scanner.mode': 'Mode du scanner',
  'scanner.barcodeTab': 'Code-barres',
  'scanner.ocrTab': 'Texte OCR',
  'detail.medicineInformation': 'Informations sur le médicament',
  'detail.genericName': 'Nom générique',
  'detail.manufacturer': 'Fabricant',
  'detail.demonstrationData': 'Données de démonstration',
  'detail.demonstrationRecord': 'Fiche de démonstration',
  'detail.backToCatalog': 'Retour au catalogue',
  'detail.backToMedicines': 'Retour à Mes médicaments',
  'detail.scanAnother': 'Scanner un autre médicament',
  'detail.viewInAr': 'Voir en RA',
  'detail.keyFacts': 'Informations clés',
  'detail.activeIngredients': 'Principes actifs',
  'detail.verifiedWarnings': 'Avertissements vérifiés',
  'detail.verifiedStorage': 'Instructions de conservation vérifiées',
  'detail.sourceVerification': 'Source et vérification',
  'detail.safetyGuidance': 'Conseils de sécurité',
  'detail.safetyShort':
    'Vérifiez toujours le nom, la forme et la date de péremption sur l’emballage physique, et lisez la notice. En cas de doute, demandez à un pharmacien ou à un professionnel de santé. Cette application ne pose pas de diagnostic, ne prescrit pas et ne recommande pas de posologie, et elle ne peut pas dire si un médicament est sûr ou adapté pour vous.',
  'detail.safety1':
    'Vérifiez toujours le nom, la forme et la date de péremption sur l’emballage physique, et lisez la notice.',
  'detail.safety2':
    'Si quelque chose n’est pas clair ou ne correspond pas à votre emballage, demandez à un pharmacien ou à un professionnel de santé avant de vous fier à cette page.',
  'detail.safety3':
    'MedAssist AR ne pose pas de diagnostic, ne prescrit pas et ne recommande pas de posologie, et il ne conseille pas de commencer ou d’arrêter un médicament.',
  'detail.safety4':
    'Cette application ne peut pas dire si un médicament est sûr ou adapté pour vous. Seul un professionnel de santé qualifié qui connaît votre situation peut vous conseiller.',
  'detail.safety5':
    'Si vous vous sentez mal après avoir pris un médicament, demandez rapidement un avis professionnel. Cette application ne peut pas dire si un médicament a causé un symptôme.',
  'voice.heading': 'Guidage vocal',
  'voice.description':
    'Écoutez les informations affichées sur cette page, lues à voix haute exactement comme elles sont affichées. Le guidage vocal n’ajoute jamais de recommandations médicales.',
  'voice.readInfo': 'Lire les informations du médicament à voix haute',
  'voice.readWarnings': 'Lire les avertissements à voix haute',
  'voice.play': 'Lire',
  'voice.pause': 'Pause',
  'voice.resume': 'Reprendre',
  'voice.stop': 'Arrêter',
  'voice.language': 'Langue de la voix',
  'voice.voice': 'Voix',
  'voice.ready': 'Prêt à lire à voix haute.',
  'voice.speaking': 'Lecture en cours…',
  'voice.paused': 'En pause.',
  'voice.error': 'La lecture vocale n’a pas pu démarrer. Le texte reste disponible sur cette page.',
  'voice.unavailable':
    'Le guidage vocal n’est pas disponible dans ce navigateur. Les informations restent disponibles en texte sur cette page.',
  'voice.noVoiceForLanguage':
    'Aucune voix pour la langue sélectionnée n’a été trouvée sur cet appareil. La voix par défaut sera utilisée avec le réglage de langue sélectionné ; la prononciation peut être incorrecte.',
  'voice.defaultVoice': 'Voix par défaut',
  'settings.title': 'Paramètres',
  'settings.intro': 'Langue, accessibilité et préférences de l’application.',
  'settings.language': 'Langue',
  'settings.languageDescription':
    'Choisissez la langue de l’interface et du guidage vocal. L’arabe utilise une mise en page de droite à gauche.',
  'settings.textSize': 'Taille du texte',
  'settings.textSizeDescription': 'Agrandir le texte dans toute l’application.',
  'settings.textStandard': 'Standard',
  'settings.textLarge': 'Grand',
  'settings.accessibility': 'Accessibilité',
  'settings.accessibilityBody':
    'Le guidage vocal est disponible sur les pages de détails des médicaments. L’interface prend en charge la navigation au clavier avec un indicateur de focus visible, un lien d’accès direct au contenu, des repères étiquetés et la réduction des animations lorsque votre appareil la demande.',
  'settings.coverage': 'Couverture de la traduction',
  'settings.coverageBody':
    'La navigation, les titres de pages, le tableau de bord, la recherche du catalogue, les onglets du scanner, les titres des détails du médicament, les contrôles vocaux et ces paramètres sont traduits. Certaines explications détaillées et les données des fiches de médicaments restent en anglais pour le moment, afin que les informations affichées ne soient jamais modifiées.',
  'settings.about': 'À propos',
  'settings.aboutBody':
    'MedAssist AR est un prototype éducatif. Il ne pose pas de diagnostic, ne prescrit pas et ne recommande pas de posologie.',
  'safety.disclaimerTitle': 'Prototype éducatif',
  'safety.disclaimer':
    'Prototype éducatif uniquement. MedAssist AR ne pose pas de diagnostic, ne prescrit pas de médicaments et ne recommande pas de posologie. Suivez toujours les conseils de votre médecin ou pharmacien et la notice officielle du médicament.',
  'reminders.title': 'Rappels',
  'reminders.description':
    'Rappels personnels configurés par l’utilisateur, sur la base de sa propre ordonnance ou de la notice.',
  'common.retry': 'Réessayer',
  'common.loadingPage': 'Chargement de la page…',
  'notFound.title': 'Page introuvable',
  'notFound.body': 'La page que vous cherchez n’existe pas dans MedAssist AR.',
  'notFound.back': 'Retour au tableau de bord',
  'ar.title': 'Expérience RA',
  'ar.chooseRecord': 'Choisir une fiche de médicament',
};

const ar: Record<TranslationKey, string> = {
  'nav.dashboard': 'لوحة التحكم',
  'nav.dashboardShort': 'الرئيسية',
  'nav.scanner': 'الماسح',
  'nav.scannerShort': 'مسح',
  'nav.medicines': 'أدويتي',
  'nav.medicinesShort': 'الأدوية',
  'nav.ar': 'تجربة الواقع المعزز',
  'nav.arShort': 'الواقع المعزز',
  'nav.reminders': 'التذكيرات',
  'nav.settings': 'الإعدادات',
  'nav.primary': 'التنقل الرئيسي',
  'nav.primaryMobile': 'التنقل الرئيسي للجوال',
  'nav.skipToContent': 'تخطي إلى المحتوى',
  'nav.online': 'متصل',
  'nav.offline': 'غير متصل',
  'nav.guest': 'زائر',
  'nav.educationalPrototype': 'نموذج تعليمي',
  'nav.designSystem': 'نظام التصميم',
  'nav.designSystemShowcase': 'عرض نظام التصميم',
  'nav.home': 'الصفحة الرئيسية',
  'nav.notifications': 'الإشعارات',
  'nav.noNotifications': 'لا توجد إشعارات بعد',
  'nav.noNotificationsBody': 'ستظهر إشعارات التذكير هنا في خطوة لاحقة. لا شيء مجدول بعد.',
  'nav.guestProfileMenu': 'قائمة ملف الزائر',
  'nav.guestProfile': 'ملف الزائر',
  'nav.noAccountYet': 'لا يوجد حساب بعد — ستأتي الحسابات في خطوة لاحقة إن وُجدت.',
  'route.dashboardDescription': 'نظرة عامة على النموذج ووحداته.',
  'route.scannerDescription':
    'التعرف على عبوات الأدوية بالكاميرا والرمز الشريطي والتعرف الضوئي على النص.',
  'route.medicinesDescription': 'معلومات منظمة عن الأدوية التي تم التعرف عليها.',
  'route.arDescription': 'إرشاد بصري معزز يظهر فوق عرض الكاميرا.',
  'route.remindersDescription': 'جدولة التذكيرات الشخصية بالأدوية.',
  'route.settingsDescription': 'اللغة وإمكانية الوصول وتفضيلات التطبيق.',
  'route.medicineDetails': 'تفاصيل الدواء',
  'route.medicineDetailsDescription': 'معلومات منظمة عن دواء واحد تم التعرف عليه.',
  'route.pageNotFound': 'الصفحة غير موجودة',
  'dashboard.welcome': 'مرحباً بك في MedAssist AR',
  'dashboard.intro':
    'امسح عبوة الدواء بكاميرا هاتفك الذكي واستكشف معلومات واضحة ومنظمة عن الدواء عبر واجهة بصرية معززة.',
  'dashboard.scanMedicine': 'مسح دواء',
  'dashboard.exploreMedicines': 'استكشاف الأدوية',
  'dashboard.scanPackage': 'مسح عبوة دواء',
  'dashboard.scanPackageBody':
    'وجّه الكاميرا نحو العلبة للتعرف على الرمز الشريطي والاسم المطبوع، ثم راجع المعلومات المنظمة قبل حفظها.',
  'dashboard.scanMedicineShort': 'مسح دواء',
  'dashboard.quickActions': 'إجراءات سريعة',
  'dashboard.open': 'فتح',
  'dashboard.recentScans': 'عمليات المسح الأخيرة',
  'dashboard.recentScansBody':
    'أمثلة على عمليات مسح معروضة للتوضيح. هذه ليست عمليات المسح الخاصة بك — سجل المسح الحقيقي غير متصل بعد.',
  'dashboard.scanned': 'تم المسح في',
  'dashboard.details': 'التفاصيل',
  'dashboard.openDetailsFor': 'فتح تفاصيل',
  'dashboard.staySafe': 'حافظ على سلامتك',
  'dashboard.verifyPackaging': 'تحقق دائماً من العبوة',
  'dashboard.safetyBody':
    'تحقق من اسم الدواء وتاريخ انتهاء الصلاحية المطبوعين على العلبة الفعلية، وقارنهما بما يعرضه التطبيق. إذا كان أي شيء غير واضح أو غير متطابق، فاستشر مختصاً صحياً مؤهلاً أو صيدلياً قبل استخدام الدواء.',
  'dashboard.safetyBody2': 'MedAssist AR أداة معلومات تعليمية. لا يشخّص الحالات ولا يصف الأدوية.',
  'dashboard.activity': 'نشاطك',
  'dashboard.activityBody':
    'إحصاءات توضيحية محسوبة من البيانات المثال أعلاه. البيانات الحقيقية للمستخدم غير متصلة بعد.',
  'dashboard.totalScans': 'إجمالي عمليات المسح',
  'dashboard.savedMedicines': 'الأدوية المحفوظة',
  'dashboard.activeReminders': 'التذكيرات النشطة',
  'dashboard.demonstrationData': 'بيانات توضيحية',
  'quick.scan': 'مسح دواء',
  'quick.scanDescription': 'استخدم الكاميرا للتعرف على العبوة.',
  'quick.medicinesDescription': 'عرض معلومات منظمة عن الأدوية.',
  'quick.ar': 'دليل الواقع المعزز',
  'quick.arDescription': 'استكشف الدليل البصري المعزز.',
  'quick.remindersDescription': 'خطط لتذكيراتك الشخصية بالأدوية.',
  'catalog.title': 'أدويتي',
  'catalog.intro':
    'تصفح دليل الأدوية وافتح سجلاً للحصول على معلومات منظمة. ابحث بالاسم التجاري أو الاسم العام أو المادة الفعالة، أو صفِّ حسب الشكل.',
  'catalog.searchLabel': 'البحث عن الأدوية',
  'catalog.searchPlaceholder': 'الاسم التجاري أو الاسم العام أو المادة الفعالة',
  'catalog.filterByForm': 'التصفية حسب الشكل',
  'catalog.allForms': 'كل الأشكال',
  'catalog.searching': 'جارٍ البحث في الدليل…',
  'catalog.oneFound': 'تم العثور على دواء واحد',
  'catalog.manyFound': 'تم العثور على {count} من الأدوية',
  'catalog.loading': 'جارٍ تحميل الأدوية…',
  'catalog.clearFilters': 'مسح البحث والتصفية',
  'catalog.noResults': 'لم يتم العثور على أدوية',
  'scanner.title': 'الماسح',
  'scanner.intro':
    'امسح الرمز الشريطي على عبوة الدواء بكاميرا هاتفك الذكي، أو أدخل قيمة الرمز يدوياً، أو صوّر نص العبوة واقرأه بالتعرف الضوئي. الصيغ المدعومة: EAN-13 وEAN-8 وUPC-A وUPC-E وCode 128 وQR Code.',
  'scanner.mode': 'وضع الماسح',
  'scanner.barcodeTab': 'الرمز الشريطي',
  'scanner.ocrTab': 'نص التعرف الضوئي',
  'detail.medicineInformation': 'معلومات الدواء',
  'detail.genericName': 'الاسم العام',
  'detail.manufacturer': 'الشركة المصنعة',
  'detail.demonstrationData': 'بيانات توضيحية',
  'detail.demonstrationRecord': 'سجل توضيحي',
  'detail.backToCatalog': 'العودة إلى الدليل',
  'detail.backToMedicines': 'العودة إلى أدويتي',
  'detail.scanAnother': 'مسح دواء آخر',
  'detail.viewInAr': 'العرض في الواقع المعزز',
  'detail.keyFacts': 'معلومات أساسية',
  'detail.activeIngredients': 'المواد الفعالة',
  'detail.verifiedWarnings': 'تحذيرات موثقة',
  'detail.verifiedStorage': 'تعليمات تخزين موثقة',
  'detail.sourceVerification': 'المصدر والتحقق',
  'detail.safetyGuidance': 'إرشادات السلامة',
  'detail.safetyShort':
    'تحقق دائماً من الاسم والشكل وتاريخ انتهاء الصلاحية على العبوة الفعلية، واقرأ نشرة العبوة. إذا كان أي شيء غير واضح، فاسأل صيدلياً أو مختصاً صحياً. هذا التطبيق لا يشخّص ولا يصف ولا يوصي بجرعة، ولا يستطيع أن يقول ما إذا كان دواء ما آمناً أو مناسباً لك.',
  'detail.safety1':
    'تحقق دائماً من الاسم والشكل وتاريخ انتهاء الصلاحية على العبوة الفعلية، واقرأ نشرة العبوة.',
  'detail.safety2':
    'إذا كان أي شيء غير واضح أو غير متطابق مع عبوتك، فاسأل صيدلياً أو مختصاً صحياً قبل الاعتماد على هذه الصفحة.',
  'detail.safety3': 'MedAssist AR لا يشخّص ولا يصف ولا يوصي بجرعة، ولا ينصح ببدء دواء أو إيقافه.',
  'detail.safety4':
    'لا يستطيع هذا التطبيق أن يقول ما إذا كان دواء ما آمناً أو مناسباً لك. وحده مختص صحي مؤهل يعرف حالتك يستطيع أن ينصحك بذلك.',
  'detail.safety5':
    'إذا شعرت بتوعك بعد تناول دواء، فاطلب المشورة المهنية فوراً. لا يستطيع هذا التطبيق أن يحدد ما إذا كان دواء ما قد سبب أي عرض.',
  'voice.heading': 'الإرشاد الصوتي',
  'voice.description':
    'استمع إلى المعلومات المعروضة في هذه الصفحة، تُقرأ بصوت عالٍ تماماً كما هي معروضة. الإرشاد الصوتي لا يضيف أبداً توصيات طبية.',
  'voice.readInfo': 'قراءة معلومات الدواء بصوت عالٍ',
  'voice.readWarnings': 'قراءة التحذيرات بصوت عالٍ',
  'voice.play': 'تشغيل',
  'voice.pause': 'إيقاف مؤقت',
  'voice.resume': 'استئناف',
  'voice.stop': 'إيقاف',
  'voice.language': 'لغة الصوت',
  'voice.voice': 'الصوت',
  'voice.ready': 'جاهز للقراءة بصوت عالٍ.',
  'voice.speaking': 'جارٍ القراءة…',
  'voice.paused': 'متوقف مؤقتاً.',
  'voice.error': 'تعذر تشغيل الصوت. يبقى النص متاحاً للقراءة في هذه الصفحة.',
  'voice.unavailable':
    'الإرشاد الصوتي غير متاح في هذا المتصفح. تبقى المعلومات متاحة للقراءة كنص في هذه الصفحة.',
  'voice.noVoiceForLanguage':
    'لم يتم العثور على صوت للغة المحددة على هذا الجهاز. سيُستخدم الصوت الافتراضي مع إعداد اللغة المحددة؛ وقد لا يكون النطق صحيحاً.',
  'voice.defaultVoice': 'الصوت الافتراضي',
  'settings.title': 'الإعدادات',
  'settings.intro': 'اللغة وإمكانية الوصول وتفضيلات التطبيق.',
  'settings.language': 'اللغة',
  'settings.languageDescription':
    'اختر لغة الواجهة والإرشاد الصوتي. تستخدم العربية تخطيطاً من اليمين إلى اليسار.',
  'settings.textSize': 'حجم النص',
  'settings.textSizeDescription': 'تكبير النص في جميع أنحاء التطبيق.',
  'settings.textStandard': 'عادي',
  'settings.textLarge': 'كبير',
  'settings.accessibility': 'إمكانية الوصول',
  'settings.accessibilityBody':
    'الإرشاد الصوتي متاح في صفحات تفاصيل الأدوية. تدعم الواجهة التنقل بلوحة المفاتيح مع مؤشر تركيز واضح، ورابطاً للتخطي إلى المحتوى، ومعالم موسومة، وتقليل الحركة عندما يطلب جهازك ذلك.',
  'settings.coverage': 'نطاق الترجمة',
  'settings.coverageBody':
    'التنقل وعناوين الصفحات ولوحة التحكم وبحث الدليل وألسنة الماسح وعناوين تفاصيل الدواء وأدوات التحكم الصوتي وهذه الإعدادات مترجمة. تبقى بعض الإرشادات التفصيلية وبيانات سجلات الأدوية نفسها باللغة الإنجليزية حالياً، حتى لا تتغير معلومات الدواء المعروضة أبداً.',
  'settings.about': 'حول التطبيق',
  'settings.aboutBody': 'MedAssist AR نموذج تعليمي. لا يشخّص ولا يصف ولا يوصي بجرعة.',
  'safety.disclaimerTitle': 'نموذج تعليمي',
  'safety.disclaimer':
    'نموذج تعليمي فقط. MedAssist AR لا يشخّص ولا يصف الأدوية ولا يوصي بجرعة. اتبع دائماً طبيبك أو الصيدلي ونشرة الدواء الرسمية.',
  'reminders.title': 'التذكيرات',
  'reminders.description': 'تذكيرات شخصية يضبطها المستخدم بنفسه، استناداً إلى وصفته أو النشرة.',
  'common.retry': 'إعادة المحاولة',
  'common.loadingPage': 'جارٍ تحميل الصفحة…',
  'notFound.title': 'الصفحة غير موجودة',
  'notFound.body': 'الصفحة التي تبحث عنها غير موجودة في MedAssist AR.',
  'notFound.back': 'العودة إلى لوحة التحكم',
  'ar.title': 'تجربة الواقع المعزز',
  'ar.chooseRecord': 'اختيار سجل دواء',
};

export const translations: Record<Language, Record<TranslationKey, string>> = { en, fr, ar };

export function translate(
  language: Language,
  key: TranslationKey,
  vars?: Record<string, string | number>,
): string {
  let text = translations[language][key] ?? translations.en[key] ?? key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}
