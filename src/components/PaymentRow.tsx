import React from 'react';
import { bankLogoOf } from '../bankLogos';
import { Avatar, IconButton, Tag } from '@pluginwoman/t-ds';
import { Payment, STATUS_COLOR, STATUS_LABEL, formatPaymentAmount } from '../data';
import { PaymentBankAvatar } from './PaymentBankAvatar';

export interface QuickAction {
  /** Короткая подпись в тултипе */
  tooltip: string;
  /** Полное название для скринридеров */
  label: string;
  icon: React.ReactNode;
  onClick?: () => void;
}

/** Быстрые действия — появляются поверх правой части строки при наведении/фокусе */
export const QuickActionsBar: React.FC<{ actions: QuickAction[] }> = ({ actions }) => (
  <div className="payment-row__actions" onClick={(e) => e.stopPropagation()}>
    {actions.map((action) => (
      <span key={action.tooltip} className="quick-action">
        <IconButton icon={action.icon} ariaLabel={action.label} variant="transparent" size="l" onClick={action.onClick} />
        <span className="quick-action__tooltip ts-400-s" aria-hidden="true">
          {action.tooltip}
        </span>
      </span>
    ))}
  </div>
);

interface PaymentRowProps {
  payment: Payment;
  comment?: string;
  isSelected: boolean;
  /** Показывать статус под суммой (в списке на подпись он одинаковый — скрываем) */
  hasStatus?: boolean;
  /** Элемент слева от суммы — например, чекбокс выбора */
  leading?: React.ReactNode;
  quickActions: QuickAction[];
  onSelect: () => void;
  /** Клик по тегу комментария — отфильтровать список по нему */
  onTagClick?: (comment: string) => void;
  /** Компактная строка без номера и времени (главная, компактный вид) */
  isCompact?: boolean;
  /** Мелкая строка виджета «История» в редизайне: текст 14px, аватар 24px */
  isSmall?: boolean;
  showBankBadge?: boolean;
  executedColor?: string;
}

export const PaymentRow: React.FC<PaymentRowProps> = ({
  payment,
  comment,
  isSelected,
  hasStatus = true,
  leading,
  quickActions,
  onSelect,
  onTagClick,
  isCompact = false,
  isSmall = false,
  showBankBadge = false,
  executedColor,
}) => (
  <div
    role="button"
    tabIndex={0}
    className={[
      'payment-row',
      isSelected ? 'is-selected' : '',
      isCompact ? 'payment-row--compact' : '',
      isSmall ? 'payment-row--small' : '',
    ]
      .filter(Boolean)
      .join(' ')}
    onClick={onSelect}
    onKeyDown={(e) => {
      if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        onSelect();
      }
    }}
  >
    {leading && (
      <div className="payment-row__leading" onClick={(e) => e.stopPropagation()}>
        {leading}
      </div>
    )}

    <div className="payment-row__sum">
      <span
        className={`${isSmall ? 'ts-600-s' : 'ts-600-m'} payment-row__amount`}
        style={{ color: payment.sum > 0 ? 'var(--primitive-success)' : undefined }}
      >
        {formatPaymentAmount(payment)}
      </span>
      {hasStatus && (
        <span className="ts-500-xs" style={{ color: (payment.status === 'done' && executedColor) || STATUS_COLOR[payment.status] }}>
          {STATUS_LABEL[payment.status]}
        </span>
      )}
    </div>

    <div className="payment-row__data">
      <span className={isSmall ? 'ts-500-s' : 'ts-500-m'}>{payment.counterparty}</span>
      <span className="ts-400-s payment-row__secondary">{payment.description}</span>
      {comment &&
        (onTagClick ? (
          <button
            type="button"
            className="payment-row__tag hoverOpacity"
            title="Показать платежи с этим комментарием"
            onClick={(e) => {
              e.stopPropagation();
              onTagClick(comment);
            }}
          >
            <Tag shape="square" size="m" className="comment-tag comment-tag--list">
              {comment}
            </Tag>
          </button>
        ) : (
          <Tag shape="square" size="m" className="comment-tag comment-tag--list">
            {comment}
          </Tag>
        ))}
      {!isCompact && <span className="ts-400-xs payment-row__secondary">{payment.meta}</span>}
    </div>

    {showBankBadge ? <PaymentBankAvatar payment={payment} /> : (
      <Avatar size={isSmall ? 24 : 32} shape="circle" imageUrl={bankLogoOf(payment.counterparty)} label={payment.avatarLabel} />
    )}

    <QuickActionsBar actions={quickActions} />
  </div>
);
