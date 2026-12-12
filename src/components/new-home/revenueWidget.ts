export const revenueWidgetTitle = 'Выручка за сегодня';
export const newRevenueWidgetRequest = 'Хочу добавить новый виджет на главную';
const example = 'Хочу видеть выручку за сегодня по эквайрингу';
const editQuestion = 'Изменить условия';

// Сводка демоинтеграции. Суммы хранятся в копейках.
export const revenueChannels = [
  { id: 'online', label: 'Эквайринг', amount: 7_663_463 },
  { id: 'qr', label: 'СБП по QR', amount: 7_228_537 },
] as const;

type RevenueChannel = typeof revenueChannels[number]['id'];
export interface RevenueWidgetRule {
  channels: RevenueChannel[];
}

const allChannels = revenueChannels.map(({ id }) => id);
const editHint = 'Напишите, какие способы оплаты оставить. Например, «Только СБП по QR» или «Покажи все способы оплаты».';
const editExamples = ['Только СБП по QR', 'Только эквайринг', 'Покажи все способы оплаты'];

export function resolveRevenueWidgetRequest(question: string, current?: RevenueWidgetRule) {
  const input = question.toLowerCase().replace(/ё/g, 'е').trim().replace(/[.!?]+$/, '');
  if (/^(?:(?:хочу\s+)?добав(?:ить|ь)|созда(?:ть|й)|соб(?:рать|ери))\s+(?:новый\s+)?виджет(?:\s+на главную)?$/.test(input)) {
    return { reply: 'Что хотите видеть на главной?', suggestions: [example] };
  }
  if (current && input === editQuestion.toLowerCase()) {
    return { reply: editHint, suggestions: editExamples };
  }

  const selected = revenueChannels.filter(({ id }) => ({
    online: /эквайринг|онлайн|карт/,
    qr: /сбп|qr|куар/,
  }[id].test(input))).map(({ id }) => id);
  const showAll = /все способы|все каналы|всю выручку/.test(input);
  const asksForRevenue = /выручк|оборот/.test(input);
  const startsWidget = asksForRevenue && (selected.length > 0 || /сегодня|виджет|главн|касс|терминал/.test(input));
  const editsChannels = current && (showAll || (selected.length > 0 &&
    /^(?:только|оставь|покажи|убери|добавь)\s/.test(input)));
  if (!startsWidget && !editsChannels) return;

  let channels = allChannels;
  if (!showAll && selected.length > 0) {
    const previous = current?.channels ?? allChannels;
    if (current && /^убери\s/.test(input)) channels = previous.filter((id) => !selected.includes(id));
    else if (current && /^добавь\s/.test(input)) channels = allChannels.filter((id) => previous.includes(id) || selected.includes(id));
    else if (current || /только/.test(input) || selected.some((id) => id !== 'online')) channels = selected;
  }
  if (channels.length === 0) return { reply: 'Выберите хотя бы один способ оплаты для виджета.', suggestions: editExamples };

  return {
    title: revenueWidgetTitle,
    reply: current
      ? 'Обновил виджет. Общую выручку пересчитал по выбранным способам оплаты.'
      : 'Собрал выручку за сегодня из подключённой кассы и двух терминалов. Разбил её по способам оплаты. Вот как виджет будет выглядеть на главной.',
    revenueWidget: { channels },
    suggestions: [editQuestion],
  };
}
