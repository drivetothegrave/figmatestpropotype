import React from 'react';
import { Button, Cell, Checkbox, Chip, IconButton } from '@pluginwoman/t-ds';
import {
  ArrowDownUnderline,
  ArrowReturnRight,
  BubbleListShort,
  CalendarAcsArrowRotationRight,
  Printer,
  Share,
} from '@pluginwoman/t-ds/icons';
import { Filters } from '@pluginwoman/t-ds/icons/20/Stroked';
import { Payment, PaymentDay, formatRub, inRub } from '../data';
import { filterDays } from '../suggest';
import {
  FilterState,
  QueryToken,
  completions,
  extraFilters,
  filterMatches,
  mergeFilters,
  parseQuery,
  periodOptions,
  removeToken,
  toFilterState,
} from '../smartQuery';
import { PaymentRow, QuickAction } from './PaymentRow';
import { SearchWithSuggest } from './SearchWithSuggest';
import { CompactSearch } from './CompactSearch';
import { PaymentTableRow } from './PaymentTableRow';
import { SelectionBar } from './SelectionBar';
import { ViewToggle } from './ViewToggle';
import { ChipChevron } from './ChipChevron';

const DIRECTIONS: { value?: 'in' | 'out'; label: string }[] = [
  { label: 'Все операции' },
  { value: 'in', label: 'Входящие' },
  { value: 'out', label: 'Исходящие' },
];

/** Быстрые действия строки истории — общие для главной и «Операций» */
export function historyQuickActions(
  payment: Payment,
  comment: string | undefined,
  onComment: (payment: Payment) => void,
): QuickAction[] {
  return [
    {
      tooltip: 'Комментарий',
      label: comment ? 'Изменить комментарий' : 'Оставить комментарий',
      icon: <BubbleListShort />,
      onClick: () => onComment(payment),
    },
    { tooltip: 'Скачать', label: 'Скачать', icon: <ArrowDownUnderline /> },
    { tooltip: 'Распечатать', label: 'Распечатать', icon: <Printer /> },
    { tooltip: 'Поделиться', label: 'Поделиться', icon: <Share /> },
    { tooltip: 'Запланировать', label: 'Запланировать', icon: <CalendarAcsArrowRotationRight /> },
    { tooltip: 'Повторить', label: 'Повторить', icon: <ArrowReturnRight /> },
  ];
}

interface PaymentHistoryProps {
  days: PaymentDay[];
  comments: Record<string, string>;
  /** Свободный текст поиска — управляется снаружи, чтобы главная могла открыть «Операции» с запросом */
  query: string;
  onQueryChange: (query: string) => void;
  /** Фильтры в чипах: направление, период и дополнительные (сумма, контрагент, статус, валюта) */
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
  selectedId?: string;
  onSelect: (payment: Payment) => void;
  onComment: (payment: Payment) => void;
  /** Комментарий сразу нескольким выделенным операциям */
  onBulkComment: (payments: Payment[]) => void;
  /** Вид списка общий для вкладок «Операций» */
  isCompactView: boolean;
  onViewChange: (isCompact: boolean) => void;
  /**
   * «combined» — полный таймлайн на главной (макет «Совмещённый таймлайн»):
   * направление и период переезжают в чип «Фильтры», дни подгружаются кнопкой «Показать ещё».
   */
  layout?: 'default' | 'combined' | 'accounts';
  today?: string;
  onOpenFilters?: () => void;
  showTotals?: boolean;
  isSelecting?: boolean;
  onSelectingChange?: (value: boolean) => void;
  /** Над списком: инсайд-нотификация, рекомендация */
  beforeList?: React.ReactNode;
  /** Чипы-задачи (на подпись, ВЭД) — рядом с «Выбрать» */
  extraChips?: React.ReactNode;
}

/** Сколько дней показываем сразу и догружаем кнопкой в полном таймлайне на главной */
const DAYS_PAGE = 4;

/** Итоги дня: поступления и списания */
export const DayTotals: React.FC<{ payments: Payment[] }> = ({ payments: all }) => {
  const payments = inRub(all);
  const income = payments.filter((p) => p.sum > 0).reduce((acc, p) => acc + p.sum, 0);
  const expense = payments.filter((p) => p.sum < 0).reduce((acc, p) => acc + Math.abs(p.sum), 0);
  return (
    <span className="day-totals ts-500-s">
      {income > 0 && <span className="day-totals__income">+ {formatRub(income)}</span>}
      {expense > 0 && <span>– {formatRub(expense)}</span>}
    </span>
  );
};

export const PaymentHistory: React.FC<PaymentHistoryProps> = ({
  days,
  comments,
  query,
  onQueryChange,
  filters,
  onFiltersChange,
  selectedId,
  onSelect,
  onComment,
  onBulkComment,
  isCompactView,
  onViewChange,
  layout = 'default',
  beforeList,
  extraChips,
  today,
  onOpenFilters,
  showTotals = true,
  isSelecting: controlledSelecting,
  onSelectingChange,
}) => {
  const isCombined = layout === 'combined';
  const isAccounts = layout === 'accounts';
  const [ownSelecting, setOwnSelecting] = React.useState(false);
  const isSelecting = controlledSelecting ?? ownSelecting;
  const setIsSelecting = onSelectingChange ?? setOwnSelecting;
  const [checked, setChecked] = React.useState<Set<string>>(new Set());
  React.useEffect(() => {
    if (!isSelecting) setChecked(new Set());
  }, [isSelecting]);

  // Подсказки в поиске — только из комментариев, которые есть у операций
  const commentTexts = Object.values(comments);
  // Запрос разбирается на фильтры: «входящие за май от 50 тыс» и т. п.
  const counterparties = days.flatMap((day) => day.payments.map((p) => p.counterparty));
  // Набранное в поле сразу отражается в чипах; по Enter распознанное «переезжает» в чипы
  const parsed = parseQuery(query, counterparties, today);
  const effective = isAccounts ? filters : mergeFilters(filters, toFilterState(parsed));
  const visibleDays = filterDays<PaymentDay, Payment>(days, (payment) =>
    filterMatches(payment, comments[payment.id], effective, isAccounts ? query : parsed.text),
  );

  // Полный таймлайн на главной показывает дни порциями; новый запрос — снова с первой порции
  const [shownDays, setShownDays] = React.useState(DAYS_PAGE);
  React.useEffect(() => setShownDays(DAYS_PAGE), [query, filters]);
  const pageDays = isCombined ? visibleDays.slice(0, shownDays) : visibleDays;
  const hasMore = pageDays.length < visibleDays.length;

  /** Убрать из поля распознанные фрагменты нужных видов — фильтр теперь задаёт чип */
  const stripTyped = (kinds: QueryToken['kind'][]) =>
    parsed.tokens.filter((t) => kinds.includes(t.kind)).reduce((q, t) => removeToken(q, t), query);

  // Полный таймлайн: в поле — черновик запроса, в список он попадает только после применения
  const [draft, setDraft] = React.useState(query);
  React.useEffect(() => setDraft(query), [query]);
  const applyDraft = (text: string) => {
    const next = parseQuery(text.trim(), counterparties, today);
    const typed = toFilterState(next);
    onFiltersChange(mergeFilters(typed.currency ? { ...filters, rublesOnly: undefined } : filters, typed));
    onQueryChange(next.text);
    setDraft(next.text);
  };
  const changeDraft = (text: string) => {
    setDraft(text);
    // Поле очистили — сбрасываем и применённый текст, иначе список останется отфильтрованным
    if (!text.trim() && query) onQueryChange('');
  };

  const commit = () => {
    onFiltersChange(effective);
    onQueryChange(parsed.text);
  };

  const setDirection = (direction?: 'in' | 'out') => {
    onFiltersChange({ ...filters, direction });
    if (!isAccounts) onQueryChange(stripTyped(['direction']));
  };

  const setPeriod = (period?: FilterState['period']) => {
    onFiltersChange({ ...filters, period });
    if (!isAccounts) onQueryChange(stripTyped(['period']));
  };

  const clearExtra = () => {
    onFiltersChange({ direction: filters.direction, period: filters.period });
    onQueryChange(stripTyped(['amount', 'status', 'currency', 'counterparty']));
  };

  const extra = extraFilters(effective);
  // В полном таймлайне все фильтры живут в одном чипе «Фильтры».
  // Чип показывает только применённое (по Enter или из меню), а не то, что ещё набирается в поле
  const activeFilters = [
    DIRECTIONS.find((d) => d.value && d.value === filters.direction)?.label,
    filters.period?.label,
    ...extraFilters(filters),
  ].filter(Boolean) as string[];
  const clearAll = () => {
    onFiltersChange({});
    onQueryChange(stripTyped(['direction', 'period', 'amount', 'status', 'currency', 'counterparty']));
  };

  /** Активный фильтр в выпадашке: стрелку заменяет белый крестик, как у кнопки фильтров */
  const clearable = (chip: React.ReactNode, isActive: boolean, onClear: () => void, label: string) =>
    isActive ? (
      <span className="chip-clearable">
        {chip}
        <button type="button" className="chip-clearable__clear" aria-label={`Сбросить: ${label}`} onClick={onClear}>
          <span className="chip__cross" aria-hidden="true" />
        </button>
      </span>
    ) : (
      chip
    );
  const directionLabel = DIRECTIONS.find((d) => d.value === effective.direction)?.label ?? 'Все операции';
  const visible = visibleDays.flatMap((day) => day.payments);
  const selected = visible.filter((p) => checked.has(p.id));

  const setMany = (ids: string[], value: boolean) =>
    setChecked((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => (value ? next.add(id) : next.delete(id)));
      return next;
    });

  const stopSelecting = () => {
    setIsSelecting(false);
    setChecked(new Set());
  };

  const checkbox = (payment: Payment) =>
    isSelecting ? (
      <Checkbox
        isChecked={checked.has(payment.id)}
        onChange={(value) => setMany([payment.id], value)}
        label={`Выбрать операцию ${payment.counterparty}`}
      />
    ) : undefined;

  return (
    <div className={['history-card', isSelecting && selected.length > 0 ? 'history-card--with-bar' : ''].join(' ')}>
      <div className="history-card__filters">
        {isAccounts ? (
          <IconButton icon={<Filters />} ariaLabel={extra.length ? `Фильтры · ${extra.length}` : 'Фильтры'}
            variant={extra.length ? 'primary' : 'secondary'} size="xs" className="filters-button" onClick={onOpenFilters} />
        ) : isCombined ? (
          // «Фильтры» откроют отдельный дровер (будет в макете); активные — счётчик и крестик сброса
          <span title={activeFilters.join(' · ') || undefined}>
            {activeFilters.length > 0 ? (
              <Chip
                variant="action"
                isSelected
                leftAccessory="icon"
                leftIcon={<Filters />}
                onClose={clearAll}
                className="filters-chip"
              >
                Фильтры · {activeFilters.length}
              </Chip>
            ) : (
              <Chip variant="tab" leftAccessory="icon" leftIcon={<Filters />} className="filters-chip">
                Фильтры
              </Chip>
            )}
          </span>
        ) : extra.length > 0 ? (
          // Фильтры без своего чипа — счётчик в кнопке фильтров, крестик сбрасывает
          <span title={extra.join(' · ')}>
            <Chip
              variant="action"
              isSelected
              leftAccessory="icon"
              leftIcon={<Filters />}
              onClose={clearExtra}
              className="filters-chip"
            >
              {extra.length}
            </Chip>
          </span>
        ) : (
          <IconButton icon={<Filters />} ariaLabel="Фильтры" variant="secondary" size="xs" className="filters-button" />
        )}
        {isCombined ? (
          // Как в компактном таймлайне: итог, варианты запроса и превью операций в выпадашке;
          // список меняется только когда запрос применили — Enter или «Все результаты»
          <CompactSearch
            payments={days.flatMap((day) => day.payments).filter((p) => filterMatches(p, comments[p.id], filters, ''))}
            comments={comments}
            query={draft}
            onQueryChange={changeDraft}
            onOpenPayment={onSelect}
            onShowAll={applyDraft}
          />
        ) : !isAccounts && (
          <SearchWithSuggest
            value={query}
            onChange={onQueryChange}
            onSubmit={commit}
            suggestions={commentTexts}
            completions={query.trim() ? completions(query, parsed, counterparties) : []}
          />
        )}
        {!isCombined && (
          <>
            {clearable(
              <Chip
                variant="dropdown"
                className="chip-chevron"
                isSelected={Boolean(effective.direction)}
                value={directionLabel}
                popupContent={DIRECTIONS.map((d) => (
                  <Cell key={d.label} title={d.label} verticalPadding="2x" onClick={() => setDirection(d.value)} />
                ))}
              >
                {directionLabel}
                <ChipChevron />
              </Chip>,
              Boolean(effective.direction),
              () => setDirection(undefined),
              directionLabel,
            )}
            {clearable(
            <Chip
              variant="dropdown"
              className="chip-chevron"
              isSelected={Boolean(effective.period)}
              value={effective.period?.label ?? 'За всё время'}
                popupContent={[{ label: 'За всё время' }, ...periodOptions(today)].map((p) => (
                <Cell
                  key={p.label}
                  title={p.label}
                  verticalPadding="2x"
                  onClick={() => setPeriod('from' in p ? (p as FilterState['period']) : undefined)}
                />
              ))}
            >
              {effective.period?.label ?? 'За всё время'}
              <ChipChevron />
            </Chip>,
              Boolean(effective.period),
              () => setPeriod(undefined),
              effective.period?.label ?? '',
            )}
          </>
        )}
        {isAccounts && (
          <CompactSearch payments={days.flatMap((day) => day.payments)} comments={comments} query={draft}
            onQueryChange={changeDraft} onOpenPayment={onSelect} onShowAll={applyDraft} filters={filters} today={today} />
        )}
        {extraChips}
        {!isAccounts && <>
          <Chip variant="chip" isSelected={isSelecting} isDisabled={visible.length === 0}
            onClick={() => (isSelecting ? stopSelecting() : setIsSelecting(true))}>
            {isSelecting ? 'Отменить' : 'Выбрать'}
          </Chip>
          <ViewToggle isCompact={isCompactView} onChange={onViewChange} />
        </>}
      </div>

      {beforeList && <div className="history-card__before-list">{beforeList}</div>}

      {pageDays.map((day) => {
        const dayIds = day.payments.map((p) => p.id);
        const dayChecked = dayIds.filter((id) => checked.has(id)).length;
        return (
          <section key={day.title} className={['history-day', isCompactView ? 'history-day--table' : ''].join(' ')}>
            <div className="history-day__header">
              {isSelecting && (
                <Checkbox
                  isChecked={dayChecked === dayIds.length}
                  isIndeterminate={dayChecked > 0 && dayChecked < dayIds.length}
                  onChange={(value) => setMany(dayIds, value)}
                  label={`Выбрать все операции за ${day.title}`}
                />
              )}
              <h3 className="ts-600-xl history-day__title">{day.title}</h3>
              {showTotals && <DayTotals payments={day.payments} />}
            </div>
            {day.payments.map((payment) => {
              const common = {
                payment,
                comment: comments[payment.id],
                isSelected: payment.id === selectedId || checked.has(payment.id),
                leading: checkbox(payment),
                quickActions: historyQuickActions(payment, comments[payment.id], onComment),
                // В режиме выделения клик по строке отмечает её, иначе — открывает детали
                onSelect: () => (isSelecting ? setMany([payment.id], !checked.has(payment.id)) : onSelect(payment)),
                onTagClick: isAccounts ? (comment: string) => { onQueryChange(comment); setDraft(comment); } : onQueryChange,
                showBankBadge: isAccounts,
                executedColor: isAccounts ? 'var(--primitive-success)' : undefined,
              };
              return isCompactView ? (
                <PaymentTableRow key={payment.id} {...common} />
              ) : (
                <PaymentRow key={payment.id} {...common} />
              );
            })}
          </section>
        );
      })}

      {isSelecting && selected.length > 0 && (
        <SelectionBar selected={selected} onComment={() => onBulkComment(selected)} onClear={stopSelecting} />
      )}

      {visibleDays.length === 0 && <p className="ts-400-m history-card__empty">Ничего не нашлось</p>}

      {isCombined && hasMore && (
        <div className="history-card__more">
          <Button variant="secondary" size="s" onClick={() => setShownDays((n) => n + DAYS_PAGE)}>
            Показать ещё
          </Button>
        </div>
      )}
      {isCombined && !hasMore && visibleDays.length > 0 && (
        <div className="timeline-end">
          <p className="ts-400-s timeline-end__text">
            Это — конец истории.
            <br />
            Других событий не было.
          </p>
        </div>
      )}
    </div>
  );
};
