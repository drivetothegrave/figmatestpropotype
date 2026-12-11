import { BASE_PAYMENTS, fromIso, toIso, withDate } from '../../data';
import type { Payment } from '../../data';
import russiaBank from '../../assets/operations/russia-bank.svg';
import raiffeisen from '../../assets/operations/raiffeisen.svg';
import sber from '../../assets/operations/sber.svg';
import alfa from '../../assets/operations/alfa.svg';
import vtb from '../../assets/operations/vtb.svg';
import finam from '../../assets/operations/finam.svg';
import documentPaid from '../../assets/operations/document-paid.svg';
import document from '../../assets/operations/document.svg';
import documentExpired from '../../assets/operations/document-expired.svg';
import { homeAccounts } from './accountsData';
import { riskPaymentIds } from './riskRequest';

export const ACCOUNT_OPTIONS = homeAccounts.map(({ name, suffix }) => ({ label: `${name}, **${suffix}`, value: suffix }));

const demoSource = (id: string) => id.split('').reduce((sum, character) => sum + character.charCodeAt(0), 0) % 2 === 0
  ? ACCOUNT_OPTIONS[0].value : ACCOUNT_OPTIONS[1].value;

const leadingDays: { date: string; rows: [string, Partial<Payment>][] }[] = [
  { date: '2026-12-10', rows: [
    ['incoming-romashka', { sum: 50_000, status: 'credited', counterparty: 'Ромашка, ООО',
      description: 'Оплата услуг контрагенту по договору подряда № 206 от 12.03.2019, в т. ч. НДС 18%',
      meta: '№6884, 13:40', operationName: 'Входящий платёж №6884', bank: 'АО «АЛЬФА-БАНК»',
      bankLogo: alfa, sourceAccount: homeAccounts[0].suffix }],
    [riskPaymentIds[0], { sum: -180_000, counterparty: 'Северная печать, ООО',
      description: 'Оплата тиража упаковки по счёту № 51', meta: '№6921, 12:15',
      operationName: 'Платёж по реквизитам №6921', bankLogo: sber }],
  ] },
  { date: '2026-12-09', rows: [
    [riskPaymentIds[1], { sum: -100_000, counterparty: 'Линия Логистики, ООО',
      description: 'Аванс за доставку по договору № 18', meta: '№6918, 15:20',
      operationName: 'Платёж по реквизитам №6918', bankLogo: vtb }],
  ] },
  { date: '2026-04-02', rows: [['p1', { bankLogo: russiaBank }], ['p2', { bankLogo: raiffeisen }]] },
  { date: '2026-04-01', rows: [
    ['p3', { bankLogo: sber }],
    ['p4', { bankLogo: alfa }],
    ['layout-processing', { sum: -628_000, status: 'progress', counterparty: 'Вектор, ООО',
      description: 'Оплата поставки оборудования', meta: '№6882, 12:30', bankLogo: sber }],
  ] },
  { date: '2026-03-22', rows: [
    ['p5', { bankLogo: vtb }],
    ['i2', { sum: 150_000, description: 'Оплата услуг контрагенту по договору подряда №19 от 12.03.2019, в т. ч. НДС 10%', meta: '№6884, 13:40', bankLogo: russiaBank }],
    ['layout-cancelled', { sum: -2_700, status: 'cancelled', counterparty: 'ИФНС России по Кировскому району в городе Казань',
      description: 'По решению о взыскании №4514 от 08.06.2022 на основании ст. 46 НК РФ от 31.07.1998 №146-ФЗ без НДС', bankLogo: finam }],
    ['layout-rejected', { sum: -50_000, status: 'rejected', counterparty: 'Канцелярия, ООО',
      description: 'Оплата за сервисы по договору №982, в т. ч. НДС 0%', bankLogo: sber }],
  ] },
  { date: '2026-03-20', rows: [
    ['layout-card-credit', { sum: 150_000, status: 'credited', counterparty: 'С карты Альфа-банка', description: '*2626', meta: '13:40', bankLogo: alfa }],
    ['layout-invoice-paid', { sum: 12_560, status: 'credited', counterparty: 'Счёт на оплату №170 от 21.10.22', description: '*2626', meta: '13:40', bankLogo: documentPaid, isInvoice: true }],
    ['layout-invoice-unpaid', { sum: 0, amountDue: 12_560, status: 'unpaid', counterparty: 'Счёт на оплату №170 от 21.10.22', description: '*2626', meta: '13:40', bankLogo: document, isInvoice: true }],
    ['layout-invoice-overdue', { sum: 0, amountDue: 22_600, status: 'overdue', counterparty: 'Счёт на оплату №170 от 21.10.22', description: '*2626', meta: '13:40', bankLogo: documentExpired, isInvoice: true }],
  ] },
  { date: '2026-03-18', rows: [['s1', { description: 'Арендная плата за март 2026 по договору №14/А. НДС не облагается' }]] },
];

const baseById = new Map(BASE_PAYMENTS.map((payment) => [payment.id, payment]));
const used = new Set(leadingDays.flatMap(({ rows }) => rows.map(([id]) => id)));
export const OPERATIONS_PAYMENTS: Payment[] = [
  ...leadingDays.flatMap(({ date, rows }) => rows.map(([id, overrides]) => {
    const original = baseById.get(id);
    const counterparty = overrides.counterparty ?? original?.counterparty ?? '';
    const recipient = original?.recipient ?? counterparty;
    const operationName = original?.operationName ?? (overrides.isInvoice ? 'Счёт на оплату' : 'Операция по счёту');
    return withDate({
      inn: '', kpp: '', account: '', bik: '', bank: '', corrAccount: '',
      sum: 0, status: 'done', description: '', meta: '№6884, 13:40', avatarLabel: counterparty.slice(0, 1),
      ...original, sourceAccount: demoSource(id), ...overrides, id, counterparty, recipient,
      operationName: overrides.operationName ?? operationName,
    }, date);
  })),
  ...BASE_PAYMENTS.filter(({ id, status }) => !used.has(id) && status !== 'sign').map((payment) => {
    // Дополнительная демо-история предшествует операциям, показанным в макете.
    const date = fromIso(payment.date);
    return withDate({ ...payment, sourceAccount: demoSource(payment.id) }, toIso(new Date(date.getFullYear() - 1, date.getMonth(), date.getDate())));
  }),
];
