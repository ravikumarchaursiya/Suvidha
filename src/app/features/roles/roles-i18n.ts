import { Injectable, Pipe, PipeTransform, inject } from '@angular/core';
import { LocaleService } from '../../core/config/locale';

const ROLES_TRANSLATIONS: Record<string, readonly [string, string]> = {
  'Search roles...': ['भूमिकाएँ खोजें...', 'भूमिका शोधा...'],
  '1 user': ['1 उपयोगकर्ता', '1 वापरकर्ता'],
  '{count} users': ['{count} उपयोगकर्ता', '{count} वापरकर्ते'],
  '0 users': ['0 उपयोगकर्ता', '0 वापरकर्ते'],
  '{count} enabled': ['{count} सक्षम', '{count} सक्षम'],
  'Protected system role: Core Super Admin permissions are locked to prevent accidental lockout.': [
    'सुरक्षित सिस्टम भूमिका: आकस्मिक लॉकआउट से बचने के लिए मुख्य प्रशासक की अनुमतियाँ लॉक हैं।',
    'संरक्षित प्रणाली भूमिका: अपघाती लॉकआउट टाळण्यासाठी मुख्य प्रशासक परवानग्या लॉक केल्या आहेत.',
  ],
  'Protected system role cannot be modified': [
    'सुरक्षित सिस्टम भूमिका बदली नहीं जा सकती',
    'संरक्षित प्रणाली भूमिका बदलता येत नाही',
  ],
  'Grant row': ['पंक्ति सक्षम करें', 'ओळ सक्षम करा'],
  'Clear row': ['पंक्ति हटाएँ', 'ओळ काढा'],
  'Select all {action}': ['सभी {action} चुनें', 'सर्व {action} निवडा'],
  'Allows bypassing standard attendance locks and modifying team records': [
    'मानक उपस्थिति लॉक को बायपास करने और टीम रिकॉर्ड बदलने की अनुमति देता है',
    'मानक हजेरी लॉक बायपास करून टीम नोंदी बदलण्याची परवानगी देते',
  ],
  'Allows downloading CSV/PDF operational and audit reports': [
    'CSV/PDF संचालन और ऑडिट रिपोर्ट डाउनलोड करने की अनुमति देता है',
    'CSV/PDF कामकाज आणि लेखापरीक्षण अहवाल डाउनलोड करण्याची परवानगी देते',
  ],
  'State': ['स्थिति', 'स्थिती'],
  'All': ['सभी', 'सर्व'],
  'Enabled only': ['केवल सक्षम', 'फक्त सक्षम'],
  'Disabled only': ['केवल अक्षम', 'फक्त अक्षम'],
  'Category': ['श्रेणी', 'प्रकार'],
  'Core': ['मुख्य', 'मुख्य'],
  'Management': ['प्रबंधन', 'व्यवस्थापन'],
  'Reports': ['रिपोर्ट', 'अहवाल'],
  '{count} changes unsaved': ['{count} बदलाव सहेजे नहीं गए', '{count} बदल जतन केलेले नाहीत'],
  'Discard': ['रद्द करें', 'रद्द करा'],
  'Save Changes': ['बदलाव सहेजें', 'बदल जतन करा'],
  'Only in {name}': ['केवल {name} में', 'फक्त {name} मध्ये'],
  'Same': ['समान', 'समान'],
  'Show differences only': ['केवल अंतर दिखाएँ', 'फक्त फरक दाखवा'],
  'Role A': ['भूमिका A', 'भूमिका A'],
  'Role B': ['भूमिका B', 'भूमिका B'],
  'Reassign role': ['भूमिका बदलें', 'भूमिका बदला'],
  'Remove': ['हटाएँ', 'काढा'],
  'Delete role': ['भूमिका हटाएँ', 'भूमिका हटवा'],
  'Reassign all assigned users before deleting this role.': [
    'इस भूमिका को हटाने से पहले सभी उपयोगकर्ताओं को दूसरी भूमिका दें।',
    'ही भूमिका हटवण्यापूर्वी सर्व वापरकर्त्यांना दुसरी भूमिका द्या.',
  ],
  'Role Name': ['भूमिका का नाम', 'भूमिकेचे नाव'],
  'Description': ['विवरण', 'वर्णन'],
  'Role Color Accent': ['भूमिका रंग', 'भूमिकेचा रंग'],
  'Clone permissions from': ['अनुमतियाँ कॉपी करें', 'परवानग्या कॉपी करा'],
  'None (Start blank)': ['कोई नहीं (खाली शुरू करें)', 'काहीही नाही (रिकामे सुरू करा)'],
  'A role with this name already exists.': [
    'इस नाम की भूमिका पहले से मौजूद है।',
    'या नावाची भूमिका आधीच अस्तित्वात आहे.',
  ],
  'Permissions saved!': ['अनुमतियाँ सहेजी गईं!', 'परवानग्या जतन केल्या!'],
  'Role created!': ['भूमिका बनाई गई!', 'भूमिका तयार केली!'],
  'Role duplicated!': ['भूमिका की प्रतिलिपि बनाई गई!', 'भूमिकेची प्रत तयार केली!'],
  'Role updated!': ['भूमिका अपडेट की गई!', 'भूमिका अद्यतनित केली!'],
  'Role deleted.': ['भूमिका हटाई गई।', 'भूमिका हटवली.'],
  'Staff member reassigned!': ['कर्मचारी की भूमिका बदली गई!', 'कर्मचाऱ्याची भूमिका बदलली!'],
  'Changes discarded.': ['बदलाव रद्द किए गए।', 'बदल रद्द केले.'],
};

@Injectable({ providedIn: 'root' })
export class RolesI18nService {
  private readonly locale = inject(LocaleService);

  translate(key: string, params?: Record<string, string | number>): string {
    const lang = this.locale.language();
    let result = key;

    if (lang !== 'en') {
      const entry = ROLES_TRANSLATIONS[key];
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

@Pipe({ name: 'roleTr', standalone: true, pure: false })
export class RolesTranslatePipe implements PipeTransform {
  private readonly i18n = inject(RolesI18nService);

  transform(value: string, params?: Record<string, string | number>): string {
    return this.i18n.translate(value, params);
  }
}
