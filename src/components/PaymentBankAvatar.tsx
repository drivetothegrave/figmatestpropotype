import { Avatar } from '@pluginwoman/t-ds';
import { bankLogoOf } from '../bankLogos';
import type { Payment } from '../data';
import sbp from '../assets/operations/sbp.svg';
import raiffeisenMask from '../assets/operations/raiffeisen-mask.svg';

export function PaymentBankAvatar({ payment, small = false }: { payment: Payment; small?: boolean }) {
  const isPhoneTransfer = payment.operationName === 'Перевод по номеру телефона' && !!payment.bankLogo;
  const invoiceTone = payment.isInvoice ? payment.status : undefined;

  if (invoiceTone && payment.bankLogo) {
    return <span className={`operations-bank operations-bank--${invoiceTone}${small ? ' operations-bank--small' : ''}`} aria-hidden="true"><img src={payment.bankLogo} alt="" /></span>;
  }

  if (isPhoneTransfer && !small) {
    return (
      <span className="operations-bank operations-bank--sbp" aria-hidden="true" style={{ maskImage: `url("${raiffeisenMask}")` }}>
        <img src={payment.bankLogo} alt="" />
        <span><img src={sbp} alt="" /></span>
      </span>
    );
  }

  if (payment.bankLogo && !small) return <img className="operations-bank" src={payment.bankLogo} alt="" />;

  return <Avatar size={small ? 24 : 32} shape="circle" imageUrl={payment.bankLogo ?? bankLogoOf(payment.counterparty)} label={payment.avatarLabel} />;
}
