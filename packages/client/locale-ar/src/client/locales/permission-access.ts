/** `permission.access` namespace: the in-session access switch. */
import type { PermissionAccessKey } from '@deepseek-ai/dsh-client-ui-permission-presets/src/client/locales.ts'

/** Arabic dictionary, checked complete against the `permission.access` key set. */
export const ar = {
  'preset.readOnly': 'قراءة فقط',
  'preset.workspaceWrite': 'الكتابة في مساحة العمل',
  'preset.fullAccess': 'وصول كامل',
  'confirm.title': 'تفعيل الوصول الكامل؟',
  'confirm.description': 'عند تفعيل الوصول الكامل، تُنفَّذ كل أوامر النموذج مباشرةً دون طلب تأكيدك، بما فيها الأوامر الخطرة. فعّله بحذر وتأكّد من فهمك للعواقب المحتملة.',
  'confirm.acknowledge': 'أفهم المخاطر وأريد المتابعة',
  'confirm.cancel': 'إلغاء',
  'confirm.enable': 'تفعيل الوصول الكامل',
  mode: 'وضع الوصول، الحالي: {name}',
  close: 'إغلاق',
  'confirm.dontRemind': 'لا تذكّرني في المرة القادمة',
} satisfies Record<PermissionAccessKey, string>
