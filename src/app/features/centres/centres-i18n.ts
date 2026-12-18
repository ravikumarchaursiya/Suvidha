import { Injectable, Pipe, PipeTransform, inject } from '@angular/core';
import { LocaleService } from '../../core/config/locale';

const CENTRES_TRANSLATIONS: Record<string, readonly [string, string]> = {
  'CENTRE NETWORK': ['केंद्र नेटवर्क', 'केंद्र नेटवर्क'],
  'Manage Centres': ['केंद्र प्रबंधन', 'केंद्र व्यवस्थापन'],
  'Add Centre': ['केंद्र जोड़ें', 'केंद्र जोडा'],
  'Total Centres': ['कुल केंद्र', 'एकूण केंद्रे'],
  Active: ['सक्रिय', 'सक्रिय'],
  'Maintenance / Offline': ['रखरखाव / ऑफ़लाइन', 'देखभाल / ऑफलाइन'],
  'Total Capacity': ['कुल क्षमता', 'एकूण क्षमता'],
  'Overall Occupancy': ['कुल उपयोगिता', 'एकूण वापर'],
  Filters: ['फ़िल्टर', 'फिल्टर'],
  Search: ['खोजें', 'शोधा'],
  'Search by ID, name or manager...': [
    'आईडी, नाम या प्रबंधक से खोजें...',
    'आयडी, नाव किंवा व्यवस्थापकावरून शोधा...',
  ],
  Region: ['क्षेत्र', 'विभाग'],
  All: ['सभी', 'सर्व'],
  North: ['उत्तर', 'उत्तर'],
  South: ['दक्षिण', 'दक्षिण'],
  East: ['पूर्व', 'पूर्व'],
  West: ['पश्चिम', 'पश्चिम'],
  Status: ['स्थिति', 'स्थिती'],
  Maintenance: ['रखरखाव', 'देखभाल'],
  Inactive: ['निष्क्रिय', 'निष्क्रिय'],
  Planned: ['प्रस्तावित', 'नियोजित'],
  'Occupancy Band': ['उपयोगिता स्तर', 'वापर पातळी'],
  'Optimal (<80%)': ['सामान्य (<80%)', 'योग्य (<80%)'],
  'High (80–95%)': ['उच्च (80–95%)', 'जास्त (80–95%)'],
  'Critical (>95%)': ['अति उच्च (>95%)', 'अत्यधिक (>95%)'],
  Reset: ['रीसेट', 'रीसेट'],
  'Clear filters': ['फ़िल्टर हटाएँ', 'फिल्टर काढा'],
  'Table View': ['तालिका दृश्य', 'तक्ता दृश्य'],
  'Card View': ['कार्ड दृश्य', 'कार्ड दृश्य'],
  'Centre ID': ['केंद्र आईडी', 'केंद्र आयडी'],
  'Centre Name': ['केंद्र का नाम', 'केंद्राचे नाव'],
  Manager: ['प्रबंधक', 'व्यवस्थापक'],
  Occupancy: ['उपयोगिता', 'वापर'],
  Actions: ['कार्रवाई', 'कृती'],
  View: ['देखें', 'पहा'],
  Edit: ['संपादित करें', 'संपादन'],
  'Toggle Status': ['स्थिति बदलें', 'स्थिती बदला'],
  'Assign Manager': ['प्रबंधक नियुक्त करें', 'व्यवस्थापक नेमा'],
  'Export CSV': ['CSV निर्यात करें', 'CSV निर्यात करा'],
  'Set Active': ['सक्रिय करें', 'सक्रिय करा'],
  'Set Maintenance': ['रखरखाव पर रखें', 'देखभाल स्थिती'],
  'Set Inactive': ['निष्क्रिय करें', 'निष्क्रिय करा'],
  '{count} selected': ['{count} चयनित', '{count} निवडले'],
  'No centres match your filters.': [
    'आपके फ़िल्टर से कोई केंद्र मेल नहीं खाता।',
    'तुमच्या फिल्टरशी कोणतेही केंद्र जुळत नाही.',
  ],
  'Unable to load centres from server. Showing cached data.': [
    'सर्वर से केंद्र लोड नहीं हो सके। स्थानीय डेटा दिखाया जा रहा है।',
    'सर्व्हरवरून केंद्रे लोड करता आली नाहीत. स्थानिक डेटा दाखवत आहे.',
  ],
  Retry: ['पुनः प्रयास करें', 'पुन्हा प्रयत्न करा'],
  'Centre Details': ['केंद्र विवरण', 'केंद्र तपशील'],
  'Address & Coordinates': ['पता और निर्देशांक', 'पत्ता आणि निर्देशांक'],
  'Operating Hours': ['संचालन समय', 'कामाची वेळ'],
  'Assigned Staff': ['नियुक्त कर्मचारी', 'नेमलेले कर्मचारी'],
  'Recent Alerts & Maintenance': ['हाल के अलर्ट और रखरखाव', 'अलीकडील सूचना आणि देखभाल'],
  'Edit Centre': ['केंद्र संपादित करें', 'केंद्र संपादित करा'],
  'Add New Centre': ['नया केंद्र जोड़ें', 'नवीन केंद्र जोडा'],
  'City / State': ['शहर / राज्य', 'शहर / राज्य'],
  'Max Capacity': ['अधिकतम क्षमता', 'कमाल क्षमता'],
  Remarks: ['टिप्पणी', 'टीप'],
  Save: ['सहेजें', 'जतन करा'],
  Cancel: ['रद्द करें', 'रद्द करा'],
  'ID copied to clipboard!': ['आईडी कॉपी हो गई!', 'आयडी कॉपी केला!'],
  'Capacity cannot be reduced below current active occupancy ({enrolled}) without confirmation.': [
    'वर्तमान सक्रिय उपयोग ({enrolled}) से कम क्षमता करने के लिए पुष्टि आवश्यक है।',
    'सध्याच्या सक्रिय वापरापेक्षा ({enrolled}) कमी क्षमता करण्यासाठी पुष्टी आवश्यक आहे.',
  ],
  'Confirm Capacity Reduction': ['क्षमता कमी करने की पुष्टि करें', 'क्षमता कमी करण्याची पुष्टी करा'],
  'Close': ['बंद करें', 'बंद करा'],
  'Near Capacity': ['क्षमता के करीब', 'क्षमतेजवळ'],
  'Overloaded': ['अतिभारित', 'क्षमता ओलांडली'],
};

@Injectable({ providedIn: 'root' })
export class CentresI18nService {
  private readonly locale = inject(LocaleService);

  translate(key: string, params?: Record<string, string | number>): string {
    const lang = this.locale.language();
    let result = key;

    if (lang !== 'en') {
      const entry = CENTRES_TRANSLATIONS[key];
      if (entry) {
        if (lang === 'hi') {
          result = entry[0];
        } else {
          result = entry[1];
        }
      } else {
        result = this.locale.translate(key);
      }
    }

    if (params) {
      for (const [k, v] of Object.entries(params)) {
        result = result.replace(`{${k}}`, String(v));
      }
    }
    return result;
  }
}

@Pipe({ name: 'ctrTr', standalone: true, pure: false })
export class CentresTranslatePipe implements PipeTransform {
  private readonly i18n = inject(CentresI18nService);

  transform(value: string, params?: Record<string, string | number>): string {
    return this.i18n.translate(value, params);
  }
}
