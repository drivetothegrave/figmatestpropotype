import { formatRub } from '../../data';

export const automationQuestion = 'Хочу создать автоматизацию';
export const automationExample = 'Оплачивай за меня счета Викториала за упаковку до 50 тысяч';
export const confirmAutomationQuestion = 'Включить автоматизацию';

export interface AutomationConditions {
  recipient: string;
  purpose: string;
  paymentLimit: number;
  monthlyLimit: number;
}

export interface AutomationRule extends AutomationConditions {
  id: number;
  enabled: boolean;
}

export type AutomationDraft = { step: 'describe' } | { step: 'review'; conditions: AutomationConditions };

interface AutomationReply {
  title?: string;
  reply: string;
  suggestions?: string[];
  automationPreview?: AutomationConditions;
  automationDraft?: AutomationDraft;
  confirmedRule?: AutomationConditions;
}

const amount = '([1-9]\\d*(?: \\d{3})*(?:[,.]\\d{1,2})?)\\s*(тыс[а-я]*\\.?)?\\s*(?:руб[а-я]*\\.?|₽)?(?!\\d|[.,]\\d|\\s+\\d)';
const monthlyPattern = new RegExp(`(?:лимит\\s+(?:на|в)\\s+месяц\\s*[:—-]?\\s*(?:до\\s+)?${amount}|${amount}\\s+(?:в|за|на)\\s+месяц)`, 'i');
const perPaymentPattern = new RegExp(`(?:до\\s+${amount}|${amount}\\s+за\\s+(?:один\\s+)?платеж)`, 'i');
const describe = { step: 'describe' } as const;

function readLimit(value: string | undefined, unit?: string) {
  const limit = Number(value?.replace(/ /g, '').replace(',', '.')) * (unit ? 1_000 : 1);
  return Number.isSafeInteger(Math.round(limit * 100)) && limit > 0 ? limit : undefined;
}

export function automationTitle(rule: AutomationConditions) {
  return /^упаковк/i.test(rule.purpose) ? 'Автооплата упаковки' : `Автооплата · ${rule.recipient}`;
}

function describeRule(reply = 'Что хотите автоматизировать? Для автооплаты укажите поставщика, за что платить и максимальную сумму одного платежа.'): AutomationReply {
  return { reply, suggestions: [automationExample], automationDraft: describe };
}

function reviewRule(conditions: AutomationConditions): AutomationReply {
  const { recipient, purpose } = conditions;
  return {
    title: automationTitle(conditions),
    reply: `Буду оплачивать счета за ${purpose} по сохранённым реквизитам получателя «${recipient}». Если реквизиты изменятся или платёж превысит один из лимитов, оставлю его на подпись. Проверьте условия перед включением.`,
    automationPreview: conditions,
    automationDraft: { step: 'review', conditions },
  };
}

export function resolveAutomationRequest(question: string, draft?: AutomationDraft): AutomationReply | undefined {
  const text = question.replace(/\s+/g, ' ').trim().replace(/[.!?]+$/, '');
  const normalized = text.toLowerCase().replace(/ё/g, 'е');
  const startsRule = /^(?:(?:хочу\s+)?(?:созда(?:й|ть)|добав(?:ь|ить)|настро(?:й|ить))\s+)?(?:новую\s+)?автоматизаци[юя]$/.test(normalized);
  const asksForAutoPayment = /автооплат|оплачива(?:й|ть|йте)|подписыва(?:й|ть|йте)/.test(normalized)
    || /автоматически/.test(normalized) && /платеж|счет|оплат|перевод/.test(normalized);
  if (startsRule) return describeRule();
  if (draft && /^(?:отмена|отмени(?: автоматизацию)?|не включай)$/.test(normalized)) {
    return { reply: 'Хорошо, оставил всё как было.' };
  }
  if (/^(?:да[, ]+)?(?:включ(?:и|ить|ай)(?: автоматизацию| правило)?|подтверждаю)$/.test(normalized)) {
    if (draft?.step !== 'review') return;
    return {
      title: automationTitle(draft.conditions),
      reply: 'Автооплата включена. Статус и остаток лимита можно проверить в разделе «Автоматизации» слева. Там же правило можно приостановить.',
      confirmedRule: draft.conditions,
    };
  }

  const monthly = normalized.match(monthlyPattern);
  const monthlyLimit = readLimit(monthly?.[1] ?? monthly?.[3], monthly?.[2] ?? monthly?.[4]);
  const requestWithoutMonthly = monthly
    ? text.slice(0, monthly.index) + text.slice((monthly.index ?? 0) + monthly[0].length)
    : text;
  const perPayment = requestWithoutMonthly.match(perPaymentPattern);
  const paymentLimit = readLimit(perPayment?.[1] ?? perPayment?.[3], perPayment?.[2] ?? perPayment?.[4]);
  const ruleText = (perPayment
    ? requestWithoutMonthly.slice(0, perPayment.index) + ' ' + requestWithoutMonthly.slice((perPayment.index ?? 0) + perPayment[0].length)
    : requestWithoutMonthly).replace(/\s+/g, ' ').trim();
  const details = ruleText.match(/(?:^|\s)(?:сч[её]та?|плат[её]жи|для)\s+(?:от\s+)?(.+?)\s+за\s+([^,;]+)(?=[,;]|$)/i);

  if (draft?.step === 'review' && !asksForAutoPayment && !details && (monthlyLimit || paymentLimit)) {
    const conditions = {
      ...draft.conditions,
      monthlyLimit: monthlyLimit ?? draft.conditions.monthlyLimit,
      paymentLimit: paymentLimit ?? draft.conditions.paymentLimit,
    };
    if (conditions.monthlyLimit >= conditions.paymentLimit) return reviewRule(conditions);
    return { ...reviewRule(draft.conditions), reply: `Месячный лимит должен быть не меньше лимита на один платёж. Сейчас на один платёж можно установить до ${formatRub(conditions.monthlyLimit)} или указать больший лимит на месяц.` };
  }
  if (!asksForAutoPayment && !(draft?.step === 'describe' && details)) return;
  if (/(?:[$€]|\d\s*(?:тыс[а-я]*\.?\s*)?(?:доллар|евро|usd|eur))/.test(normalized)) {
    return describeRule('Для автооплаты укажите лимиты в рублях.');
  }
  if (!details || !paymentLimit) return describeRule('Уточните, кому и за что платить, и укажите максимальную сумму одного платежа.');

  const [, name, description] = details;
  const recipient = /викториал/i.test(name) ? 'Викториал, ООО' : name.trim();
  const purpose = description.replace(/\s+включительно$/i, '').trim();
  const conditions = { recipient, purpose, paymentLimit, monthlyLimit: monthlyLimit ?? Math.max(150_000, paymentLimit) };
  if (conditions.monthlyLimit < paymentLimit) {
    return describeRule(`Месячный лимит должен быть не меньше ${formatRub(paymentLimit)}. Укажите оба лимита, чтобы я мог собрать правило.`);
  }
  return reviewRule(conditions);
}
