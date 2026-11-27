import { CompletenessCheckItem, CompletenessResult, CropLossReport, PhotoCategory } from '../types';

const REQUIRED_PHOTOS: PhotoCategory[] = ['wide', 'closeup', 'boundary'];

export function evaluateCompletenessLocally(report: CropLossReport): CompletenessResult {
  const checks: CompletenessCheckItem[] = [];
  const validationErrors: CompletenessResult['validation_errors'] = [];

  const mobileDigits = (report.mobile || '').replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
  const hasValidMobile = /^[6-9]\d{9}$/.test(mobileDigits);
  const hasName = Boolean((report.farmer_name || '').trim());
  if (report.mobile && !hasValidMobile) {
    validationErrors.push({
      field: 'mobile',
      message_en: 'Mobile number must be a valid 10-digit Indian mobile number.',
      message_ta: 'கைபேசி எண் 10 இலக்க சரியான எண்ணாக இருக்க வேண்டும்.',
    });
  }
  const identityOk = hasName && hasValidMobile;
  checks.push({
    key: 'farmer_identity',
    tier: 'mandatory',
    label_en: 'Farmer Name & Mobile Number',
    label_ta: 'விவசாயி பெயர் மற்றும் கைபேசி எண்',
    completed: identityOk,
    value_summary: identityOk ? `${report.farmer_name} (+91 ${mobileDigits})` : null,
    action_route: '/report-review',
    action_label_en: 'Add Farmer Details',
    action_label_ta: 'விவரம் சேர்க்க',
  });

  const cropOk = Boolean((report.crop || '').trim());
  checks.push({
    key: 'crop',
    tier: 'mandatory',
    label_en: 'Affected Crop Type',
    label_ta: 'பாதிக்கப்பட்ட பயிர் வகை',
    completed: cropOk,
    value_summary: cropOk ? report.crop : null,
    action_route: '/conversation',
    action_label_en: 'Specify Crop',
    action_label_ta: 'பயிரைக் கூறவும்',
  });

  const acresOk = report.acres !== undefined && report.acres !== null && report.acres > 0 && report.acres <= 500;
  if (report.acres !== undefined && report.acres !== null && !acresOk) {
    validationErrors.push({
      field: 'acres',
      message_en: 'Affected acreage must be between 0.01 and 500 acres.',
      message_ta: 'பாதிக்கப்பட்ட பரப்பளவு 0.01 முதல் 500 ஏக்கருக்குள் இருக்க வேண்டும்.',
    });
  }
  const damageOk = Boolean((report.damage_type || '').trim());
  const areaDamageOk = acresOk && damageOk;
  checks.push({
    key: 'acres',
    tier: 'mandatory',
    label_en: 'Affected Acreage & Damage Cause',
    label_ta: 'பாதிக்கப்பட்ட ஏக்கர் மற்றும் சேத காரணம்',
    completed: areaDamageOk,
    value_summary: areaDamageOk ? `${report.acres} acres (${report.damage_type})` : null,
    action_route: '/conversation',
    action_label_en: 'Update Area & Damage',
    action_label_ta: 'பரப்பளவு சேர்க்க',
  });

  const dateStr = (report.incident_date || '').trim();
  const dateFormatOk = /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
  const timeOk = Boolean((report.incident_time || '').trim());
  const datetimeOk = dateFormatOk && timeOk;
  checks.push({
    key: 'incident_datetime',
    tier: 'mandatory',
    label_en: 'Incident Date & Approximate Time',
    label_ta: 'சம்பவம் நடந்த தேதி மற்றும் நேரம்',
    completed: datetimeOk,
    value_summary: datetimeOk ? `${dateStr} (${report.incident_time})` : null,
    action_route: '/conversation',
    action_label_en: 'Set Incident Date/Time',
    action_label_ta: 'தேதி நேரம் சேர்க்க',
  });

  const locOk = Boolean((report.village || '').trim()) && Boolean((report.district || '').trim());
  checks.push({
    key: 'village_district',
    tier: 'mandatory',
    label_en: 'Village & District',
    label_ta: 'கிராமம் மற்றும் மாவட்டம்',
    completed: locOk,
    value_summary: locOk ? `${report.village}, ${report.district}` : null,
    action_route: '/conversation',
    action_label_en: 'Add Village & District',
    action_label_ta: 'ஊர் விவரம் சேர்க்க',
  });

  const surveyOk = Boolean((report.survey_number || '').trim());
  checks.push({
    key: 'survey_number',
    tier: 'scheme_dependent',
    label_en: 'Land Survey / Patta Number',
    label_ta: 'நில சர்வே / பட்டா எண்',
    completed: surveyOk,
    value_summary: surveyOk ? report.survey_number : null,
    action_route: '/report-review',
    action_label_en: 'Enter Survey Number',
    action_label_ta: 'சர்வே எண் சேர்க்க',
  });

  const policyOk = Boolean((report.policy_number || '').trim());
  checks.push({
    key: 'policy_number',
    tier: 'scheme_dependent',
    label_en: 'Crop Insurance Policy / Application No.',
    label_ta: 'பயிர் காப்பீடு பாலிசி / விண்ணப்ப எண்',
    completed: policyOk,
    value_summary: policyOk ? report.policy_number : null,
    action_route: '/report-review',
    action_label_en: 'Enter Policy Number',
    action_label_ta: 'பாலிசி எண் சேர்க்க',
  });

  const presentCats = new Set<PhotoCategory>(
    (report.evidence || []).map((e) => e.category).concat(report.evidence_categories || [])
  );
  const missingCats = REQUIRED_PHOTOS.filter((c) => !presentCats.has(c));
  const photosOk = missingCats.length === 0;
  checks.push({
    key: 'evidence_photos',
    tier: 'mandatory',
    label_en: 'Field Photographs (Wide, Close-up, Boundary)',
    label_ta: 'வயல் புகைப்படங்கள் (முழு, அருகில், எல்லை)',
    completed: photosOk,
    value_summary: presentCats.size > 0 ? `${presentCats.size}/3 categories` : null,
    missing_categories: missingCats,
    action_route: '/evidence',
    action_label_en: 'Capture Photos',
    action_label_ta: 'புகைப்படம் எடுக்க',
  });

  const gpsOk =
    report.latitude !== undefined &&
    report.latitude !== null &&
    report.longitude !== undefined &&
    report.longitude !== null;
  checks.push({
    key: 'location_gps',
    tier: 'recommended',
    label_en: 'Field GPS Coordinates',
    label_ta: 'வயல் GPS இருப்பிடம்',
    completed: gpsOk,
    value_summary: gpsOk ? `${Number(report.latitude).toFixed(5)}, ${Number(report.longitude).toFixed(5)}` : null,
    action_route: '/evidence',
    action_label_en: 'Attach Location',
    action_label_ta: 'இருப்பிடம் சேர்க்க',
  });

  const score = checks.filter((c) => c.completed).length;
  const total = checks.length;
  const mandatoryComplete = checks.filter((c) => c.tier === 'mandatory').every((c) => c.completed);

  return {
    report_id: report.id,
    score,
    total,
    percentage: Math.round((score / total) * 100),
    ready_for_reporting: mandatoryComplete && validationErrors.length === 0,
    headline_en: `Your report is ${score}/${total} complete.`,
    headline_ta: `உங்கள் அறிக்கை ${score}/${total} நிறைவடைந்துள்ளது.`,
    checks,
    completed_items: checks.filter((c) => c.completed),
    missing_items: checks.filter((c) => !c.completed && c.tier !== 'recommended'),
    recommended_additions: checks.filter((c) => !c.completed && c.tier === 'recommended'),
    validation_errors: validationErrors,
  };
}
