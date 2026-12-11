import { Button, IconButton } from '@pluginwoman/t-ds';
import { useEffect, useRef } from 'react';
import closeChat from '../../assets/home/close-chat.svg';
import paymentReady from '../../assets/home/payment-ready.svg';
import { formatRub } from '../../data';
import { AssistantComposer } from '../AssistantComposer';
import { paymentExample } from './paymentRequest';
import type { TransferRecord } from './TransferOverlays';
import './payment-chat.css';

export interface PaymentChatTurn {
  id: number;
  question: string;
  reply?: string;
  draft?: TransferRecord;
}

const paymentDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' });
const paymentTime = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' });

export function PaymentChat({ turns, isThinking, onSend, onClose, onOpenPayment, paidIds }: {
  turns: PaymentChatTurn[];
  isThinking: boolean;
  onSend: (text: string) => void;
  onClose: () => void;
  onOpenPayment: (draft: TransferRecord, trigger: HTMLButtonElement) => void;
  paidIds: ReadonlySet<string>;
}) {
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'nearest' });
  }, [turns]);

  return (
    <section className="payment-chat" aria-label="Чат с ассистентом">
      <header className="payment-chat__heading">
        <IconButton variant="transparent" size="xs" ariaLabel="Вернуться на главную" icon={<img src={closeChat} alt="" />} onClick={onClose} />
      </header>
      <div className="payment-chat__messages" role="log" aria-label="Переписка">
        {turns.length === 0 && (
          <div className="payment-chat__reply">
            <p className="ts-400-m">Я могу подготовить платёж на подпись. Напишите, кому, сколько и за что нужно заплатить.</p>
            <Button size="xs" variant="secondary" isHugWidth onClick={() => onSend(paymentExample)}>Попробовать на примере</Button>
          </div>
        )}
        {turns.map(({ id, question, reply, draft }) => (
          <div key={id} className="payment-chat__turn">
            <p className="payment-chat__question ts-400-m">{question}</p>
            {reply && <div className="payment-chat__reply">
              <p className="ts-400-m">{reply}</p>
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
        <div ref={bottom} />
      </div>
      <div className="payment-chat__composer"><AssistantComposer onSend={onSend} autoFocus isSendDisabled={isThinking} /></div>
    </section>
  );
}
