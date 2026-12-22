import { useLanguage } from '../../i18n/LanguageContext';
import { Alert } from '../ui/Alert';

export const DISCLAIMER_TEXT =
  'Educational prototype only. MedAssist AR does not diagnose, prescribe medication, or recommend dosage. Always follow your doctor or pharmacist and the official medicine leaflet.';

export function Disclaimer() {
  const { t } = useLanguage();
  return (
    <Alert variant="warning" title={t('safety.disclaimerTitle')}>
      <p>{t('safety.disclaimer')}</p>
    </Alert>
  );
}
