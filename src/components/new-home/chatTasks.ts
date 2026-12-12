import type { Payment } from '../../data';
import statusGreen from '../../assets/home/status-green.svg';
import statusYellow from '../../assets/home/status-yellow.svg';
import statusGrey from '../../assets/home/status-grey.svg';

export const signingQuestion = 'Покажи платежи на подпись';
export const incomingQuestion = 'Проверить входящий платёж от контрагента';
export const warehouseTitle = 'Остатки на складах';
export const warehouseQuestion = 'Какие остатки на складах?';
export const warehouseStock = {
  days: 9,
  rows: [
    { title: 'Ozon', value: '128', status: statusGreen },
    { title: 'WB', value: '86', status: statusYellow },
    { title: 'В пути', value: '240', status: statusGrey },
  ],
};

export function resolveSigningRequest(question: string, operations: Payment[]) {
  const text = question.toLowerCase().replace(/ё/g, 'е').trim();
  const asksForList = /^(?:платеж[а-я]*\s+(?:на подпись|к подписанию)|на подпись)[.!?]*$/.test(text)
    || /(?:покаж|найди|список|какие|сколько|есть ли|что (?:ждет|нужно|надо))/.test(text)
      && /на подпись|на подписани|к подписанию|жд[еу]т подписи|подписать/.test(text)
      && /платеж|подписать|на подпись/.test(text);
  if (!asksForList) return;

  const payments = operations.filter(({ status }) => status === 'sign');
  if (!payments.length) return { title: 'Платежи на подпись', reply: 'Сейчас нет платежей на подпись.' };
  return {
    title: 'Платежи на подпись',
    signingPaymentIds: payments.map(({ id }) => id),
  };
}

export function resolveWarehouseRequest(question: string) {
  const text = question.toLowerCase().replace(/ё/g, 'е');
  if (!/остатк.*склад|склад.*остатк|(?:запас|товар).*(?:склад|хватит)|хватит.*(?:товар|запас)/.test(text)) return;
  return {
    title: warehouseTitle,
    reply: `Текущих запасов хватит примерно на ${warehouseStock.days} дней. Вот остатки по площадкам и сколько товаров ещё в пути.`,
    showWarehouseStock: true,
  };
}
