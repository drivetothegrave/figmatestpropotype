import { Avatar, Button, Cell, Drawer, IconButton } from '@pluginwoman/t-ds';
import { useState } from 'react';
import type { ReactNode } from 'react';
import closeIcon from '../../assets/home/collection-close.svg';
import fnsAvatar from '../../assets/home/collection-fns.svg';
import payIcon from '../../assets/home/collection-pay.svg';
import pdfIcon from '../../assets/home/collection-pdf.svg';
import russia from '../../assets/logos/Russia.svg';
import { formatRub } from '../../data';
import type { HomeAccount } from './accountsData';
import { collectionOrder } from './taxBlockRequest';
import './collection-order.css';

const amount = formatRub(collectionOrder.amount);
const orderStatus = (isPaid: boolean) => isPaid ? 'Погашено' : 'Требует погашения';
const statusColor = (isPaid: boolean) => isPaid ? 'var(--primitive-success)' : 'var(--primitive-error)';

export function CollectionOrderRow({ isPaid, onOpen }: {
  isPaid: boolean;
  onOpen: (trigger: HTMLElement) => void;
}) {
  return (
    <button type="button" className="payment-chat__card" onClick={(event) => onOpen(event.currentTarget)}>
      <span className="payment-chat__card-column">
        <span className="ts-600-m">{amount}</span>
        <span className="ts-500-xs" style={{ color: statusColor(isPaid) }}>{orderStatus(isPaid)}</span>
      </span>
      <span className="payment-chat__card-column">
        <span className="ts-500-m">Инкассовое поручение</span>
        <span className="ts-400-s new-home__muted">{collectionOrder.decision}</span>
        <span className="ts-400-xs new-home__muted">{collectionOrder.receivedAt}</span>
      </span>
      <img src={fnsAvatar} alt="" />
    </button>
  );
}

function DetailsCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="collection-order__details-card">
      <h3 className="ts-600-xl">{title}</h3>
      {children}
    </section>
  );
}

function AmountRow({ label, value }: { label: string; value: number }) {
  return <Cell title={label} titleClassName="ts-400-m" rightAccessory={<span className="ts-400-m">{formatRub(value)}</span>} />;
}

export function CollectionOrderDrawer({ isOpen, isPaid, account, onClose, onPay }: {
  isOpen: boolean;
  isPaid: boolean;
  account: HomeAccount;
  onClose: () => void;
  onPay: (trigger: HTMLButtonElement) => void;
}) {
  const [showHistory, setShowHistory] = useState(false);

  return (
    <Drawer isOpen={isOpen} onClose={onClose} className={isOpen ? 'transfer-drawer collection-order' : 'transfer-drawer transfer-drawer--closing collection-order'}
      header={<div className="transfer-drawer__header">
        <div className="transfer-drawer__meta ts-400-s new-home__muted">
          <span>{collectionOrder.issuedAt}</span>
          <span aria-hidden="true">∙</span>
          <span className="ts-500-s" style={{ color: statusColor(isPaid) }}>{orderStatus(isPaid)}</span>
        </div>
        <IconButton size="xs" variant="transparent" ariaLabel="Закрыть детали поручения" icon={<img src={closeIcon} alt="" />} onClick={onClose} />
      </div>}>
      <div className="transfer-drawer__body">
        <div className="transfer-drawer__title">
          <p className="ts-600-4xl">{amount}</p>
          <h2 className="ts-500-m">{collectionOrder.title}</h2>
        </div>
        {!isPaid && (
          <button type="button" className="collection-order__pay hoverOpacity" onClick={(event) => onPay(event.currentTarget)}>
            <span className="collection-order__pay-icon"><img src={payIcon} alt="" /></span>
            <span className="ts-500-xs">Погасить</span>
          </button>
        )}
        <div className="transfer-drawer__description">
          <p className="ts-400-m">ФНС направила в Точку поручение списать {amount} в счёт налоговой задолженности.</p>
          <Cell title={collectionOrder.issuer} subtitle="От кого" titleClassName="ts-400-m" />
        </div>
        <div className="collection-order__details">
          <DetailsCard title="Детализация поручения">
            <AmountRow label="Оплачено ранее" value={isPaid ? collectionOrder.amount : 0} />
            <AmountRow label="Осталось оплатить" value={isPaid ? 0 : collectionOrder.amount} />
            <Button type="button" size="xs" variant="secondary" className="collection-order__history" aria-expanded={showHistory}
              onClick={() => setShowHistory(!showHistory)}>Как менялась сумма долга?</Button>
            {showHistory && (
              <div className="collection-order__history-list">
                <AmountRow label="Сумма по решению о взыскании" value={collectionOrder.amount} />
                {isPaid && <AmountRow label="Погашение поручения" value={-collectionOrder.amount} />}
              </div>
            )}
          </DetailsCard>
          <DetailsCard title="Счёт">
            <Cell title={formatRub(account.balance)} description={`${account.name}, **${account.suffix}`}
              leftAccessory={<Avatar size={32} imageUrl={russia} shape="circle" />} />
          </DetailsCard>
          <DetailsCard title="Документы">
            <Cell title="Инкассовое поручение" description={collectionOrder.document}
              leftAccessory={<span className="collection-order__document"><img src={pdfIcon} alt="" /></span>} />
          </DetailsCard>
        </div>
      </div>
    </Drawer>
  );
}
