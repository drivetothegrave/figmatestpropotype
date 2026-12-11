import { Avatar, Button, Cell, ContextMenu, Drawer, IconButton, Modal } from '@pluginwoman/t-ds';
import { useRef, useState } from 'react';
import payRequisites from '../../assets/home/pay-requisites.svg';
import payPhoto from '../../assets/home/pay-photo.svg';
import paySbp from '../../assets/home/pay-sbp.svg';
import payTransfer from '../../assets/home/pay-transfer.svg';
import payAll from '../../assets/home/pay-all.svg';
import bankLogo from '../../assets/home/pay-bank.svg';
import codeClose from '../../assets/home/pay-code-close.svg';
import successClose from '../../assets/home/pay-success-close.svg';
import drawerClose from '../../assets/home/pay-drawer-close.svg';
import signIcon from '../../assets/home/pay-sign.svg';
import scheduleIcon from '../../assets/home/pay-schedule.svg';
import repeatIcon from '../../assets/home/pay-repeat.svg';
import editIcon from '../../assets/home/pay-edit.svg';
import deleteIcon from '../../assets/home/pay-delete.svg';
import russiaLogo from '../../assets/logos/Russia.svg';
import { formatRub, paymentsWord } from '../../data';
import { debitAccounts, groupedDigits } from './TransferForm';
import type { Transfer } from './TransferForm';

export type TransferRecord = Transfer & { id: string; number: number; date: Date };

const methods: readonly { title: string; description?: string; icon: string; action?: 'requisites' | 'all' }[] = [
  { title: 'По реквизитам', description: 'Компании, физлицу или в бюджет', icon: payRequisites, action: 'requisites' },
  { title: 'По фото или документу', icon: payPhoto },
  { title: 'По номеру телефона', description: 'Через систему быстрых платежей', icon: paySbp },
  { title: 'Между своими счетами', description: 'В Точке или других банков', icon: payTransfer },
  { title: 'Все платежи', icon: payAll, action: 'all' },
];

export function PayMenu({ onSelect, onOpenPayments }: { onSelect: () => void; onOpenPayments: () => void }) {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const actions = { requisites: onSelect, all: onOpenPayments };
  function close() {
    setOpen(false);
  }
  return (
    <div ref={container} onKeyDown={(event) => {
      if (event.key === 'Escape' && open) {
        close();
        container.current?.querySelector('button')?.focus();
      }
    }}>
      <ContextMenu className="transfer-menu" isOpen={open} onClose={close}
        trigger={<Button size="xs" variant="secondary" isHugWidth className={open ? 'transfer-menu__trigger transfer-menu__active' : 'transfer-menu__trigger'}
          onClick={() => setOpen(!open)}>Заплатить</Button>}
        items={methods.map(({ title, description, icon, action }) => ({
          key: title,
          icon: <img src={icon} alt="" />,
          label: <span className="transfer-menu__label ts-500-s">{title}{description && <span className="ts-400-s">{description}</span>}</span>,
          isDisabled: !action,
          onClick: action ? actions[action] : undefined,
        }))}
      />
    </div>
  );
}

const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
const timeFormat = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' });
const details = (record: TransferRecord) => [
  { label: 'ИНН', value: record.inn && groupedDigits(record.inn) },
  { label: 'КПП', value: record.kpp },
  { label: 'Номер счёта', value: record.account && groupedDigits(record.account) },
  { label: 'БИК', value: record.bank?.bik?.match(/.{1,3}/g)?.join(' ') },
  { label: 'Наименование банка', value: record.bank?.name },
  { label: 'Корсчёт', value: record.corrAccount && groupedDigits(record.corrAccount) },
];
const draftActions = [
  { label: 'Запланировать', icon: scheduleIcon }, { label: 'Повторить', icon: repeatIcon },
  { label: 'Редактировать', icon: editIcon }, { label: 'Удалить', icon: deleteIcon },
];

export function TransferDrawer({ record, isOpen, isPaid, onClose, onSign }: {
  record?: TransferRecord;
  isOpen: boolean;
  isPaid: boolean;
  onClose: () => void;
  onSign: (trigger: HTMLButtonElement) => void;
}) {
  const source = record?.source ?? debitAccounts[0];
  const requisites = record ? details(record).filter(({ value }) => value) : [];
  return (
    <Drawer isOpen={isOpen} onClose={onClose} className={isOpen ? 'transfer-drawer' : 'transfer-drawer transfer-drawer--closing'} header={record && (
      <div className="transfer-drawer__header">
        <div className="transfer-drawer__meta ts-400-s new-home__muted">
          <time dateTime={record.date.toISOString()}>{dateFormat.format(record.date).replace(/\sг\.$/u, '')}, {timeFormat.format(record.date)}</time>
          <span aria-hidden="true">∙</span>
          <span className="transfer-drawer__status ts-500-s">{isPaid ? 'Отправлен' : 'На подпись'}</span>
        </div>
        <IconButton size="xs" variant="transparent" ariaLabel="Закрыть детали" icon={<img src={drawerClose} alt="" />} onClick={onClose} />
      </div>
    )}>
      {record && <div className="transfer-drawer__body">
        <div className="transfer-drawer__title">
          <h2 className="ts-600-4xl">– {formatRub(record.amount)}</h2>
          <p className="ts-500-m">Платёж по реквизитам №{record.number}</p>
        </div>
        {!isPaid && <div className="transfer-drawer__actions">
          <button type="button" className="transfer-drawer__sign" onClick={(event) => onSign(event.currentTarget)}>
            <img src={signIcon} alt="" />
            <span className="ts-500-xs">Подписать</span>
          </button>
          {draftActions.map(({ label, icon }) => <div key={label}>
            <img src={icon} alt="" />
            <span className="ts-500-xs">{label}</span>
          </div>)}
        </div>}
        <div className="transfer-drawer__description">
          <Cell title={record.purpose} subtitle="Назначение платежа" titleClassName="ts-400-m" />
          <Cell title={record.recipient} subtitle="Получатель" titleClassName="ts-400-m" />
          {requisites.length > 0 && (
            <div className="transfer-drawer__details">
              {requisites.map(({ label, value }) => <Cell key={label} title={value} subtitle={label} titleClassName="ts-400-m" />)}
            </div>
          )}
        </div>
        <div className="transfer-drawer__account">
          <h3 className="ts-600-xl">Со счёта</h3>
          <Cell title={source.balance} description={source.title} verticalPadding="2x"
            leftAccessory={<Avatar size={32} imageUrl={russiaLogo} label="Рублёвый счёт" shape="circle" />} />
        </div>
      </div>}
    </Drawer>
  );
}

const codeLength = 5;

type TransferCodeSummary = {
  amount: number;
  commission?: number;
} & (
  | { kind: 'single'; recipient: string; inn?: string; account?: string; bank?: { bik: string; name: string } }
  | { kind: 'batch'; count: number }
);

export function TransferCodeModal({ summary, onClose, onConfirm }: {
  summary: TransferCodeSummary;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const [code, setCode] = useState('');
  const [attempt, setAttempt] = useState(1);
  const inputRef = useRef<HTMLInputElement>(null);
  const submitted = useRef(false);

  function changeCode(value: string) {
    const next = value.replace(/\D/g, '').slice(0, codeLength);
    setCode(next);
    if (next.length === codeLength && !submitted.current) {
      submitted.current = true;
      onConfirm();
    }
  }

  return (
    <Modal isOpen onClose={onClose} className="transfer-code" header={<div className="transfer-code__header">
      <IconButton size="xs" variant="transparent" ariaLabel="Закрыть подтверждение" icon={<img src={codeClose} alt="" />} onClick={onClose} />
    </div>}>
      <div className="transfer-code__body">
        <h2 id="transfer-code-title" className="ts-500-xl">Введите код №{attempt}</h2>
        <p className="ts-400-s new-home__muted">Мы отправили пятизначный код<br />в пуш-уведомлении или смс</p>
        <label className="transfer-code__field">
          <input ref={inputRef} autoFocus aria-labelledby="transfer-code-title" aria-describedby="transfer-code-hint" type="text" inputMode="numeric"
            autoComplete="off" value={code} onChange={(event) => changeCode(event.target.value)} />
          <span className="transfer-code__digits ts-500-3xl" aria-hidden="true">
            {Array.from({ length: codeLength }, (_, index) => <span key={index}>{code[index] ?? '—'}</span>)}
          </span>
        </label>
        <p id="transfer-code-hint" className="transfer-code__hint">В прототипе подойдут любые пять цифр</p>
        <div className="transfer-code__summary">
          <Cell title={formatRub(summary.amount)}
            description={summary.commission ? `Комиссия — ${formatRub(summary.commission)}` : 'Без комиссии'} />
          {summary.kind === 'batch' ? (
            <Cell title={paymentsWord(summary.count)} />
          ) : (
            <>
              <Cell title={summary.recipient} description={summary.inn && groupedDigits(summary.inn)} />
              {summary.account && <Cell title={groupedDigits(summary.account)} description={summary.bank?.name}
                rightAccessory={summary.bank?.bik.replace(/\s/g, '') === '044525104' ? <img src={bankLogo} alt="" /> : undefined} />}
            </>
          )}
        </div>
        <p className="transfer-code__resend ts-400-s new-home__muted">Не приходит код? <button type="button" className="ts-500-s" onClick={() => {
          setCode('');
          setAttempt((value) => value + 1);
          inputRef.current?.focus();
        }}>Отправьте ещё один</button></p>
      </div>
    </Modal>
  );
}

export function TransferNotice({ isPaid, onClose, onDetails }: {
  isPaid: boolean;
  onClose: () => void;
  onDetails: () => void;
}) {
  return (
    <div className={isPaid ? 'transfer-notice animate-slide-right-in' : 'transfer-notice'}>
      {isPaid ? (
        <div className="transfer-notice__details" role="status">
          <span className="ts-500-m">Платёж отправлен!</span>
          <span className="ts-400-s">Нажмите, чтобы увидеть детали</span>
        </div>
      ) : (
        <button type="button" className="transfer-notice__details" aria-label="Посмотреть детали платежа" onClick={onDetails}>
          <span role="status" className="ts-500-m">Платёж сохранён на подпись</span>
          <span className="ts-400-s">Нажмите, чтобы увидеть детали</span>
        </button>
      )}
      <IconButton size="xs" variant="transparent" ariaLabel="Закрыть уведомление" icon={<img src={successClose} alt="" />} onClick={onClose} />
    </div>
  );
}
