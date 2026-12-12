import { formatRub } from '../../data';
import { homeAccounts } from './accountsData';

export const taxBlockChatTitle = 'Ограничение ФНС';
export const collectionOrder = {
  amount: 50_000,
  title: 'Инкассовое поручение от ФНС',
  decision: 'По решению о взыскании № 35433 от 12.01.22',
  issuedAt: '12 января 2022, 13:40',
  receivedAt: '10 декабря, 13:40',
  document: '№ 126 от 12 января 2022',
  issuer: 'Инспекция Федеральной налоговой службы № 20 по г. Москве',
  accountSuffix: homeAccounts[0].suffix,
};
export type TaxBlockStatus = 'inactive' | 'active' | 'paid';
export const taxBlockSignal = `ФНС ограничила операции на ${formatRub(collectionOrder.amount)}`;
export const taxBlockDetailsLabel = 'Подробнее о блокировке';
export const taxBlockQuestion = 'Почему ФНС ограничила операции?';

const unblockLabel = 'Когда снимут ограничение?';

export function taxBlockOverview() {
  return {
    title: taxBlockChatTitle,
    reply: `ФНС ограничила расходы по счёту **${collectionOrder.accountSuffix} на ${formatRub(collectionOrder.amount)} из-за задолженности на едином налоговом счёте (ЕНС). Входящие платежи продолжают поступать, а деньгами сверх этой суммы можно пользоваться.`,
    detail: 'Я нашёл инкассовое поручение по этой задолженности. Оно ещё не исполнено. Откройте его, чтобы сверить сумму и погасить долг. Если вы уже оплатили его другим способом, сначала проверьте сальдо ЕНС и статус поручения.',
    showCollectionOrder: true,
    suggestions: [unblockLabel],
  };
}

export function resolveTaxBlockRequest(question: string, status: TaxBlockStatus, isTaxBlockChat: boolean) {
  const text = question.toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim().replace(/[.!?]+$/, '');
  const isCollectionQuestion = /^(?:проверить инкассовое поручение|что такое инкассовое(?: поручение)?|есть ли инкассовое(?: поручение)?)$/.test(text);
  const isUnblockQuestion = /^(?:как снять|когда снимут) (?:ограничение|блокировку)(?: фнс)?$/.test(text) ||
    (isTaxBlockChat && /^что (?:мне )?делать$/.test(text));
  const isOverviewQuestion = /(?:фнс|налогов).*(?:огранич|блокир|блокиров)|(?:блокиров|огранич).*(?:фнс|налогов)|почему заблокировал[аи]? (?:счет|деньги)/.test(text)
    || (isTaxBlockChat && /^(?:что произошло|откуда блокировка)$/.test(text));
  if (status === 'inactive') {
    if (isOverviewQuestion || isUnblockQuestion || isCollectionQuestion) {
      return { title: taxBlockChatTitle, reply: 'Сейчас я не вижу действующего ограничения ФНС по вашим счетам. Если ограничение появится, здесь можно будет посмотреть его причину и детали.' };
    }
    return;
  }

  if (status === 'paid' && (isCollectionQuestion || isUnblockQuestion || isOverviewQuestion)) {
    return { reply: 'Инкассовое поручение погашено. Ограничение по этой задолженности снято.', showCollectionOrder: true };
  }
  if (isCollectionQuestion) {
    return {
      reply: 'Нашёл инкассовое поручение ФНС по этой задолженности. Откройте его, чтобы посмотреть детали и погасить долг.',
      showCollectionOrder: true,
    };
  }
  if (isUnblockQuestion) {
    return {
      reply: 'Ограничение по этой задолженности снимут, когда сальдо ЕНС станет нулевым или положительным и банк получит обновление от ФНС. Статус списания можно посмотреть в поручении, а сальдо — в личном кабинете ФНС.',
      detail: 'Если в кабинете ФНС долг уже погашен, а поручение всё ещё активно, проверьте статус перед повторной оплатой.',
    };
  }
  if (isOverviewQuestion) return taxBlockOverview();
}
