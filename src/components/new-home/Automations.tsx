import { Button, Drawer, DrawerHeader, LinearProgress, Switch, Tag } from '@pluginwoman/t-ds';
import { Plus } from '@pluginwoman/t-ds/icons/24/Stroked';
import { useRef, useState } from 'react';
import { formatRub } from '../../data';
import { automationTitle } from './automationRequest';
import type { AutomationConditions, AutomationRule } from './automationRequest';
import './automations.css';

function AutomationSummary({ rule, enabled }: { rule: AutomationConditions; enabled?: boolean }) {
  return (
    <>
      <span className="automation-card__row">
        <span className="ts-500-s">{automationTitle(rule)}</span>
        <span className={`automation-card__status ts-500-xxs${enabled ? ' automation-card__status--active' : ''}`}>
          {enabled === undefined ? 'Черновик' : enabled ? 'Включено' : 'Приостановлено'}
        </span>
      </span>
      <span className="ts-400-s">{rule.recipient} · До {formatRub(rule.paymentLimit)} включительно</span>
      <span className="automation-card__row ts-400-s">
        <span>Лимит на платежи в месяц</span>
        <span className="ts-500-s">{formatRub(rule.monthlyLimit)}</span>
      </span>
    </>
  );
}

export function AutomationCard({ rule, enabled, onOpen, showActivity = false }: {
  rule: AutomationConditions;
  enabled?: boolean;
  onOpen?: (trigger: HTMLButtonElement) => void;
  showActivity?: boolean;
}) {
  return (
    <div className={`automation-card${onOpen ? ' automation-card--interactive' : ''}`}>
      {onOpen && <button type="button" className="automation-card__open" aria-label={`Открыть правило «${automationTitle(rule)}»`}
        onClick={(event) => onOpen(event.currentTarget)} />}
      <AutomationSummary rule={rule} enabled={enabled} />
      {enabled !== undefined && <LinearProgress value={100} progressColor="var(--primitive-success)"
        trackColor="var(--translucent-primitives-neutral-1)" ariaLabel={`Доступный лимит на месяц, ${formatRub(rule.monthlyLimit)}`} />}
      {showActivity && <p className="ts-400-xs new-home__muted">Срабатываний пока не было</p>}
    </div>
  );
}

export function Automations({ rules, onCreate, onToggle }: {
  rules: AutomationRule[];
  onCreate: () => void;
  onToggle: (id: number, enabled: boolean) => void;
}) {
  const [selectedId, setSelectedId] = useState<number>();
  const [isOpen, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const selectedRule = rules.find(({ id }) => id === selectedId);

  function closeDetails() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  return (
    <section className="automations">
      <header className="automations__heading">
        <h1 className="ts-600-4xl">Автоматизации</h1>
        <Button size="s" variant="primary" isHugWidth leftAccessory={<Plus width={24} height={24} fill="currentColor" />} onClick={onCreate}>
          Добавить автоматизацию
        </Button>
      </header>
      <div className="automations__list">
        {rules.map((rule) => <AutomationCard key={rule.id} rule={rule} enabled={rule.enabled} showActivity onOpen={(button) => {
          trigger.current = button;
          setSelectedId(rule.id);
          setOpen(true);
        }} />)}
      </div>
      {selectedRule && (
        <Drawer isOpen={isOpen} onClose={closeDetails} header={<DrawerHeader title={automationTitle(selectedRule)} onClose={closeDetails} />}>
          <div className="automations__details">
            <div className="automation-card__row">
              <Tag size="m" className="automations__drawer-status">{selectedRule.enabled ? 'Включено' : 'Приостановлено'}</Tag>
              <Switch label={`Автооплата для ${selectedRule.recipient}`} isSelected={selectedRule.enabled}
                onChange={(enabled) => onToggle(selectedRule.id, enabled)} />
            </div>
            <dl className="automations__conditions">
              <div><dt>Получатель</dt><dd>{selectedRule.recipient}</dd></div>
              <div><dt>За что платить</dt><dd>{selectedRule.purpose}</dd></div>
              <div><dt>На один платёж</dt><dd>До {formatRub(selectedRule.paymentLimit)} включительно</dd></div>
              <div><dt>Лимит на месяц</dt><dd>{formatRub(selectedRule.monthlyLimit)}</dd></div>
            </dl>
            <p className="ts-400-s">{selectedRule.enabled
              ? 'Платежи по сохранённым реквизитам пройдут автоматически в пределах лимитов. Остальные останутся на подпись.'
              : 'Автооплата приостановлена. Новые платежи по этому правилу нужно подписывать вручную.'}</p>
          </div>
        </Drawer>
      )}
    </section>
  );
}
