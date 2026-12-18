import { Injectable, Pipe, PipeTransform, inject } from '@angular/core';
import { LocaleService } from '../../../core/config/locale';

const ATTENDANCE_TRANSLATIONS: Record<string, readonly [string, string]> = {
  'Attendance Hub': ['उपस्थिति केंद्र', 'हजेरी केंद्र'],
  'Track daily punches, team attendance, regularizations, and reports': [
    'दैनिक पंच, टीम उपस्थिति, नियमितीकरण और रिपोर्ट ट्रैक करें',
    'दैनंदिन पंच, टीम हजेरी, नियमितीकरण आणि अहवाल ट्रॅक करा',
  ],
  'My Attendance': ['मेरी उपस्थिति', 'माझी हजेरी'],
  'Monthly Calendar': ['मासिक कैलेंडर', 'मासिक दिनदर्शिका'],
  'Proxy Marking (Admin)': ['प्रॉक्सी मार्किंग (प्रशासक)', 'प्रॉक्सी मार्किंग (प्रशासक)'],
  'Regularization & Approvals': ['नियमितीकरण और स्वीकृतियाँ', 'नियमितीकरण आणि मंजुरी'],
  Reports: ['रिपोर्ट', 'अहवाल'],
  'Present Days': ['उपस्थित दिन', 'हजर दिवस'],
  Absent: ['अनुपस्थित', 'गैरहजर'],
  'Late / Half Day': ['देरी / आधा दिन', 'उशिरा / अर्धा दिवस'],
  'Leave / WFH': ['छुट्टी / घर से काम', 'रजा / घरून काम'],
  'Total Hours This Month': ['इस माह कुल घंटे', 'या महिन्यातील एकूण तास'],
  'Attendance Rate': ['उपस्थिति दर', 'हजेरी दर'],
  'Clock In': ['क्लॉक इन', 'क्लॉक इन'],
  'Clock Out': ['क्लॉक आउट', 'क्लॉक आउट'],
  'Shift Completed': ['शिफ्ट पूर्ण', 'शिफ्ट पूर्ण'],
  'Live Shift Timer': ['लाइव शिफ्ट टाइमर', 'थेट शिफ्ट टाइमर'],
  'Work Mode': ['कार्य मोड', 'कामाचा प्रकार'],
  Office: ['कार्यालय', 'कार्यालय'],
  WFH: ['घर से काम', 'घरून काम'],
  'On-Duty': ['ऑन-ड्यूटी', 'ऑन-ड्यूटी'],
  'Optional Remarks': ['वैकल्पिक टिप्पणी', 'ऐच्छिक टिप्पणी'],
  'Add a note for today (e.g. site visit, client call)...': [
    'आज के लिए टिप्पणी जोड़ें (जैसे साइट विज़िट)...',
    'आजसाठी टीप जोडा (उदा. साइट भेट)...',
  ],
  'Morning Shift • 09:00 – 18:00': ['सुबह की शिफ्ट • 09:00 – 18:00', 'सकाळची शिफ्ट • 09:00 – 18:00'],
  'Check-In Time': ['आगमन समय', 'येण्याची वेळ'],
  'Check-Out Time': ['प्रस्थान समय', 'जाण्याची वेळ'],
  'Recent Activity': ['हाल की गतिविधि', 'अलीकडील नोंदी'],
  'Clocked in successfully!': ['क्लॉक इन सफलतापूर्वक दर्ज हुआ!', 'क्लॉक इन यशस्वीरित्या नोंदवले!'],
  'Clocked out successfully!': ['क्लॉक आउट सफलतापूर्वक दर्ज हुआ!', 'क्लॉक आउट यशस्वीरित्या नोंदवले!'],
  Present: ['उपस्थित', 'हजर'],
  Late: ['देरी से', 'उशिरा'],
  'Half Day': ['आधा दिन', 'अर्धा दिवस'],
  Leave: ['छुट्टी', 'रजा'],
  Holiday: ['अवकाश', 'सुट्टी'],
  'Week Off': ['साप्ताहिक अवकाश', 'साप्ताहिक सुट्टी'],
  Unmarked: ['दर्ज नहीं', 'नोंद नाही'],
  'Holiday / Week Off': ['अवकाश / साप्ताहिक अवकाश', 'सुट्टी / साप्ताहिक सुट्टी'],
  'Previous Month': ['पिछला माह', 'मागील महिना'],
  'Next Month': ['अगला माह', 'पुढील महिना'],
  Today: ['आज', 'आज'],
  'Day Details': ['दिन का विवरण', 'दिवसाचा तपशील'],
  'Marking Source': ['मार्किंग स्रोत', 'नोंदणी स्रोत'],
  Duration: ['अवधि', 'कालावधी'],
  Remarks: ['टिप्पणी', 'टीप'],
  'No remarks recorded': ['कोई टिप्पणी दर्ज नहीं', 'कोणतीही टीप नोंदलेली नाही'],
  'Request Regularization': ['नियमितीकरण का अनुरोध करें', 'नियमितीकरणाची विनंती करा'],
  'Marked by {name}': ['{name} द्वारा दर्ज', '{name} यांनी नोंदवले'],
  'Proxy Attendance Marking': ['प्रॉक्सी उपस्थिति मार्किंग', 'प्रॉक्सी हजेरी नोंदणी'],
  'Authorized admin override with mandatory audit trail': [
    'अनिवार्य ऑडिट ट्रेल के साथ अधिकृत प्रशासक अपडेट',
    'अनिवार्य ऑडिट नोंदीसह अधिकृत प्रशासक अद्यतन',
  ],
  'Select Date': ['तारीख चुनें', 'दिनांक निवडा'],
  Department: ['विभाग', 'विभाग'],
  'All Departments': ['सभी विभाग', 'सर्व विभाग'],
  'Search Staff': ['कर्मचारी खोजें', 'कर्मचारी शोधा'],
  'Search by name, ID or role...': ['नाम, आईडी या भूमिका से खोजें...', 'नाव, आयडी किंवा भूमिकेवरून शोधा...'],
  'Audit Reason (Mandatory)': ['ऑडिट कारण (अनिवार्य)', 'ऑडिट कारण (अनिवार्य)'],
  'Enter reason for proxy marking (e.g. Biometric issue, Field visit)...': [
    'प्रॉक्सी मार्किंग का कारण लिखें (जैसे बायोमेट्रिक समस्या, फील्ड विज़िट)...',
    'प्रॉक्सी मार्किंगचे कारण लिहा (उदा. बायोमेट्रिक समस्या, फील्ड भेट)...',
  ],
  'Biometric issue': ['बायोमेट्रिक समस्या', 'बायोमेट्रिक समस्या'],
  'Field visit': ['फील्ड विज़िट', 'फील्ड भेट'],
  'Network outage': ['नेटवर्क समस्या', 'नेटवर्क समस्या'],
  'Training session': ['प्रशिक्षण सत्र', 'प्रशिक्षण सत्र'],
  'Mark Selected Present': ['चयनित को उपस्थित चिह्नित करें', 'निवडलेले हजर म्हणून नोंदवा'],
  '{count} selected': ['{count} चयनित', '{count} निवडले'],
  'Please enter an audit reason before marking proxy attendance.': [
    'प्रॉक्सी उपस्थिति दर्ज करने से पहले कृपया ऑडिट कारण लिखें।',
    'प्रॉक्सी हजेरी नोंदवण्यापूर्वी कृपया ऑडिट कारण लिहा.',
  ],
  'Access Restricted': ['पहुँच प्रतिबंधित', 'प्रवेश प्रतिबंधित'],
  'Proxy attendance marking is only available to Super Admin and authorized Centre Managers.': [
    'प्रॉक्सी उपस्थिति केवल मुख्य प्रशासक और अधिकृत केंद्र प्रबंधकों के लिए उपलब्ध है।',
    'प्रॉक्सी हजेरी फक्त मुख्य प्रशासक आणि अधिकृत केंद्र व्यवस्थापकांसाठी उपलब्ध आहे.',
  ],
  'Submit Regularization Request': ['नियमितीकरण अनुरोध सबमिट करें', 'नियमितीकरण विनंती सबमिट करा'],
  'Attendance Date': ['उपस्थिति तारीख', 'हजेरी दिनांक'],
  'Requested Check-In': ['अनुरोधित आगमन समय', 'विनंती केलेली येण्याची वेळ'],
  'Requested Check-Out': ['अनुरोधित प्रस्थान समय', 'विनंती केलेली जाण्याची वेळ'],
  'Reason for Regularization': ['नियमितीकरण का कारण', 'नियमितीकरणाचे कारण'],
  'Explain missed punch or correction details...': [
    'छूटे हुए पंच या सुधार का विवरण लिखें...',
    'राहिलेल्या पंचचा किंवा दुरुस्तीचा तपशील लिहा...',
  ],
  'Submit Request': ['अनुरोध भेजें', 'विनंती पाठवा'],
  Cancel: ['रद्द करें', 'रद्द करा'],
  'Pending Approvals': ['लंबित स्वीकृतियाँ', 'प्रलंबित मंजुरी'],
  'My Requests': ['मेरे अनुरोध', 'माझ्या विनंत्या'],
  Pending: ['लंबित', 'प्रलंबित'],
  Approved: ['स्वीकृत', 'मंजूर'],
  Rejected: ['अस्वीकृत', 'नाकारलेले'],
  Approve: ['स्वीकृत करें', 'मंजूर करा'],
  Reject: ['अस्वीकृत करें', 'नाकारा'],
  'Optional review comment...': ['वैकल्पिक समीक्षा टिप्पणी...', 'ऐच्छिक पुनरावलोकन टीप...'],
  'No regularization requests found.': ['कोई नियमितीकरण अनुरोध नहीं मिला।', 'कोणतीही नियमितीकरण विनंती आढळली नाही.'],
  'Attendance Reports & Export': ['उपस्थिति रिपोर्ट और निर्यात', 'हजेरी अहवाल आणि निर्यात'],
  'From Date': ['शुरुआती तारीख', 'सुरुवातीचा दिनांक'],
  'To Date': ['अंतिम तारीख', 'शेवटचा दिनांक'],
  Status: ['स्थिति', 'स्थिती'],
  'All Statuses': ['सभी स्थितियाँ', 'सर्व स्थिती'],
  'Export to CSV': ['CSV में निर्यात करें', 'CSV मध्ये निर्यात करा'],
  'Reset Filters': ['फ़िल्टर रीसेट करें', 'फिल्टर रीसेट करा'],
  'No records match the selected filters.': [
    'चयनित फ़िल्टर से कोई रिकॉर्ड मेल नहीं खाता।',
    'निवडलेल्या फिल्टरशी कोणतीही नोंद जुळत नाही.',
  ],
  Staff: ['कर्मचारी', 'कर्मचारी'],
  Date: ['तारीख', 'दिनांक'],
  'Check In': ['आगमन', 'येण्याची वेळ'],
  'Check Out': ['प्रस्थान', 'जाण्याची वेळ'],
  Mode: ['मोड', 'प्रकार'],
  Source: ['स्रोत', 'स्रोत'],
  Hours: ['घंटे', 'तास'],
  'Bulk proxy attendance updated!': ['सामूहिक प्रॉक्सी उपस्थिति अपडेट हुई!', 'सामूहिक प्रॉक्सी हजेरी अद्यतनित केली!'],
  'Proxy attendance updated!': ['प्रॉक्सी उपस्थिति अपडेट हुई!', 'प्रॉक्सी हजेरी अद्यतनित केली!'],
  'Regularization request submitted!': ['नियमितीकरण अनुरोध सबमिट किया गया!', 'नियमितीकरण विनंती सबमिट केली!'],
  'Request approved!': ['अनुरोध स्वीकृत किया गया!', 'विनंती मंजूर केली!'],
  'Request rejected.': ['अनुरोध अस्वीकृत किया गया।', 'विनंती नाकारली.'],
  'CSV exported successfully!': ['CSV सफलतापूर्वक निर्यात हुई!', 'CSV यशस्वीरित्या निर्यात केली!'],
  'Shift Progress': ['शिफ्ट प्रगति', 'शिफ्ट प्रगती'],
  'Live Team Pulse': ['आज की टीम स्थिति', 'आजची टीम स्थिती'],
  'Avg. Daily Hours': ['औसत दैनिक घंटे', 'सरासरी दैनिक तास'],
  'Reset Demo': ['डेमो रीसेट करें', 'डेमो रीसेट करा'],
  'Demo data restored!': ['डेमो डेटा बहाल किया गया!', 'डेमो डेटा पुन्हा सुरू केला!'],
  'Attendance Breakdown': ['उपस्थिति विवरण', 'हजेरी विश्लेषण'],
};

@Injectable({ providedIn: 'root' })
export class AttendanceI18nService {
  private readonly locale = inject(LocaleService);

  translate(key: string, params?: Record<string, string | number>): string {
    const lang = this.locale.language();
    let result = key;

    if (lang !== 'en') {
      const entry = ATTENDANCE_TRANSLATIONS[key];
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
      for (const [paramKey, paramValue] of Object.entries(params)) {
        result = result.replace(`{${paramKey}}`, String(paramValue));
      }
    }

    return result;
  }
}

@Pipe({ name: 'attTr', standalone: true, pure: false })
export class AttendanceTranslatePipe implements PipeTransform {
  private readonly i18n = inject(AttendanceI18nService);

  transform(value: string, params?: Record<string, string | number>): string {
    return this.i18n.translate(value, params);
  }
}
