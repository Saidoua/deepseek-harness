/** `sidebarPdf` namespace: the PDF document renderer, its page labels, and its failures. */
import type { PdfLocaleKey } from '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/src/client/pdf/locales.ts'

/** Arabic dictionary, checked complete against the `sidebarPdf` key set. */
export const ar = {
  zoomControls: 'عناصر التحكم في التكبير',
  zoomMenu: 'اختيار نسبة التكبير',
  zoomOut: 'تصغير',
  zoomIn: 'تكبير',
  zoomFitWidth: 'ملاءمة العرض',
  zoomValue: '{percent}%',
  // PDF is the format's own name and keeps its Latin form.
  title: 'PDF',
  // {page} is the page number and renders verbatim.
  pageImage: 'صفحة PDF رقم {page}',
  loading: 'جارٍ فتح ملف PDF…',
  // {message} carries the renderer's own diagnostic and renders verbatim.
  failed: 'تعذّر عرض ملف PDF: {message}',
  password: 'يتطلّب ملف PDF هذا كلمة مرور، ومعاينة الملفات المحمية غير مدعومة.',
  workerFailed: 'تعذّرت متابعة عملية عرض PDF؛ أعد المحاولة.',
  unsupported: 'تتطلّب معاينة PDF محتوى الملف كاملًا.',
  retry: 'إعادة المحاولة',
  closeDetails: 'إغلاق تفاصيل الصفحات',
  // {page} is the page number and renders verbatim.
  pageFailed: 'تعذّر عرض صفحة PDF رقم {page}',
  viewFailedPages: 'صفحات تعذّر عرضها: {count}. انقر للعرض.',
  failedPagesTitle: 'صفحات تعذّر عرضها',
  failedPagesDescription: 'تعذّر رسم هذه الصفحات. تبقى الصفحات الأخرى متاحة.',
  failedPagesCount: 'الصفحات: {count}',
} satisfies Record<PdfLocaleKey, string>
