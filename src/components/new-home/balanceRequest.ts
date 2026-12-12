import { formatRub } from '../../data';
import type { AvailableBalance } from './accountsData';
import { taxBlockOverview } from './taxBlockRequest';

export const pendingPaymentsLabel = 'Показать платежи в обработке';
export const balanceQuestion = 'Сколько денег можно потратить';

export function resolveBalanceRequest(question: string, balance: AvailableBalance) {
  const text = question.toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
  if (/^(?:подробнее|расскажи(?:те)?(?: подробнее)?) о блокировке(?: фнс)?[.?!]*$/.test(text)) {
    return balance.blocked > 0
      ? taxBlockOverview()
      : { reply: 'Сейчас на счетах нет заблокированных средств.' };
  }

  const isBalanceQuestion =
    /(?:^|\s)почему\s+.*(?:доступн[а-я]*\s+остаток|доступно меньше|остаток меньше)/.test(text) ||
    /^(?:(?:покажи(?:те)?|проверь(?:те)?|подскажи(?:те)?|какой|какие) )?(?:(?:мой|текущий|доступный|у меня|у нас) )?(?:баланс|остаток|остатки)(?:\s|[.!?,]|$)/.test(text) ||
    /(?:^|\s)сколько(?=\s|[.!?,]|$)/.test(text) && (
      /потратить|израсходовать|доступно|на счет(?:е|ах)|остал(?:ось|ись)/.test(text) ||
      /сколько (?:(?:у меня|у нас|сейчас|всего) )*(?:денег|средств)(?: (?:у меня|у нас|сейчас|есть|всего))*[.!?]*$/.test(text) ||
      /(?:у меня|у нас) сколько (?:денег|средств)[.!?]*$/.test(text)
    );
  if (!isBalanceQuestion) return;

  const { available, total, pending, blocked } = balance;
  const deductions = [
    ...(pending > 0 ? [`${formatRub(pending)} — платежи, которые ещё в обработке`] : []),
    ...(blocked > 0 ? [`${formatRub(blocked)} заблокированы по требованию ФНС`] : []),
  ];

  return {
    title: 'Сколько можно потратить',
    reply: `Сейчас можно потратить ${formatRub(available)}.`,
    detail: deductions.length ? `На счетах ${formatRub(total)}. Из этой суммы ${deductions.join(', и ')}.` : 'Это весь остаток на счетах.',
    showPendingPayments: pending > 0,
    showTaxBlockDetails: blocked > 0,
  };
}
