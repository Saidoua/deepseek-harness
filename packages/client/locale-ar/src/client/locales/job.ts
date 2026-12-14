/** `job` namespace: the background-job list and its durations. */
import type { JobKey } from '@deepseek-ai/dsh-client-ui-jobs/src/client/locales.ts'

/** Arabic dictionary, checked complete against the `job` key set. */
export const ar = {
  'list.aria': 'المهام الخلفية',
  'hover.title.bash': 'مهمة Bash',
  'hover.title.pwsh': 'مهمة PowerShell',
  // {kind} is the shell's own kind identifier and renders verbatim.
  'hover.title.other': 'مهمة {kind}',
  'status.running': 'قيد التشغيل',
  'status.stopping': 'جارٍ الإيقاف',
  'status.completed': 'مكتملة',
  'status.killed': 'ملغاة',
  'status.failed': 'فاشلة',
  'output.gap': '… أُسقطت مخرجات سابقة …',
  // {error} carries the stream's own diagnostic and renders verbatim.
  'output.error': 'انقطع مجرى المخرجات المباشرة: {error}',
  'terminal.signal': 'إشارة {signal}',
  'terminal.exitCode': 'رمز الخروج {code}',
  'terminal.noExitCode': 'لا يوجد رمز خروج',
  'terminal.running': 'قيد التشغيل',
  'terminal.failed': 'فشل',
  'terminal.done': 'انتهى',
  'terminal.commandLine': 'سطر الأمر {n}',
  'terminal.copy': 'نسخ',
  'terminal.copied': 'تم النسخ',
  'terminal.noOutput': '(لا توجد مخرجات)',
  'terminal.collapse': 'طي',
  'terminal.collapseAria': 'طي المخرجات',
  'terminal.expand': 'عرض {n} سطر إضافي',
  'terminal.expandAria': 'توسيع أسطر المخرجات المطوية الـ{n}',
} satisfies Record<JobKey, string>
