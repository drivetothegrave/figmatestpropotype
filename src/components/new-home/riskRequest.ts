import { formatRub, paymentsWord } from '../../data';
import type { Payment } from '../../data';

export const riskChatTitle = 'Риск по операциям';
export const riskSignal = 'Риск по операциям повысился';
export const riskQuestion = 'Почему риск по операциям повысился?';
export const riskPaymentIds = ['risk-payment-print', 'risk-payment-logistics'] as const;
const weeklyLimit = 300_000;
const limitQuestion = 'Сколько осталось до лимита?';
const paymentsQuestion = 'Можно ли дальше платить?';
const documentsQuestion = 'Какие документы подготовить?';
const counterpartiesQuestion = 'Есть ли проблемы с контрагентами?';

function riskActivity(payments: Payment[]) {
  const related = riskPayments(payments);
  const total = related.reduce((sum, payment) => sum + Math.abs(payment.sum), 0);
  const remaining = Math.max(0, weeklyLimit - total);
  return { related, total, remaining };
}

function riskOverview(payments: Payment[]) {
  const { related, total, remaining } = riskActivity(payments);
  return {
    title: riskChatTitle,
    reply: `Риск по операциям вырос с низкого до среднего. За два дня вы отправили ${paymentsWord(related.length)} новым поставщикам на общую сумму ${formatRub(total)}. Раньше вы им не платили, а за предыдущие три месяца недельная сумма переводов новым поставщикам у вас не превышала 120 000 ₽. На оценку повлиял резкий рост этого объёма.`,
    detail: `По вашему недельному лимиту на такие переводы использовано ${formatRub(total)} из ${formatRub(weeklyLimit)}. Осталось ${formatRub(remaining)}. Оба платежа исполнены, и банк пока не запрашивал по ним документы.`,
    relatedOperations: related,
    suggestions: [limitQuestion, paymentsQuestion, documentsQuestion, counterpartiesQuestion],
    completesRiskFlow: false,
  };
}

function riskPayments(payments: Payment[]) {
  return payments.filter(({ id }) => riskPaymentIds.some((paymentId) => paymentId === id));
}

export function resolveRiskRequest(question: string, payments: Payment[], hasRiskContext: boolean) {
  const text = question.toLowerCase().replace(/ё/g, 'е').replace(/[.!?]+$/, '').trim();
  if (/^(?:(?:почему|из-за чего) (?:(?:вырос|повысился) риск(?: по операциям)?|риск(?: по операциям)? (?:вырос|повысился))|риск по операциям|какой (?:у меня )?риск(?: по операциям)?)$/.test(text)) {
    return riskOverview(payments);
  }
  if (!hasRiskContext) return;

  const { total, remaining } = riskActivity(payments);
  if (text === 'сколько осталось до лимита') {
    return {
      reply: `До конца текущей недели доступно ещё ${formatRub(remaining)} для переводов новым поставщикам. Из недельного лимита ${formatRub(weeklyLimit)} уже использовано ${formatRub(total)}.`,
      detail: 'Лимит определяет, какую сумму ещё можно перевести в этой категории. Оценка риска учитывает, насколько изменился ваш привычный объём операций.',
      completesRiskFlow: true,
    };
  }
  if (text === 'можно ли дальше платить') {
    return {
      reply: `Да, по этому сигналу платежи доступны. На переводы новым поставщикам до конца недели осталось ${formatRub(remaining)}. Платежи поставщикам, с которыми вы уже работали, идут по обычным условиям вашего счёта.`,
      completesRiskFlow: true,
    };
  }
  if (text === 'есть ли проблемы с контрагентами') {
    return {
      reply: 'В этом сигнале банк обратил внимание на изменение объёма ваших переводов новым поставщикам. У меня нет результатов отдельной проверки этих компаний.',
      completesRiskFlow: true,
    };
  }
  if (/^(?:что (?:мне )?делать|какие документы (?:нужны|подготовить))$/.test(text)) {
    return {
      reply: 'Сейчас ничего загружать не нужно. На случай запроса держите под рукой счёт или договор на тираж упаковки и договор на доставку. Если работы уже выполнены, пригодятся накладные или акты. Если банк запросит документы, я покажу список и срок.',
      completesRiskFlow: true,
    };
  }

  if (/^(?:посмотреть \d+ платеж[а-я]*|(?:покажи|показать) (?:эти )?платежи|какие платежи повлияли)$/.test(text)) {
    return {
      reply: 'Вот платежи, которые повлияли на оценку.',
      relatedOperations: riskPayments(payments),
      completesRiskFlow: true,
    };
  }

  if (text === 'что произошло') return riskOverview(payments);
}
