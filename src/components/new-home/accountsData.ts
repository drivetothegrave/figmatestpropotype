import type { Payment } from '../../data';

export const homeAccounts = [
  { name: 'Расчётный', suffix: '2324', cards: '1 карта', balance: 3_783_785 },
  { name: 'Операционный', suffix: '8923', cards: '2 карты', balance: 21_901_889 },
] as const;

export type HomeAccount = Omit<typeof homeAccounts[number], 'balance'> & { balance: number };

export function getAvailableBalance(payments: readonly Payment[], blocked: number, debit?: { accountSuffix: string; amount: number }) {
  const accounts: readonly HomeAccount[] = debit
    ? homeAccounts.map((account) => account.suffix === debit.accountSuffix
      ? { ...account, balance: account.balance - debit.amount } : account)
    : homeAccounts;
  const total = accounts.reduce((sum, account) => sum + account.balance, 0);
  const pending = payments.reduce((sum, payment) =>
    payment.status === 'progress' && payment.sum < 0 && !payment.currency ? sum - payment.sum : sum, 0);
  return { accounts, total, pending, blocked, available: Math.max(0, total - pending - blocked) };
}

export type AvailableBalance = ReturnType<typeof getAvailableBalance>;
