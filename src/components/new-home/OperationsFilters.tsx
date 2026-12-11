import { Button, Cell, Chip, Drawer, DrawerFooter, DrawerHeader, Input } from '@pluginwoman/t-ds';
import { useState } from 'react';
import { STATUS_LABEL, formatRub } from '../../data';
import type { PaymentStatus } from '../../data';
import type { FilterState } from '../../smartQuery';
import { ACCOUNT_OPTIONS } from './operationsData';

const currencyOptions = [
  { label: 'Все валюты', value: 'all' },
  { label: 'Рубли', value: 'rub' },
  { label: 'Валютные', value: 'foreign' },
] as const;

const statuses = Object.entries(STATUS_LABEL) as [PaymentStatus, string][];

interface OperationsFiltersProps {
  initial: FilterState;
  isSigning: boolean;
  isSelecting: boolean;
  isCompact: boolean;
  onClose: () => void;
  onApply: (filters: FilterState) => void;
  onSelectingChange: (value: boolean) => void;
  onViewChange: (value: boolean) => void;
}

export function OperationsFilters({ initial, isSigning, isSelecting, isCompact, onClose, onApply, onSelectingChange, onViewChange }: OperationsFiltersProps) {
  const [filters, setFilters] = useState(initial);
  const [minimum, setMinimum] = useState(initial.amount?.min ?? null);
  const [maximum, setMaximum] = useState(initial.amount?.max ?? null);
  const invalidRange = minimum !== null && maximum !== null && minimum > maximum;

  function apply() {
    const amountLabel = [minimum !== null && `от ${formatRub(minimum)}`, maximum !== null && `до ${formatRub(maximum)}`].filter(Boolean).join(' ');
    const amount = amountLabel ? { min: minimum ?? undefined, max: maximum ?? undefined, label: amountLabel } : undefined;
    onApply(isSigning ? filters : { ...filters, amount });
  }

  return (
    <Drawer isOpen className="operations-filter-drawer" onClose={onClose} header={<DrawerHeader title="Фильтры" onClose={onClose} />}
      footer={<DrawerFooter layout="1-button" primaryAction={{ label: 'Применить', isSelected: true, isDisabled: invalidRange, onClick: apply }} />}>
      <div className="operations-filter-drawer__content">
        <div className="operations-filter-drawer__group">
          <h3 className="ts-600-m">Счёт</h3>
          <div className="operations-filter-drawer__options">
            {[{ label: 'Все счета', value: '' }, ...ACCOUNT_OPTIONS].map((account) => (
              <Chip key={account.value} isSelected={(filters.account?.value ?? '') === account.value}
                onClick={() => setFilters({ ...filters, account: account.value ? account : undefined })}>{account.label}</Chip>
            ))}
          </div>
        </div>
        {!isSigning && <>
          <div className="operations-filter-drawer__group">
            <h3 className="ts-600-m">Сумма</h3>
            <div className="operations-filter-drawer__amount">
              <Input label="От" placeholder="0 ₽" format="currency" value={minimum} onValueChange={setMinimum} />
              <Input label="До" placeholder="0 ₽" format="currency" value={maximum} onValueChange={setMaximum}
                isError={invalidRange} errorMessage={invalidRange ? 'Укажите сумму не меньше нижней границы' : undefined} />
            </div>
          </div>
          <div className="operations-filter-drawer__group">
            <h3 className="ts-600-m">Статус</h3>
            <div className="operations-filter-drawer__options">
              <Chip isSelected={!filters.status} onClick={() => setFilters({ ...filters, status: undefined })}>Все статусы</Chip>
              {statuses.map(([value, label]) => <Chip key={value} isSelected={filters.status?.value === value}
                onClick={() => setFilters({ ...filters, status: { value, label } })}>{label}</Chip>)}
            </div>
          </div>
          <div className="operations-filter-drawer__group">
            <h3 className="ts-600-m">Валюта</h3>
            <div className="operations-filter-drawer__options">
              {currencyOptions.map(({ label, value }) => <Chip key={value} isSelected={(filters.currency ? 'foreign' : filters.rublesOnly ? 'rub' : 'all') === value}
                onClick={() => setFilters({ ...filters, currency: value === 'foreign' ? { label } : undefined, rublesOnly: value === 'rub' })}>{label}</Chip>)}
            </div>
          </div>
          {filters.counterparty && <Cell title={filters.counterparty.label} subtitle="Контрагент"
            rightAccessory={<Button variant="transparent" size="xs" isHugWidth onClick={() => setFilters({ ...filters, counterparty: undefined })}>Сбросить</Button>} />}
        </>}
        <Button variant="secondary" size="xs" isHugWidth onClick={() => { setFilters({}); setMinimum(null); setMaximum(null); }}>Сбросить фильтры</Button>
        <div className="operations-filter-drawer__group operations-filter-drawer__view">
          <h3 className="ts-600-m">Вид списка</h3>
          <div className="operations-filter-drawer__options">
            <Chip isSelected={!isCompact} onClick={() => onViewChange(false)}>Подробный</Chip>
            <Chip isSelected={isCompact} onClick={() => onViewChange(true)}>Компактный</Chip>
          </div>
          <Button variant="secondary" size="xs" isHugWidth onClick={() => { onSelectingChange(!isSelecting); onClose(); }}>
            {isSelecting ? 'Отменить выбор' : isSigning ? 'Выбрать платежи' : 'Выбрать операции'}
          </Button>
        </div>
      </div>
    </Drawer>
  );
}
