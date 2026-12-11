import { Avatar, IconButton, TabsCarousel } from '@pluginwoman/t-ds';
import { Plus } from '@pluginwoman/t-ds/icons/24/Stroked';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import russia from '../../assets/logos/Russia.svg';
import more from '../../assets/home/more.svg';
import cardPurple from '../../assets/cards/purple.svg';
import cardTeal from '../../assets/cards/teal.svg';
import { formatRub, groupByDay } from '../../data';
import type { Payment } from '../../data';
import type { FilterState } from '../../smartQuery';
import { CommentModal } from '../CommentModal';
import { PaymentDrawer } from '../PaymentDrawer';
import { PaymentHistory } from '../PaymentHistory';
import { SignList } from '../SignList';
import type { HomeAccount } from './accountsData';
import { OperationsFilters } from './OperationsFilters';
import { ACCOUNT_OPTIONS } from './operationsData';
import { OPERATIONS_TODAY } from './operationFromTransfer';
import { TransferCodeModal } from './TransferOverlays';
import './accounts-operations.css';

const cards = [
  { label: 'Карта для бизнеса', suffix: '3486', image: cardPurple },
  { label: 'Виртуальная карта', suffix: '8945', image: cardTeal },
];

function AccountsSummary({ accounts }: { accounts: readonly HomeAccount[] }) {
  return (
    <section aria-label="Счета и карты">
      <TabsCarousel size="2xl" className="accounts-operations__tabs" hasAction actionLabel="Добавить" actionIcon={<Plus />}
        tabs={[
          { label: 'Счета', content: (
            <div className="accounts-operations__cards">
              {accounts.map(({ name, suffix, balance }) => (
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

export function AccountsOperations({ accounts, payments, initialTab = 0, initialFilters = {}, comments, history, onSaveComments, onRemoveHistoryItem, onSigned }: {
  accounts: readonly HomeAccount[];
  payments: Payment[];
  initialTab?: number;
  initialFilters?: FilterState;
  comments: Record<string, string>;
  history: string[];
  onSaveComments: (payments: Payment[], value: string) => void;
  onRemoveHistoryItem: (value: string) => void;
  onSigned: (ids: string[]) => void;
}) {
  const [tab, setTab] = useState(initialTab);
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState(initialFilters);
  const [signFilters, setSignFilters] = useState<FilterState>({});
  const [filterTab, setFilterTab] = useState<number>();
  const [isCompactView, setIsCompactView] = useState(false);
  const [isSelecting, setIsSelecting] = useState(false);
  const [isSelectingSign, setIsSelectingSign] = useState(false);
  const [paymentId, setPaymentId] = useState<string>();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [commentTargets, setCommentTargets] = useState<Payment[]>([]);
  const [signRequest, setSignRequest] = useState<Payment[]>([]);
  const [lastSignedId, setLastSignedId] = useState<string>();
  const drawerTrigger = useRef<HTMLElement | null>(null);
  const signTrigger = useRef<HTMLElement | null>(null);
  const returnToTopAfterSigning = useRef(false);

  const { days, signDays, signCount } = useMemo(() => {
    const toSign = payments.filter(({ status }) => status === 'sign');
    return { days: groupByDay(payments, OPERATIONS_TODAY), signDays: groupByDay(toSign, OPERATIONS_TODAY), signCount: toSign.length };
  }, [payments]);
  const hasPaymentsToSign = signCount > 0;

  useLayoutEffect(() => {
    if (hasPaymentsToSign || !returnToTopAfterSigning.current) return;
    returnToTopAfterSigning.current = false;
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [hasPaymentsToSign]);

  const payment = payments.find(({ id }) => id === paymentId);
  const isCommentOpen = commentTargets.length > 0;
  const commentInitial = new Set(commentTargets.map(({ id }) => comments[id] ?? ''));

  function openPayment(next: Payment) {
    drawerTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setPaymentId(next.id);
    setIsDrawerOpen(true);
  }

  function saveComment(value: string) {
    onSaveComments(commentTargets, value);
    setCommentTargets([]);
  }

  function requestSign(paymentsToSign: Payment[]) {
    signTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setSignRequest(paymentsToSign);
  }

  function closeSign() {
    setSignRequest([]);
    signTrigger.current?.focus({ preventScroll: true });
  }

  function confirmSign() {
    const allowed = new Set(payments.filter(({ status }) => status === 'sign').map(({ id }) => id));
    const confirmed = signRequest.filter(({ id }) => allowed.has(id));
    closeSign();
    if (confirmed.length === 0) return;
    const ids = confirmed.map(({ id }) => id);
    onSigned(ids);
    setLastSignedId(ids[0]);
    setIsDrawerOpen(false);
    if (confirmed.length === signCount) {
      returnToTopAfterSigning.current = true;
      setTab(0);
      setIsSelectingSign(false);
    }
  }

  const single = signRequest.length === 1 ? signRequest[0] : undefined;
  const signAmount = signRequest.reduce((total, { sum }) => total + Math.abs(sum), 0);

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
      <AccountsSummary accounts={accounts} />
      <section aria-label="Операции">
        <TabsCarousel key={hasPaymentsToSign ? 'with-signing' : 'history-only'} size="2xl" className="accounts-operations__tabs"
          selectedIndex={hasPaymentsToSign ? tab : 0} onTabChange={(next) => {
          setTab(next);
          setIsSelecting(false);
          setIsSelectingSign(false);
        }} tabs={[
          { label: 'Все операции', content: (
            <PaymentHistory {...rowProps} layout="accounts" days={days} query={query} onQueryChange={setQuery}
              filters={filters} onFiltersChange={setFilters} onOpenFilters={() => setFilterTab(0)}
              onBulkComment={setCommentTargets} isSelecting={isSelecting} onSelectingChange={setIsSelecting} />
          ) },
          ...(hasPaymentsToSign ? [{ label: 'На подпись', badge: signCount, content: (
            <SignList {...rowProps} days={signDays} compactFilters showCommentTags={false} filters={signFilters} onFiltersChange={setSignFilters}
              accountOptions={ACCOUNT_OPTIONS} onOpenFilters={() => setFilterTab(1)} onSign={requestSign}
              successMessage={lastSignedId} isSelecting={isSelectingSign} onSelectingChange={setIsSelectingSign} />
          ) }] : []),
        ]} />
      </section>

      {filterTab !== undefined && <OperationsFilters initial={filterTab ? signFilters : filters} isSigning={filterTab === 1}
        isSelecting={filterTab ? isSelectingSign : isSelecting} onSelectingChange={filterTab ? setIsSelectingSign : setIsSelecting}
        isCompact={isCompactView} onViewChange={setIsCompactView} onClose={() => setFilterTab(undefined)}
        onApply={(next) => { (filterTab ? setSignFilters : setFilters)(next); setFilterTab(undefined); }} />}

      <PaymentDrawer payment={payment} comment={payment ? comments[payment.id] : undefined} isOpen={isDrawerOpen}
        account={accounts.find(({ suffix }) => suffix === payment?.sourceAccount)}
        onClose={() => {
          if (isCommentOpen || signRequest.length) return;
          setIsDrawerOpen(false);
          drawerTrigger.current?.focus({ preventScroll: true });
        }} onCommentClick={() => payment && setCommentTargets([payment])} onSign={(next) => requestSign([next])} />
      <CommentModal isOpen={isCommentOpen} initialValue={commentInitial.size === 1 ? [...commentInitial][0] : ''}
        title={commentTargets.length > 1 ? `Комментарий к ${commentTargets.length} платежам` : undefined}
        history={history} onRemoveFromHistory={onRemoveHistoryItem}
        onClose={() => setCommentTargets([])} onSave={saveComment} />
      {signRequest.length > 0 && <TransferCodeModal
        summary={single
          ? { kind: 'single', amount: signAmount, recipient: single.recipient, inn: single.inn, account: single.account,
            bank: { bik: single.bik, name: single.bank } }
          : { kind: 'batch', amount: signAmount, count: signRequest.length }}
        onClose={closeSign} onConfirm={confirmSign} />}
    </div>
  );
}
