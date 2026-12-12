export const cashFlowExample = 'Почему упала прибыль за последние полгода и как это отразилось на деньгах на счёте?';
export const cashFlowTitle = 'Прибыль и движение денег';
const payoutQuestion = 'Какие выплаты ещё не пришли?';
const expenseQuestion = 'Где сильнее всего выросли расходы?';
const productQuestion = 'Какие товары стали менее прибыльными?';

// Сценарий продавца за шесть полных месяцев. Все суммы в тысячах рублей.
export const monthlyCashFlow = [
  { label: 'Июн', month: 'Июнь', profit: 800, cash: 740 },
  { label: 'Июл', month: 'Июль', profit: 800, cash: 700 },
  { label: 'Авг', month: 'Август', profit: 680, cash: 560 },
  { label: 'Сен', month: 'Сентябрь', profit: 550, cash: 340 },
  { label: 'Окт', month: 'Октябрь', profit: 410, cash: 180 },
  { label: 'Ноя', month: 'Ноябрь', profit: 250, cash: -120 },
];

export const profitDrivers = [
  ['Продали меньше товаров', '−220 000 ₽'],
  ['Дали больше скидок за свой счёт', '−80 000 ₽'],
  ['Выросли расходы на доставку и хранение', '−120 000 ₽'],
  ['Выросли комиссии площадок', '−80 000 ₽'],
  ['Потратили больше на рекламу', '−50 000 ₽'],
];

export type CashFlowSection = 'overview' | 'payouts' | 'expenses' | 'products';

export function resolveCashFlowRequest(question: string, hasContext: boolean) {
  const text = question.toLowerCase().replace(/ё/g, 'е').trim();
  const asksForAnalysis = /прибыл|прибыльност|движени[ея] (?:денег|денежных средств)|денежн(?:ый|ого) поток/.test(text) &&
    /почему|падени|упал|сниз|просел|падает|анализ|разбери|полгода|шесть месяцев|6 месяцев/.test(text);
  if (asksForAnalysis) {
    return {
      title: cashFlowTitle,
      reply: 'За июнь–ноябрь прибыль снизилась с 800 000 до 250 000 ₽, на 69%. Выручка сократилась на 300 000 ₽, а расходы выросли на 250 000 ₽.',
      detail: 'В ноябре бизнес заработал 250 000 ₽ прибыли. При этом по операционным платежам со счёта ушло на 120 000 ₽ больше, чем поступило.',
      cashFlowSection: 'overview' as const,
      suggestions: [payoutQuestion, expenseQuestion, productQuestion],
    };
  }
  if (!hasContext) return;

  if (/выплат/.test(text) && /не пришл|не поступ|ожида|жд[её]м/.test(text)) {
    return {
      reply: 'По итогам ноября площадки ещё не перечислили 290 000 ₽ за проданные товары. Вот какие выплаты ожидались по их графикам на 30 ноября.',
      cashFlowSection: 'payouts' as const,
    };
  }
  if (/расход|доставк|комисси/.test(text) && /вырос|рост|увелич|разбив/.test(text)) {
    return {
      reply: 'Расходы ноября были на 250 000 ₽ выше июньских. Самый большой рост пришёлся на доставку и хранение. На Wildberries эти расходы выросли на 75 000 ₽, на Ozon — на 45 000 ₽.',
      cashFlowSection: 'expenses' as const,
    };
  }
  if (/товар|позиц|sku/.test(text) && /прибыл|марж/.test(text)) {
    return {
      reply: 'Три позиции объясняют 460 000 ₽ из общего падения прибыли на 550 000 ₽. Сравнил прибыль по товарам в ноябре и июне.',
      cashFlowSection: 'products' as const,
    };
  }
}
