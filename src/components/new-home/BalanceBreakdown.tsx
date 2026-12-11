import { Avatar, Cell } from '@pluginwoman/t-ds';
import { useEffect, useId, useRef, useState } from 'react';
import russia from '../../assets/logos/Russia.svg';
import { formatRub } from '../../data';
import type { AvailableBalance } from './accountsData';
import './balance-breakdown.css';

export function BalanceBreakdown({ balance }: { balance: AvailableBalance }) {
  const [isOpen, setIsOpen] = useState(false);
  const anchor = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const summary = [
    { label: 'Всего на счетах', amount: balance.total },
    { label: 'Платежи в обработке', amount: balance.pending },
    { label: 'Блокировка ФНС', amount: balance.blocked, isBlocked: true },
  ];

  useEffect(() => {
    if (!isOpen) return;

    function handleOutsidePress(event: PointerEvent) {
      if (!anchor.current?.contains(event.target as Node)) setIsOpen(false);
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsOpen(false);
    }

    document.addEventListener('pointerdown', handleOutsidePress);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePress);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  return (
    <div className="balance-breakdown" ref={anchor}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') setIsOpen(false);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsOpen(false);
      }}>
      <button className="balance-breakdown__trigger hoverOpacity" type="button" aria-expanded={isOpen} aria-controls={panelId}
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') setIsOpen(true);
        }}
        onClick={(event) => {
          const isMouseClick = event.nativeEvent instanceof PointerEvent && event.nativeEvent.pointerType === 'mouse';
          setIsOpen((open) => isMouseClick || !open);
        }}>
        <span className="ts-500-l">{formatRub(balance.available)}</span>
        <span className="ts-400-s balance-breakdown__label">Доступный остаток</span>
      </button>
      <div className="balance-breakdown__popup" id={panelId} hidden={!isOpen}>
        <div className="balance-breakdown__panel" role="region" aria-label="Детализация остатка">
          {balance.accounts.map(({ name, suffix, cards, balance }) => (
            <Cell key={suffix} className="balance-breakdown__account hoverOpacity" title={name} titleClassName="ts-500-s" description={`**${suffix} ∙ ${cards}`}
              leftAccessory={<span aria-hidden="true"><Avatar size={24} shape="circle" imageUrl={russia} /></span>}
              rightAccessory={<span className="ts-500-s balance-breakdown__amount">{formatRub(balance)}</span>} />
          ))}
          <div className="balance-breakdown__summary">
            {summary.filter(({ amount }) => amount > 0).map(({ label, amount, isBlocked }) => (
              <Cell key={label} title={label} titleClassName="ts-400-s"
                rightAccessory={<span className={`ts-500-s balance-breakdown__amount${isBlocked ? ' balance-breakdown__amount--blocked' : ''}`}>
                  {formatRub(amount)}
                </span>} />
            ))}
          </div>
          <p className="ts-400-xs balance-breakdown__updated">Обновлено 3 минуты назад</p>
        </div>
      </div>
    </div>
  );
}
