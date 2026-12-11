interface PaymentFields {
  recipient: string;
  amount: number;
  purpose: string;
}

export type PaymentDraft = PaymentFields & { id: number };
type Field = keyof PaymentFields;

const order: Field[] = ['recipient', 'amount', 'purpose'];
const questions: Record<Field, string> = {
  recipient: 'Кому нужно заплатить? Напишите название получателя.',
  amount: 'На какую сумму подготовить платёж?',
  purpose: 'Что указать в назначении платежа?',
};

export const paymentExample = 'Оплати счёт ООО «Вектор» на 45 000 ₽, назначение: оплата за поставку бумаги по счёту № 42';
const intent = /(?:^|\s)(?:оплатить|оплати(?:те)?|заплатить|заплати(?:те)?|переведи(?:те)?|перевести|(?:подготовь(?:те)?|создай(?:те)?)\s+плат[её]ж)(?=[\s,:;.!]|$)/i;
const amountPattern = '(\\d+(?:[ \\u00a0\\u202f]\\d{3})*(?:[,.]\\d{1,2})?)';
const unitPattern = '(тыс[а-яё]*\\.?|млн\\.?|миллион[а-яё]*)?';
const currencyPattern = '(?:₽|руб[а-яё]*\\.?(?=\\s|[,.;]|$))';
const markedAmount = new RegExp(`(?:на\\s+сумму|сумма|на)\\s*[:—]?\\s*${amountPattern}\\s*${unitPattern}\\s*(?:${currencyPattern})?(?=[,;.!]?(?:\\s|$))(?!\\s*(?:доллар|евро|USD|EUR|[$€]))`, 'i');
const currencyAmount = new RegExp(`(?<![\\d.,−-])${amountPattern}\\s*${unitPattern}\\s*${currencyPattern}`, 'i');
const bareAmount = new RegExp(`^${amountPattern}\\s*${unitPattern}\\s*(?:${currencyPattern})?[.!]?$`, 'i');
const purposeMarker = /(?:^|[\s,;])(?:с\s+назначением(?:\s+платежа)?|назначение(?:\s+платежа)?)\s*[:—-]?\s*(.+)$/i;

const tidy = (value: string) => value.trim().replace(/^[\s,:;—-]+|[\s,:;—-]+$/g, '');

function readAmount(match: RegExpMatchArray | null) {
  if (!match) return;
  const value = Number(match[1].replace(/\s/g, '').replace(',', '.'));
  const unit = match[2]?.toLowerCase();
  const kopecks = Math.round(value * (unit?.startsWith('тыс') ? 1_000 : unit ? 1_000_000 : 1) * 100);
  if (Number.isSafeInteger(kopecks) && kopecks > 0) return kopecks / 100;
}

function parse(text: string): Partial<PaymentFields> {
  const purpose = text.match(purposeMarker);
  const description = text.slice(0, purpose?.index ?? text.length);
  const amountMatch = /(?:^|[\s:])[-−]\s*\d/.test(description) ? null : description.match(markedAmount) ?? description.match(currencyAmount);
  const beforeAmount = description.slice(0, amountMatch?.index ?? description.length);
  const afterAmount = amountMatch ? description.slice((amountMatch.index ?? 0) + amountMatch[0].length) : '';
  const explicitRecipient = description.match(/(?:^|[\s,;])(?:получатель|кому)(?:\s*[:—-]\s*|\s+)(.+?)(?=\s*[,;]|\s+на\s+\d|$)/i);
  const recipient = tidy(explicitRecipient?.[1] ?? beforeAmount
    .replace(/^.*?(?:оплат[а-яё]*|заплат[а-яё]*|перевед[а-яё]*|перевести|подготов[а-яё]*\s+плат[её]ж|созда[а-яё]*\s+плат[её]ж)(?=\s|$)/i, '')
    .replace(/^\s*(?:сч[её]т|плат[её]ж)(?:\s*№\s*[\w/-]+)?(?=\s|$)/i, '')
    .replace(/^\s*(?:в пользу|для|компании)\s+/i, '')
    .replace(/\s+(?:сумма|на сумму)\s*$/i, ''));
  const trailingPurpose = afterAmount.match(/(?:^|[\s,;])(за\s+.+|по\s+сч[её]ту\s+.+)$/i);
  const namedCompany = recipient.match(/^за\s+.+\s+((?:ООО|ИП|АО)\s+[«"].+[»"]|[«"].+[»"],?\s+(?:ООО|ИП|АО)|[А-ЯЁ][а-яё-]+,\s*(?:ООО|ИП|АО))$/);
  const recipientName = namedCompany?.[1] ?? recipient;
  return {
    recipient: /[а-яёa-z]/i.test(recipientName) ? recipientName : undefined,
    amount: readAmount(amountMatch),
    purpose: tidy(purpose?.[1] ?? trailingPurpose?.[1] ?? '') || undefined,
  };
}

export function resolvePaymentRequest(text: string, pending: Partial<PaymentFields> | null, id: number) {
  if (/^(?:отмен[а-яё]*|не\s+(?:оплачивай|плати|создавай|переводи))(?=[\s,.!]|$)/i.test(text)) {
    return { text: 'Хорошо, останавливаю подготовку платежа.', pending: null };
  }
  const isPayment = intent.test(text) || /(?:получатель|кому)\s*:/i.test(text);
  if (!pending && !isPayment) {
    return { text: 'В этом чате могу подготовить платёж на подпись. Напишите, кому, сколько и за что нужно заплатить.', pending: null };
  }

  const missing = pending && order.find((field) => !pending[field]);
  const parsed = parse(text);
  const fields: Partial<PaymentFields> = {
    recipient: pending?.recipient ?? parsed.recipient,
    amount: parsed.amount ?? pending?.amount,
    purpose: parsed.purpose ?? pending?.purpose,
  };

  if (missing === 'amount' && !fields.amount) fields.amount = readAmount(text.trim().match(bareAmount));
  if (missing === 'purpose' && !fields.purpose && !parsed.amount && !isPayment) fields.purpose = tidy(text);

  if (!fields.recipient) return { text: questions.recipient, pending: fields };
  if (!fields.amount) return { text: questions.amount, pending: fields };
  if (!fields.purpose) return { text: questions.purpose, pending: fields };

  const draft: PaymentDraft = { id, recipient: fields.recipient, amount: fields.amount, purpose: fields.purpose };
  return { text: 'Подготовил платёж на подпись. Проверьте детали перед подписанием.', draft, pending: null };
}
