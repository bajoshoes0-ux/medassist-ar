/**
 * Spoken-text builder (PROMPT 11) — pure and safety-tested.
 *
 * Builds the script voice guidance reads from a medicine record. Rules:
 * - Only fields already displayed on the detail page are read, unchanged.
 *   Labels/framing follow the selected language; record values themselves
 *   are never translated or altered.
 * - Warnings/storage items are read ONLY for verified records with
 *   sourced items — exactly like WarningBanner. Otherwise the displayed
 *   uncertainty wording is read instead (never invented warnings).
 * - Demo records always carry the demonstration disclaimer.
 * - No dosage, diagnosis, prescription, start/stop or safe-for-a-person
 *   content is ever added. Packaging strength, when present, is read as
 *   printed with the same "not an instruction" note shown on the page.
 */
import type { Language } from '../../i18n/translations';
import type { Medicine } from '../../types/medicine';

interface ScriptLabels {
  medicineInformation: string;
  brandName: string;
  genericName: string;
  manufacturer: string;
  activeIngredients: string;
  form: string;
  packagingStrength: string;
  strengthNote: string;
  barcode: string;
  demoBarcode: string;
  description: string;
  notAvailable: string;
  noIngredients: string;
  verifiedWarnings: string;
  verifiedStorage: string;
  noVerifiedWarnings: string;
  noVerifiedStorage: string;
  verifiedEmptyWarnings: string;
  verifiedEmptyStorage: string;
  fromSource: string;
  checkLeaflet: string;
  demoDisclaimer: string;
  unverifiedNote: string;
  verifiedNote: string;
  safetyShort: string;
  warningsFor: string;
}

const LABELS: Record<Language, ScriptLabels> = {
  en: {
    medicineInformation: 'Medicine information',
    brandName: 'Brand name',
    genericName: 'Generic name',
    manufacturer: 'Manufacturer',
    activeIngredients: 'Active ingredients',
    form: 'Form',
    packagingStrength: 'Packaging strength',
    strengthNote: 'Strength printed on the packaging — not an instruction on how much to take.',
    barcode: 'Barcode',
    demoBarcode: 'demo barcode',
    description: 'Description',
    notAvailable: 'Not available in this record',
    noIngredients:
      'No active ingredients are listed in this record. Not available in this record — check the packaging leaflet and ask a pharmacist or healthcare professional.',
    verifiedWarnings: 'Verified warnings',
    verifiedStorage: 'Verified storage instructions',
    noVerifiedWarnings:
      'No verified warnings in this record. This does not mean the medicine has no warnings. Check the packaging leaflet and ask a pharmacist or healthcare professional.',
    noVerifiedStorage:
      'No verified storage instructions in this record. This does not mean the medicine has no storage requirements. Check the packaging leaflet and ask a pharmacist or healthcare professional.',
    verifiedEmptyWarnings:
      'No warnings are listed in the verified source for this record. This does not mean the medicine has no warnings. Check the packaging leaflet and ask a pharmacist or healthcare professional.',
    verifiedEmptyStorage:
      'No storage instructions are listed in the verified source for this record. This does not mean the medicine has no storage requirements. Check the packaging leaflet and ask a pharmacist or healthcare professional.',
    fromSource: 'From source',
    checkLeaflet: 'Always check the packaging leaflet for the full, current text.',
    demoDisclaimer:
      'Demonstration record. This is a fictitious record for demonstration — not a real product, not medical information. Do not use it to make decisions about any real medicine.',
    unverifiedNote:
      'This record has not been checked against a verified source, so treat its details as uncertain.',
    verifiedNote:
      'This record was checked against the source named on this page. That does not mean the medicine is safe or right for you.',
    safetyShort:
      'Always verify the name, form and expiry date on the physical packaging, and read the packaging leaflet. If anything is unclear, ask a pharmacist or healthcare professional. This app does not diagnose, prescribe, or recommend a dosage, and it cannot say whether a medicine is safe or right for you.',
    warningsFor: 'Warnings',
  },
  fr: {
    medicineInformation: 'Informations sur le médicament',
    brandName: 'Nom de marque',
    genericName: 'Nom générique',
    manufacturer: 'Fabricant',
    activeIngredients: 'Principes actifs',
    form: 'Forme',
    packagingStrength: 'Dosage indiqué sur l’emballage',
    strengthNote:
      'Dosage imprimé sur l’emballage — ce n’est pas une instruction sur la quantité à prendre.',
    barcode: 'Code-barres',
    demoBarcode: 'code-barres de démonstration',
    description: 'Description',
    notAvailable: 'Non disponible dans cette fiche',
    noIngredients:
      'Aucun principe actif n’est répertorié dans cette fiche. Non disponible dans cette fiche — consultez la notice de l’emballage et demandez à un pharmacien ou à un professionnel de santé.',
    verifiedWarnings: 'Avertissements vérifiés',
    verifiedStorage: 'Instructions de conservation vérifiées',
    noVerifiedWarnings:
      'Aucun avertissement vérifié dans cette fiche. Cela ne signifie pas que le médicament n’a pas d’avertissements. Consultez la notice de l’emballage et demandez à un pharmacien ou à un professionnel de santé.',
    noVerifiedStorage:
      'Aucune instruction de conservation vérifiée dans cette fiche. Cela ne signifie pas que le médicament n’a pas d’exigences de conservation. Consultez la notice de l’emballage et demandez à un pharmacien ou à un professionnel de santé.',
    verifiedEmptyWarnings:
      'Aucun avertissement n’est répertorié dans la source vérifiée pour cette fiche. Cela ne signifie pas que le médicament n’a pas d’avertissements. Consultez la notice de l’emballage et demandez à un pharmacien ou à un professionnel de santé.',
    verifiedEmptyStorage:
      'Aucune instruction de conservation n’est répertoriée dans la source vérifiée pour cette fiche. Cela ne signifie pas que le médicament n’a pas d’exigences de conservation. Consultez la notice de l’emballage et demandez à un pharmacien ou à un professionnel de santé.',
    fromSource: 'Source',
    checkLeaflet: 'Consultez toujours la notice de l’emballage pour le texte complet et à jour.',
    demoDisclaimer:
      'Fiche de démonstration. Il s’agit d’une fiche fictive de démonstration — pas un produit réel, pas une information médicale. Ne l’utilisez pas pour prendre des décisions concernant un médicament réel.',
    unverifiedNote:
      'Cette fiche n’a pas été vérifiée par rapport à une source vérifiée ; considérez donc ses détails comme incertains.',
    verifiedNote:
      'Cette fiche a été vérifiée par rapport à la source nommée sur cette page. Cela ne signifie pas que le médicament est sûr ou adapté pour vous.',
    safetyShort:
      'Vérifiez toujours le nom, la forme et la date de péremption sur l’emballage physique, et lisez la notice. En cas de doute, demandez à un pharmacien ou à un professionnel de santé. Cette application ne pose pas de diagnostic, ne prescrit pas et ne recommande pas de posologie, et elle ne peut pas dire si un médicament est sûr ou adapté pour vous.',
    warningsFor: 'Avertissements',
  },
  ar: {
    medicineInformation: 'معلومات الدواء',
    brandName: 'الاسم التجاري',
    genericName: 'الاسم العام',
    manufacturer: 'الشركة المصنعة',
    activeIngredients: 'المواد الفعالة',
    form: 'الشكل',
    packagingStrength: 'التركيز المكتوب على العبوة',
    strengthNote: 'التركيز المطبوع على العبوة — ليس تعليمات بشأن الكمية التي يجب تناولها.',
    barcode: 'الرمز الشريطي',
    demoBarcode: 'رمز شريطي توضيحي',
    description: 'الوصف',
    notAvailable: 'غير متوفر في هذا السجل',
    noIngredients:
      'لا توجد مواد فعالة مدرجة في هذا السجل. غير متوفر في هذا السجل — راجع نشرة العبوة واسأل صيدلياً أو مختصاً صحياً.',
    verifiedWarnings: 'تحذيرات موثقة',
    verifiedStorage: 'تعليمات تخزين موثقة',
    noVerifiedWarnings:
      'لا توجد تحذيرات موثقة في هذا السجل. هذا لا يعني أن الدواء ليس له تحذيرات. راجع نشرة العبوة واسأل صيدلياً أو مختصاً صحياً.',
    noVerifiedStorage:
      'لا توجد تعليمات تخزين موثقة في هذا السجل. هذا لا يعني أن الدواء ليس له متطلبات تخزين. راجع نشرة العبوة واسأل صيدلياً أو مختصاً صحياً.',
    verifiedEmptyWarnings:
      'لا توجد تحذيرات مدرجة في المصدر الموثق لهذا السجل. هذا لا يعني أن الدواء ليس له تحذيرات. راجع نشرة العبوة واسأل صيدلياً أو مختصاً صحياً.',
    verifiedEmptyStorage:
      'لا توجد تعليمات تخزين مدرجة في المصدر الموثق لهذا السجل. هذا لا يعني أن الدواء ليس له متطلبات تخزين. راجع نشرة العبوة واسأل صيدلياً أو مختصاً صحياً.',
    fromSource: 'من المصدر',
    checkLeaflet: 'راجع دائماً نشرة العبوة للاطلاع على النص الكامل والمحدث.',
    demoDisclaimer:
      'سجل توضيحي. هذا سجل خيالي للتوضيح — ليس منتجاً حقيقياً وليس معلومات طبية. لا تستخدمه لاتخاذ قرارات بشأن أي دواء حقيقي.',
    unverifiedNote: 'لم يتم التحقق من هذا السجل مقابل مصدر موثق، لذا اعتبر تفاصيله غير مؤكدة.',
    verifiedNote:
      'تم التحقق من هذا السجل مقابل المصدر المذكور في هذه الصفحة. هذا لا يعني أن الدواء آمن أو مناسب لك.',
    safetyShort:
      'تحقق دائماً من الاسم والشكل وتاريخ انتهاء الصلاحية على العبوة الفعلية، واقرأ نشرة العبوة. إذا كان أي شيء غير واضح، فاسأل صيدلياً أو مختصاً صحياً. هذا التطبيق لا يشخّص ولا يصف ولا يوصي بجرعة، ولا يستطيع أن يقول ما إذا كان دواء ما آمناً أو مناسباً لك.',
    warningsFor: 'التحذيرات',
  },
};

function present(value: string | undefined, labels: ScriptLabels): string {
  return value && value.trim() ? value.trim() : labels.notAvailable;
}

function sentence(text: string): string {
  const trimmed = text.trim();
  return /[.!?؟…]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

/** One warnings/storage section, mirroring WarningBanner exactly. */
function sectionSpeech(
  medicine: Medicine,
  kind: 'warnings' | 'storage',
  labels: ScriptLabels,
): string {
  const isWarnings = kind === 'warnings';
  const title = isWarnings ? labels.verifiedWarnings : labels.verifiedStorage;
  const items = (isWarnings ? medicine.warnings : medicine.storageInstructions).filter((item) =>
    item.trim(),
  );
  const showItems = medicine.verificationStatus === 'verified' && items.length > 0;
  if (showItems) {
    return [
      `${title}.`,
      ...items.map(sentence),
      `${labels.fromSource}: ${medicine.sourceName}. ${labels.checkLeaflet}`,
    ].join(' ');
  }
  const message =
    medicine.verificationStatus === 'verified'
      ? isWarnings
        ? labels.verifiedEmptyWarnings
        : labels.verifiedEmptyStorage
      : isWarnings
        ? labels.noVerifiedWarnings
        : labels.noVerifiedStorage;
  return `${title}. ${message}`;
}

function statusNote(medicine: Medicine, labels: ScriptLabels): string {
  if (medicine.verificationStatus === 'demo') return labels.demoDisclaimer;
  if (medicine.verificationStatus === 'verified') return labels.verifiedNote;
  return labels.unverifiedNote;
}

/** Full read-aloud script for a record, from displayed fields only. */
export function buildMedicineSpeech(medicine: Medicine, language: Language = 'en'): string {
  const labels = LABELS[language];
  const ingredients = medicine.activeIngredients.filter((item) => item.trim());
  const parts: string[] = [
    `${labels.medicineInformation}: ${present(medicine.brandName, labels)}.`,
    statusNote(medicine, labels),
    `${labels.genericName}: ${present(medicine.genericName, labels)}.`,
    `${labels.manufacturer}: ${present(medicine.manufacturer, labels)}.`,
    ingredients.length > 0
      ? `${labels.activeIngredients}: ${ingredients.join(', ')}.`
      : `${labels.activeIngredients}. ${labels.noIngredients}`,
    `${labels.form}: ${present(medicine.form, labels)}.`,
    `${labels.packagingStrength}: ${present(medicine.strength, labels)}. ${labels.strengthNote}`,
  ];
  if (medicine.barcode && medicine.barcode.trim()) {
    const demoSuffix = medicine.verificationStatus === 'demo' ? ` (${labels.demoBarcode})` : '';
    parts.push(`${labels.barcode}: ${medicine.barcode.trim()}${demoSuffix}.`);
  } else {
    parts.push(`${labels.barcode}: ${labels.notAvailable}.`);
  }
  if (medicine.description && medicine.description.trim()) {
    parts.push(`${labels.description}: ${sentence(medicine.description)}`);
  }
  parts.push(sectionSpeech(medicine, 'warnings', labels));
  parts.push(sectionSpeech(medicine, 'storage', labels));
  parts.push(`${labels.fromSource}: ${medicine.sourceName}.`);
  parts.push(labels.safetyShort);
  return parts.join(' ');
}

/**
 * Warnings-only script: the displayed verified warnings, or the displayed
 * uncertainty wording for demo/unverified records, plus the demo
 * disclaimer when applicable. Never invents warning text.
 */
export function buildWarningsSpeech(medicine: Medicine, language: Language = 'en'): string {
  const labels = LABELS[language];
  const parts: string[] = [`${labels.warningsFor}: ${present(medicine.brandName, labels)}.`];
  if (medicine.verificationStatus === 'demo') parts.push(labels.demoDisclaimer);
  else if (medicine.verificationStatus === 'unverified') parts.push(labels.unverifiedNote);
  parts.push(sectionSpeech(medicine, 'warnings', labels));
  parts.push(labels.safetyShort);
  return parts.join(' ');
}
