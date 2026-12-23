/** `codeViewer` namespace: the read-only code viewer's controls, notices, and in-file search. */
import type { CodeViewerLocaleKey } from '@deepseek-ai/dsh-client-ui-code-viewer/src/client/locales.ts'

/** Arabic dictionary, checked complete against the `codeViewer` key set. */
export const ar = {
  editor: 'شيفرة',
  loading: 'جارٍ عرض المستند…',
  copy: 'نسخ',
  copied: 'تم النسخ',
  copyFailed: 'أخفق النسخ. حاول مجددًا.',
  search: 'بحث في الملف',
  find: 'بحث',
  next: 'التالي',
  previous: 'السابق',
  matchCase: 'مطابقة حالة الأحرف',
  regexp: 'تعبير نمطي',
  wholeWord: 'كلمة كاملة',
  close: 'إغلاق البحث',
  currentMatch: 'المطابقة الحالية',
  onLine: 'في السطر',
  matchCount: '{current} من {total}',
  noResults: 'لا توجد نتائج',
  partial: 'يشمل البحث المحتوى المحمّل فقط',
  highlightFailed: 'أخفق تحميل تمييز الصياغة.',
} satisfies Record<CodeViewerLocaleKey, string>
