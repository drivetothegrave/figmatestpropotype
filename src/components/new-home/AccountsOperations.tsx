import { Alert, Avatar, IconButton, TabsCarousel } from '@pluginwoman/t-ds';
import { Plus } from '@pluginwoman/t-ds/icons/24/Stroked';
import { useEffect, useMemo, useRef, useState } from 'react';
import russia from '../../assets/logos/Russia.svg';
import more from '../../assets/home/more.svg';
import cardPurple from '../../assets/cards/purple.svg';
import cardTeal from '../../assets/cards/teal.svg';
import { DEFAULT_COMMENTS, HISTORY_COMMENTS, formatRub, groupByDay, paymentsWord } from '../../data';
import type { Payment } from '../../data';
import { COMMENTS_KEY, DEFAULT_HISTORY, HISTORY_KEY, SIGNED_KEY, load, save } from '../../operationStorage';
import type { FilterState } from '../../smartQuery';
import { CommentModal } from '../CommentModal';
import { PaymentDrawer } from '../PaymentDrawer';
import { PaymentHistory } from '../PaymentHistory';
import { SignConfirmModal } from '../SignConfirmModal';
import { SignList } from '../SignList';
import { homeAccounts } from './accountsData';
import { OperationsFilters } from './OperationsFilters';
import { ACCOUNT_OPTIONS, OPERATIONS_PAYMENTS } from './operationsData';
import { OPERATIONS_TODAY } from './operationFromTransfer';
import './accounts-operations.css';

const cards = [
  { label: 'Карта для бизнеса', suffix: '3486', image: cardPurple },
  { label: 'Виртуальная карта', suffix: '8945', image: cardTeal },
];

function AccountsSummary() {
  return (
    <section aria-label="Счета и карты">
      <TabsCarousel size="2xl" className="accounts-operations__tabs" hasAction actionLabel="Добавить" actionIcon={<Plus />}
        tabs={[
          { label: 'Счета', content: (
            <div className="accounts-operations__cards">
              {homeAccounts.map(({ name, suffix, balance }) => (
                <article key={suffix} className="accounts-operations__card">
                  <div className="accounts-operations__card-header">
                    <span aria-hidden="true"><Avatar size={24} shape="circle" imageUrl={russia} /></span>
                    <span className="ts-400-s">{name}, <span className="new-home__muted">**{suffix}</span></span>
                    <IconButton variant="transparent" size="xs" ariaLabel={`Действия со счётом «${name}»`} icon={<img src={more} alt="" />} />
                  </div>
                  <p className="ts-500-xl">{formatRub(balance)}</p>
                </article>
              ))}
            </div>
          ) },
          { label: 'Карты', content: (
            <div className="accounts-operations__cards">
              {cards.map(({ label, suffix, image }) => (
                <article key={suffix} className="accounts-operations__card accounts-operations__card--bank">
                  <img src={image} alt="" />
                  <div><p className="ts-500-s">{label}</p><p className="ts-400-s new-home__muted">**{suffix}</p></div>
                </article>
              ))}
            </div>
          ) },
        ]} />
    </section>
  );
}

export function AccountsOperations({ transfers, initialTab = 0, onSigned }: {
  transfers: Payment[];
  initialTab?: number;
  onSigned: (ids: string[]) => void;
}) {
  const [comments, setComments] = useState(() => load(COMMENTS_KEY, { ...HISTORY_COMMENTS, ...DEFAULT_COMMENTS }));
  const [history, setHistory] = useState(() => load(HISTORY_KEY, DEFAULT_HISTORY));
  const [signedIds, setSignedIds] = useState<string[]>(() => load(SIGNED_KEY, []));
  const [tab, setTab] = useState(initialTab);
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<FilterState>({});
  const [signFilters, setSignFilters] = useState<FilterState>({});
  const [filterTab, setFilterTab] = useState<number>();
  const [isCompactView, setIsCompactView] = useState(false);
  const [isSelecting, setIsSelecting] = useState(false);
  const [isSelectingSign, setIsSelectingSign] = useState(false);
  const [paymentId, setPaymentId] = useState<string>();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [commentTargets, setCommentTargets] = useState<Payment[]>([]);
  const [signRequest, setSignRequest] = useState<Payment[]>([]);
  const [success, setSuccess] = useState<{ message: string }>();
  const drawerTrigger = useRef<HTMLElement | null>(null);

  const { payments, days, signDays, signCount } = useMemo(() => {
    const signed = new Set(signedIds);
    const all = [...transfers, ...OPERATIONS_PAYMENTS].map((payment) =>
      payment.status === 'sign' && signed.has(payment.id) ? { ...payment, status: 'progress' as const } : payment);
    const toSign = all.filter(({ status }) => status === 'sign');
    return { payments: all, days: groupByDay(all, OPERATIONS_TODAY), signDays: groupByDay(toSign, OPERATIONS_TODAY), signCount: toSign.length };
  }, [transfers, signedIds]);

  const payment = payments.find(({ id }) => id === paymentId);
  const isCommentOpen = commentTargets.length > 0;
  const commentInitial = new Set(commentTargets.map(({ id }) => comments[id] ?? ''));

  useEffect(() => save(COMMENTS_KEY, comments), [comments]);
  useEffect(() => save(HISTORY_KEY, history), [history]);
  useEffect(() => save(SIGNED_KEY, signedIds), [signedIds]);

  function openPayment(next: Payment) {
    drawerTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setPaymentId(next.id);
    setIsDrawerOpen(true);
  }

  function saveComment(value: string) {
    setComments((current) => {
      const next = { ...current };
      for (const { id } of commentTargets) {
        if (value) next[id] = value;
        else delete next[id];
      }
      return next;
    });
    if (value) setHistory((current) => [value, ...current.filter((item) => item !== value)]);
    setCommentTargets([]);
  }

  function confirmSign() {
    const allowed = new Set(payments.filter(({ status }) => status === 'sign').map(({ id }) => id));
    const confirmed = signRequest.filter(({ id }) => allowed.has(id));
    if (confirmed.length === 0) return;
    const ids = confirmed.map(({ id }) => id);
    setSignedIds((current) => [...new Set([...current, ...ids])]);
    onSigned(ids);
    const total = formatRub(confirmed.reduce((sum, { sum: amount }) => sum + Math.abs(amount), 0));
    setSuccess({ message: confirmed.length === 1 ? `Платёж на ${total} подписан` : `Подписано ${paymentsWord(confirmed.length)} на ${total}` });
    setSignRequest([]);
  }

  const rowProps = {
    comments,
    selectedId: isDrawerOpen ? paymentId : undefined,
    onSelect: openPayment,
    onComment: (target: Payment) => setCommentTargets([target]),
    isCompactView,
    onViewChange: setIsCompactView,
    today: OPERATIONS_TODAY,
    showTotals: false,
  };

  return (
    <div className="accounts-operations" aria-label="Счета и операции">
      <AccountsSummary />
      <section aria-label="Операции">
        <TabsCarousel size="2xl" className="accounts-operations__tabs" selectedIndex={tab} onTabChange={(next) => {
          setTab(next);
          setIsSelecting(false);
          setIsSelectingSign(false);
        }} tabs={[
          { label: 'Все операции', content: (
            <PaymentHistory {...rowProps} layout="accounts" days={days} query={query} onQueryChange={setQuery}
              filters={filters} onFiltersChange={setFilters} onOpenFilters={() => setFilterTab(0)}
              onBulkComment={setCommentTargets} isSelecting={isSelecting} onSelectingChange={setIsSelecting} />
          ) },
          { label: 'На подпись', badge: signCount || undefined, content: (
            <SignList {...rowProps} days={signDays} compactFilters filters={signFilters} onFiltersChange={setSignFilters}
              accountOptions={ACCOUNT_OPTIONS} onOpenFilters={() => setFilterTab(1)} onSign={setSignRequest}
              successMessage={success?.message} isSelecting={isSelectingSign} onSelectingChange={setIsSelectingSign} />
          ) },
        ]} />
      </section>

      {filterTab !== undefined && <OperationsFilters initial={filterTab ? signFilters : filters} isSigning={filterTab === 1}
        isSelecting={filterTab ? isSelectingSign : isSelecting} onSelectingChange={filterTab ? setIsSelectingSign : setIsSelecting}
        isCompact={isCompactView} onViewChange={setIsCompactView} onClose={() => setFilterTab(undefined)}
        onApply={(next) => { (filterTab ? setSignFilters : setFilters)(next); setFilterTab(undefined); }} />}

      <PaymentDrawer payment={payment} comment={payment ? comments[payment.id] : undefined} isOpen={isDrawerOpen}
        onClose={() => {
          if (isCommentOpen || signRequest.length) return;
          setIsDrawerOpen(false);
          drawerTrigger.current?.focus({ preventScroll: true });
        }} onCommentClick={() => payment && setCommentTargets([payment])} onSign={(next) => setSignRequest([next])} />
      <CommentModal isOpen={isCommentOpen} initialValue={commentInitial.size === 1 ? [...commentInitial][0] : ''}
        title={commentTargets.length > 1 ? `Комментарий к ${commentTargets.length} платежам` : undefined}
        history={history} onRemoveFromHistory={(item) => setHistory((current) => current.filter((value) => value !== item))}
        onClose={() => setCommentTargets([])} onSave={saveComment} />
      <SignConfirmModal isOpen={signRequest.length > 0} payments={signRequest} comments={comments}
        onClose={() => setSignRequest([])} onConfirm={confirmSign} />
      {success && <Alert key={signedIds.length} type="success" onHide={() => setSuccess(undefined)}>{success.message}</Alert>}
    </div>
  );
}
