import { addDays, dayMonth, fromIso, groupByDay, plural, STATUS_LABEL } from '../../data';
import type { Payment } from '../../data';
import { parseQuery } from '../../smartQuery';
import type { FilterState } from '../../smartQuery';
import { OPERATIONS_TODAY } from './operationFromTransfer';

const incomingIntent = /(?:поступлен|входящ|поступил|зачисл(?:ил|ен)|пришл|получи(?:л|ли))/i;

function companyWords(name: string) {
  return (name.toLowerCase().replace(/ё/g, 'е').match(/[а-яa-z0-9]+/g) ?? [])
    .filter((word) => !/^(?:ооо|ип|ао|пао|зао|оао)$/.test(word))
    .map((word) => word.length > 4 ? word.replace(/(?:ами|ями|ой|ей|ом|ем|ы|и|а|я|у|ю|е)$/, '') : word);
}

export function resolveIncomingRequest(question: string, payments: Payment[]) {
  if (/^(?:найди(?:те)?|найти|покажи(?:те)?|проверить|проверь(?:те)?)\s+(?:операцию|плат[её]ж)\s+(?:(?:от|по)\s+)?(?:ооо\s+)?[«"]?ромашк[а-яё]*[»"]?[.!?]*$/i.test(question.trim())) {
    question = 'Было ли поступление от ООО Ромашка?';
  }
  if (!incomingIntent.test(question)) return;

  const text = question.replace(/\s+/g, ' ').trim().replace(/[.!?]+$/, '');
  const senderMarker = text.match(/(?:^|\s)от\s+/i);
  if (!senderMarker) return;
  const senderStart = (senderMarker.index ?? 0) + senderMarker[0].length;
  const suffix = text.slice(senderStart);
  const trailingPeriod = suffix.match(/\s+(?:за\s+.+|сегодня|вчера|\d{1,2}\s+[а-яё]+(?:\s+20\d{2})?)$/i);
  const periodText = trailingPeriod ? trailingPeriod[0] : '';
  const dateQuery = text.slice(0, senderStart) + periodText;
  const parsed = parseQuery(dateQuery, [], OPERATIONS_TODAY);
  const requestedPeriod = parsed.tokens.find(({ kind }) => kind === 'period');
  const dayBeforeMonth = requestedPeriod && parsed.period && parsed.period.from.slice(-2) === '01'
    ? dateQuery.match(new RegExp(`(?:^|\\s)([1-9]|[12]\\d|3[01])\\s+${requestedPeriod.raw}`, 'i'))
    : null;
  const sender = (requestedPeriod && trailingPeriod ? suffix.slice(0, trailingPeriod.index) : suffix)
    .replace(/[\s,]+$/, '').trim();
  if (!sender) return;

  const words = companyWords(sender);
  if (!words.length) return;
  const matchesSender = (payment: Payment) => {
    const name = companyWords(payment.counterparty);
    return words.length === name.length && words.every((word, index) => word === name[index]);
  };
  const date = dayBeforeMonth && parsed.period ? `${parsed.period.from.slice(0, 8)}${dayBeforeMonth[1].padStart(2, '0')}` : undefined;
  const isDay = date && fromIso(date).getDate() === Number(dayBeforeMonth?.[1]);
  const period = isDay
    ? { from: date, to: date, label: dayMonth(date) }
    : parsed.period && requestedPeriod
    ? { ...parsed.period, label: requestedPeriod.label }
    : { from: addDays(OPERATIONS_TODAY, -29), to: OPERATIONS_TODAY, label: 'Последние 30 дней' };
  const recent = payments.filter((payment) => payment.sum > 0 && payment.status === 'credited' &&
    payment.date >= period.from && payment.date <= period.to && matchesSender(payment));
  const latest = groupByDay(recent, OPERATIONS_TODAY)[0]?.payments[0];
  const title = `Поступление от ${sender}`;

  if (!latest) {
    const checkedPeriod = period.from === period.to
      ? `за ${dayMonth(period.from)}`
      : `с ${dayMonth(period.from)} по ${dayMonth(period.to)}`;
    return { title, reply: `Не нашёл поступлений от ${sender} ${checkedPeriod}.` };
  }

  const incomingFilters: FilterState | undefined = recent.length > 1
    ? { direction: 'in', period, status: { value: 'credited', label: STATUS_LABEL.credited },
      counterparty: { value: latest.counterparty, label: latest.counterparty } }
    : undefined;
  return {
    title,
    reply: recent.length === 1
      ? `Да, нашёл входящий платёж от ${dayMonth(latest.date)}`
      : `Нашёл ${recent.length} ${plural(recent.length, ['поступление', 'поступления', 'поступлений'])}. Последнее — от ${dayMonth(latest.date)}.`,
    incomingPayment: latest,
    incomingFilters,
    incomingListLabel: `Все поступления от ${sender}`,
  };
}
