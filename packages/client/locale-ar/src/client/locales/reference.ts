/** `reference` namespace: the file and session reference picker. */
import type { ReferenceKey } from '@deepseek-ai/dsh-client-ui-reference/src/client/locales.ts'

/** Arabic dictionary, checked complete against the `reference` key set. */
export const ar = {
  'menu.addToChat': 'إضافة إلى المحادثة',
  'menu.addToChatFailed': 'تعذّرت إضافة الملف. عُد إلى المحادثة وحاول مجددًا.',
  'drop.reference': 'إحالة هذه المحادثة',
  'drop.referenceFailed': 'تعذّرت إحالة هذه المحادثة. حاول مجددًا.',
  'section.files': 'الملفات والمجلدات',
  'section.sessions': 'المحادثات',
  'candidate.noCwd': '(بدون مجلد عمل)',
  'crumb.root': 'مساحة العمل',
  'time.now': 'الآن',
  // Count-neutral: the runtime interpolates a Western digit without plural
  // categories, so each unit reads the same at every count.
  'time.minutes': '{n} د',
  'time.hours': '{n} س',
  'time.days': '{n} ي',
  'time.months': '{n} ش',
  'time.years': '{n} سنة',
  'section.subagents': 'الوكلاء الفرعيون',
  'fileOpen.title': 'تعذّر فتح الملف',
  'fileOpen.failed': 'تعذّر فتح «{path}». أعد المحاولة أو أغلق هذه الرسالة.',
  'fileOpen.close': 'إغلاق',
  'fileOpen.retry': 'إعادة المحاولة',
} satisfies Record<ReferenceKey, string>
