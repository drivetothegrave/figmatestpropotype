import { withDate } from '../../data';
import type { Payment } from '../../data';
import { homeAccounts } from './accountsData';
import type { TransferRecord } from './TransferOverlays';

export const OPERATIONS_TODAY = '2026-04-02';

export function operationFromTransfer(record: TransferRecord, status: Payment['status']): Payment {
  const account = homeAccounts.find(({ name }) => record.source?.title.startsWith(name)) ?? homeAccounts[0];
  return withDate({
    id: record.id,
    sum: -record.amount,
    status,
    sourceAccount: account.suffix,
    counterparty: record.recipient,
    description: record.purpose,
    meta: `№${record.number}, ${record.date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}`,
    avatarLabel: record.recipient.slice(0, 1),
    operationName: `Платёж по реквизитам №${record.number}`,
    recipient: record.recipient,
    inn: record.inn ?? '',
    kpp: record.kpp ?? '',
    account: record.account ?? '',
    bik: record.bank?.bik ?? '',
    bank: record.bank?.name ?? '',
    corrAccount: record.corrAccount ?? '',
    createdBy: 'Колесников В.С.',
  }, OPERATIONS_TODAY);
}
