import { Button, IconButton } from '@pluginwoman/t-ds';
import { useEffect } from 'react';
import closeChat from '../../assets/home/close-chat.svg';
import paymentReady from '../../assets/home/payment-ready.svg';
import { dayMonth, formatPaymentAmount, formatRub, STATUS_LABEL } from '../../data';
import type { Payment } from '../../data';
import type { FilterState } from '../../smartQuery';
import { AssistantComposer } from '../AssistantComposer';
import { PaymentBankAvatar } from '../PaymentBankAvatar';
import { balanceQuestion, pendingPaymentsLabel } from './balanceRequest';
import { CollectionOrderRow } from './CollectionOrder';
import { taxBlockDetailsLabel } from './taxBlockRequest';
import { paymentRequestLabel } from './paymentRequest';
import type { TransferRecord } from './TransferOverlays';
import './payment-chat.css';

export interface PaymentChatTurn {
  id: number;
  question?: string;
  title?: string;
  reply?: string;
  detail?: string;
  showPendingPayments?: boolean;
  showTaxBlockDetails?: boolean;
  showCollectionOrder?: boolean;
  showExampleRequests?: boolean;
  incomingPayment?: Payment;
  incomingFilters?: FilterState;
  incomingListLabel?: string;
  suggestions?: string[];
  relatedOperations?: Payment[];
  draft?: TransferRecord;
}

const paymentDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' });
const paymentTime = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' });
const exampleRequests = [balanceQuestion, paymentRequestLabel];

function ChatOperationCard({ payment, onOpen }: {
  payment: Payment;
  onOpen: (payment: Payment, trigger: HTMLButtonElement) => void;
}) {
  const meta = payment.meta.includes(', ')
    ? payment.meta.replace(', ', `, ${dayMonth(payment.date)}, `)
    : `${dayMonth(payment.date)}, ${payment.meta}`;
  return (
    <button type="button" className="payment-chat__card"
      aria-label={`Открыть операцию: ${payment.counterparty}, ${formatPaymentAmount(payment)}`}
      onClick={(event) => onOpen(payment, event.currentTarget)}>
      <span className={`payment-chat__card-column${payment.sum > 0 ? ' payment-chat__card-income' : ''}`}>
        <span className="ts-600-m">{formatPaymentAmount(payment)}</span>
        <span className="ts-500-xs">{STATUS_LABEL[payment.status]}</span>
      </span>
      <span className="payment-chat__card-column">
        <span className="ts-500-m">{payment.counterparty}</span>
        <span className="ts-400-s new-home__muted">{payment.description}</span>
        <span className="ts-400-xs new-home__muted">{meta}</span>
      </span>
      <PaymentBankAvatar payment={payment} />
    </button>
  );
}

function ExampleRequests({ onSend }: { onSend: (text: string) => void }) {
  return (
    <div className="payment-chat__reply payment-chat__examples">
      <p className="ts-400-m">Выберите задание для ассистента:</p>
      {exampleRequests.map((request) => (
        <Button key={request} size="xs" variant="white" isHugWidth className="payment-chat__suggestion"
          onClick={() => onSend(request)}>{request}</Button>
      ))}
    </div>
  );
}

export function PaymentChat({ turns, isThinking, onSend, onClose, onOpenPayment, onOpenOperation, paidIds, onShowPendingPayments, onShowIncoming,
  isCollectionOrderPaid, onOpenCollectionOrder }: {
  turns: PaymentChatTurn[];
  isThinking: boolean;
  onSend: (text: string) => void;
  onClose: () => void;
  onOpenPayment: (draft: TransferRecord, trigger: HTMLButtonElement) => void;
  onOpenOperation: (payment: Payment, trigger: HTMLButtonElement) => void;
  paidIds: ReadonlySet<string>;
  onShowPendingPayments: () => void;
  onShowIncoming: (filters: FilterState) => void;
  isCollectionOrderPaid: boolean;
  onOpenCollectionOrder: (trigger: HTMLElement) => void;
}) {
  useEffect(() => {
    const page = document.scrollingElement;
    if (page) page.scrollTo({ top: page.scrollHeight });
  }, [turns]);

  return (
    <section className="payment-chat" aria-label="Чат с ассистентом">
      <header className="payment-chat__heading">
        <IconButton variant="transparent" size="xs" className="hoverOpacity" ariaLabel="Вернуться на главную" icon={<img src={closeChat} alt="" />} onClick={onClose} />
      </header>
      <div className="payment-chat__messages" role="log" aria-label="Переписка">
        {turns.map(({ id, question, reply, detail, draft, incomingPayment, incomingFilters, incomingListLabel,
          showPendingPayments, showTaxBlockDetails, showCollectionOrder, showExampleRequests, suggestions, relatedOperations }) => (
          <div key={id} className="payment-chat__turn">
            {question && <p className="payment-chat__question ts-400-m">{question}</p>}
            {showExampleRequests && <ExampleRequests onSend={onSend} />}
            {reply && <div className="payment-chat__reply">
              <p className="ts-400-m">{reply}</p>
              {detail && <p className="ts-400-m">{detail}</p>}
              {showCollectionOrder && <CollectionOrderRow isPaid={isCollectionOrderPaid} onOpen={onOpenCollectionOrder} />}
              {incomingPayment && <ChatOperationCard payment={incomingPayment} onOpen={onOpenOperation} />}
              {relatedOperations?.map((payment) => (
                <ChatOperationCard key={payment.id} payment={payment} onOpen={onOpenOperation} />
              ))}
              {suggestions && (
                <div className="payment-chat__suggestions">
                  {suggestions.map((request) => (
                    <Button key={request} size="xs" variant="white" isHugWidth className="payment-chat__suggestion"
                      onClick={() => onSend(request)}>{request}</Button>
                  ))}
                </div>
              )}
              {incomingFilters && <Button size="xs" variant="white" isHugWidth className="payment-chat__suggestion"
                onClick={() => onShowIncoming(incomingFilters)}>{incomingListLabel}</Button>}
              {(showPendingPayments || showTaxBlockDetails) && (
                <div className="payment-chat__suggestions">
                  {showPendingPayments && <Button size="xs" variant="white" isHugWidth className="payment-chat__suggestion"
                    onClick={onShowPendingPayments}>{pendingPaymentsLabel}</Button>}
                  {showTaxBlockDetails && <Button size="xs" variant="white" isHugWidth className="payment-chat__suggestion"
                    onClick={() => onSend(taxBlockDetailsLabel)}>{taxBlockDetailsLabel}</Button>}
                </div>
              )}
              {draft && (
                <button type="button" className="payment-chat__card" aria-label={`Открыть платёж № ${draft.number}`} onClick={(event) => {
                  onOpenPayment(draft, event.currentTarget);
                }}>
                  <span className="payment-chat__card-column">
                    <span className="ts-600-m">– {formatRub(draft.amount)}</span>
                    <span className="payment-chat__status-text ts-500-xs">{paidIds.has(draft.id) ? 'Отправлен' : 'На подпись'}</span>
                  </span>
                  <span className="payment-chat__card-column">
                    <span className="ts-500-m">{draft.recipient}</span>
                    <span className="ts-400-s new-home__muted">{draft.purpose}</span>
                    <span className="ts-400-xs new-home__muted">№{draft.number}, {paymentDate.format(draft.date)}, {paymentTime.format(draft.date)}</span>
                  </span>
                  <img src={paymentReady} alt="" />
                </button>
              )}
            </div>}
          </div>
        ))}
        {isThinking && <p className="ts-400-s new-home__muted">Думаю...</p>}
      </div>
      <div className="payment-chat__composer"><AssistantComposer onSend={onSend} autoFocus isSendDisabled={isThinking} /></div>
    </section>
  );
}
