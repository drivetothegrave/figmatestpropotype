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

export const paymentRequestLabel = 'Создай платёж';
const action = /(?:^|[\s,:;])(?:оплати(?:те|ть)?|заплати(?:те|ть)?|переведи(?:те)?|перевести|перечисли(?:те|ть)?|(?:подготовь(?:те)?|подготовить|создай(?:те)?|создать|сделай(?:те)?|сделать|оформи(?:те|ть)?|сформируй(?:те)?|сформировать|отправь(?:те)?|отправить|проведи(?:те)?|провести)\s+(?:мне\s+)?(?:(?:новый|исходящий)\s+)?(?:плат[её]ж(?:ку|ное\s+поручение)?|перевод))(?=[\s,:;.!?]|$)/i;
const paymentShortcut = /^(?:плат[её]ж(?:ку)?|перевод)(?:\s+(?:по\s+реквизитам|на\s+подпись))?[.!?]*$/i;
const helpQuestion = /^(?:как|где|почему|когда|сколько|что\s+такое)\s/i;
const explicitRecipientPattern = /(?:^|[\s,;])(?:получатель|кому)\s*[:—-]\s*(.+?)(?=\s*[,;]|\s+на\s+\d|$)/i;
const amountPattern = '(\\d+(?:[ \\u00a0\\u202f]\\d{3})*(?:[,.]\\d{1,2})?)';
const unitPattern = '(тыс[а-яё]*\\.?|млн\\.?|миллион[а-яё]*)?';
const currencyPattern = '(?:₽|руб[а-яё]*\\.?(?=\\s|[,.;]|$))';
const markedAmount = new RegExp(`(?:на\\s+сумму|сумма|на)\\s*[:—]?\\s*${amountPattern}\\s*${unitPattern}\\s*(?:${currencyPattern})?(?=[,;.!]?(?:\\s|$))(?!\\s*(?:доллар|евро|USD|EUR|[$€]))`, 'i');
const currencyAmount = new RegExp(`(?<![\\d.,−-])${amountPattern}\\s*${unitPattern}\\s*${currencyPattern}`, 'i');
const bareAmount = new RegExp(`^${amountPattern}\\s*${unitPattern}\\s*(?:${currencyPattern})?[.!]?$`, 'i');
const leadingAmount = new RegExp(`^${amountPattern}\\s*${unitPattern}(?=\\s+[а-яёa-z])`, 'i');
const trailingAmount = new RegExp(`(?:^|(?<=\\s))${amountPattern}\\s*${unitPattern}(?=\\s*(?:$|[!?]|[,.](?!\\d)|за\\s))`, 'i');
const purposeMarker = /(?:^|[\s,;])(?:с\s+назначением(?:\s+платежа)?|назначение(?:\s+платежа)?)\s*[:—-]?\s*(.+)$/i;

const tidy = (value: string) => value.trim().replace(/^[\s,:;—-]+|[\s,:;—-]+$/g, '');

function readAmount(match: RegExpMatchArray | null) {
  if (!match) return;
  const value = Number(match[1].replace(/\s/g, '').replace(',', '.'));
  const unit = match[2]?.toLowerCase();
  const kopecks = Math.round(value * (unit?.startsWith('тыс') ? 1_000 : unit ? 1_000_000 : 1) * 100);
  if (Number.isSafeInteger(kopecks) && kopecks > 0) return kopecks / 100;
}

function parse(text: string, command: RegExpMatchArray | null): Partial<PaymentFields> {
  const purpose = text.match(purposeMarker);
  const description = text.slice(0, purpose?.index ?? text.length);
  const details = tidy(description.slice(command ? (command.index ?? 0) + command[0].length : 0))
    .replace(/^(?:сч[её]т|плат[её]ж(?:ку)?)(?:\s*№\s*[\w/-]+)?(?=\s|$)/i, '').trim();
  const invalidAmount = /(?:^|[\s:])[-−]\s*\d|\d\s*(?:доллар|евро|USD|EUR|[$€])/i.test(details);
  const bareMatch = command ? details.match(leadingAmount) ?? details.match(trailingAmount) : null;
  const refersToDocument = bareMatch && /(?:№|по\s+(?:сч[её]ту|договору))\s*$/i.test(details.slice(0, bareMatch.index));
  const amountMatch = details.match(markedAmount) ?? details.match(currencyAmount) ?? (refersToDocument ? null : bareMatch);
  const beforeAmount = details.slice(0, amountMatch?.index ?? details.length);
  const afterAmount = amountMatch ? details.slice((amountMatch.index ?? 0) + amountMatch[0].length) : '';
  const trailingPurpose = afterAmount.match(/(?:^|[\s,;])(за\s+.+|по\s+сч[её]ту\s+.+)$/i);
  const explicitRecipient = details.match(explicitRecipientPattern);
  const recipientPart = tidy(beforeAmount).replace(/\s+на\s*$/i, '') ||
    tidy(afterAmount.slice(0, trailingPurpose?.index ?? afterAmount.length));
  const namedCompany = recipientPart.match(/^(за\s+.+)\s+((?:ООО|ИП|АО)\s+.+|[«"].+[»"],?\s+(?:ООО|ИП|АО)|[А-ЯЁ][а-яё-]+,\s*(?:ООО|ИП|АО))$/);
  const purposeInRecipient = recipientPart.match(/^(.+?)\s+(за\s+.+|по\s+сч[её]ту\s+.+)$/i);
  const name = tidy(explicitRecipient?.[1] ?? namedCompany?.[2] ?? purposeInRecipient?.[1] ?? recipientPart)
    .replace(/^(?:в пользу|для|компании|получателю|получатель|кому)\s+/i, '');
  const recipient = /^(?:(?:по реквизитам|на подпись|пожалуйста|поставщику|партн[её]ру|контрагенту|за .+|по сч[её]ту .+)[.!?]*)$/i.test(name)
    ? undefined : name;
  return {
    recipient: recipient && /[а-яёa-z]/i.test(recipient) ? recipient : undefined,
    amount: invalidAmount ? undefined : readAmount(amountMatch),
    purpose: tidy(purpose?.[1] ?? trailingPurpose?.[1] ?? namedCompany?.[1] ?? purposeInRecipient?.[2] ?? '') || undefined,
  };
}

export function resolvePaymentRequest(text: string, pending: Partial<PaymentFields> | null, id: number) {
  const question = text.replace(/\s+/g, ' ').trim();
  if (/^(?:отмени(?:те|ть)?|отмена|не\s+(?:оплачивай|плати|создавай|переводи))(?=[\s,.!]|$)/i.test(question)) {
    if (!pending) return;
    return { text: 'Хорошо, останавливаю подготовку платежа.', pending: null };
  }
  if (helpQuestion.test(question)) return;
  const command = question.match(action);
  const isShortcut = paymentShortcut.test(question);
  const isNewPayment = !!command || isShortcut;
  if (!pending && !isNewPayment && !explicitRecipientPattern.test(question)) return;

  const previous = isNewPayment ? null : pending;
  const missing = previous && order.find((field) => !previous[field]);
  const parsed = isShortcut ? {} : parse(question, command);
  const fields: Partial<PaymentFields> = {
    recipient: previous?.recipient ?? parsed.recipient,
    amount: parsed.amount ?? previous?.amount,
    purpose: parsed.purpose ?? previous?.purpose,
  };

  if (missing === 'amount' && !fields.amount) fields.amount = readAmount(question.match(bareAmount));
  if (missing === 'purpose' && !fields.purpose && !parsed.amount && /[а-яёa-z]/i.test(question)) fields.purpose = tidy(question);

  if (!fields.recipient) return { text: questions.recipient, pending: fields };
  if (!fields.amount) return { text: questions.amount, pending: fields };
  if (!fields.purpose) return { text: questions.purpose, pending: fields };

  const draft: PaymentDraft = { id, recipient: fields.recipient, amount: fields.amount, purpose: fields.purpose };
  return { text: 'Подготовил платёж на подпись. Проверьте детали перед подписанием.', draft, pending: null };
}
