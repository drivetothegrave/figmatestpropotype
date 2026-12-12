import { Badge, Button, Cell, Drawer, DrawerHeader, IconButton, Widget } from '@pluginwoman/t-ds';
import { ArrowsRotationRight } from '@pluginwoman/t-ds/icons/32/Stroked';
import { lazy, Suspense, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import accounts from '../../assets/home/accounts.svg';
import addWidget from '../../assets/home/add-widget.svg';
import avatar from '../../assets/home/avatar.svg';
import chat from '../../assets/home/chat.svg';
import chatProfileChevron from '../../assets/home/chat-profile-chevron.svg';
import chevron from '../../assets/home/chevron.svg';
import newChat from '../../assets/home/new-chat.svg';
import forecastDashes from '../../assets/home/forecast-dashes.svg';
import forecastLine from '../../assets/home/forecast-line.svg';
import forecastRule from '../../assets/home/forecast-rule.svg';
import pinnedForecastDashes from '../../assets/home/forecast-pinned-dashes.svg';
import pinnedForecastLine from '../../assets/home/forecast-pinned-line.svg';
import pinnedForecastRule from '../../assets/home/forecast-pinned-rule.svg';
import gift from '../../assets/home/gift.svg';
import logo from '../../assets/home/logo.svg';
import more from '../../assets/home/more.svg';
import notifications from '../../assets/home/notifications.svg';
import payments from '../../assets/home/payments.svg';
import services from '../../assets/home/services.svg';
import settings from '../../assets/home/settings.svg';
import statusGreen from '../../assets/home/status-green.svg';
import { AssistantComposer } from '../AssistantComposer';
import { Automations } from './Automations';
import { automationQuestion, resolveAutomationRequest } from './automationRequest';
import type { AutomationDraft, AutomationRule } from './automationRequest';
import { BalanceBreakdown } from './BalanceBreakdown';
import { CollectionOrderDrawer } from './CollectionOrder';
import { operationFromTransfer } from './operationFromTransfer';
import { DEFAULT_COMMENTS, HISTORY_COMMENTS, formatRub, paymentsWord, STATUS_LABEL } from '../../data';
import type { Payment } from '../../data';
import { COMMENTS_KEY, DEFAULT_HISTORY, HISTORY_KEY, load, save } from '../../operationStorage';
import type { FilterState } from '../../smartQuery';
import { getAvailableBalance } from './accountsData';
import type { AvailableBalance } from './accountsData';
import { resolveBalanceRequest } from './balanceRequest';
import { resolveIncomingRequest } from './incomingRequest';
import { resolveRiskRequest, riskChatTitle, riskQuestion, riskSignal } from './riskRequest';
import { CommentModal } from '../CommentModal';
import { PaymentDrawer } from '../PaymentDrawer';
import { OPERATIONS_PAYMENTS } from './operationsData';
import { PaymentChat } from './PaymentChat';
import { resolveCashFlowRequest } from './cashFlowAnalysis';
import { incomingQuestion, resolveSigningRequest, resolveWarehouseRequest, warehouseTitle } from './chatTasks';
import { WarehouseStock } from './WarehouseStock';
import { RevenueWidgetContent } from './RevenueWidgetContent';
import { newRevenueWidgetRequest, revenueWidgetTitle, resolveRevenueWidgetRequest } from './revenueWidget';
import type { RevenueWidgetRule } from './revenueWidget';
import { PaymentsHub } from './PaymentsHub';
import type { PaymentChatTurn } from './PaymentChat';
import { resolvePaymentRequest } from './paymentRequest';
import type { PaymentDraft } from './paymentRequest';
import { collectionOrder, resolveTaxBlockRequest, taxBlockChatTitle, taxBlockQuestion, taxBlockSignal } from './taxBlockRequest';
import type { TaxBlockStatus } from './taxBlockRequest';
import { TransferForm } from './TransferForm';
import type { Transfer } from './TransferForm';
import { PayMenu, TransferCodeModal, TransferDrawer, TransferNotice } from './TransferOverlays';
import type { TransferRecord } from './TransferOverlays';
import './home.css';
import './transfer.css';

const AccountsOperations = lazy(() => import('./AccountsOperations').then(({ AccountsOperations }) => ({ default: AccountsOperations })));

const sections = [
  { title: 'Счета и операции', icon: accounts, page: 'operations' },
  { title: 'Платежи', icon: payments, page: 'payments' },
  { title: 'Сервисы', icon: services },
] as const;

type HomeSection = 'home' | 'payments' | 'operations' | 'automations';

const conversations = ['Документы для банка', 'Прибыль по Петровой', 'Почему выросли расходы', 'Аналитика за квартал'];
const ASSISTANT_REPLY_DELAY = 3000;

// Учебные реквизиты для платежей из чата. Ассистент прототипа не обращается к справочнику.
const demoChatRequisites = {
  inn: '6758908988',
  account: '40702810800000094231',
  bank: { bik: '044525104', name: 'АО «Точка Банк»' },
};

const utilities = [
  { title: 'Настройки банка', icon: settings },
  { title: 'Уведомления', icon: notifications },
  { title: 'Подарки', icon: gift },
];

const processingFilters = { direction: 'out', status: { value: 'progress', label: STATUS_LABEL.progress }, rublesOnly: true } satisfies FilterState;

const analyticsBars = {
  income: [26, 34, 19, 42, 26, 34, 60, 26, 34, 47, 34, 34, 26, 34, 47, 34, 34],
  expense: [26, 35, 20, 43, 26, 35, 61, 26, 35, 48, 35, 35, 26, 35, 48, 35, 35],
};

function NavIcon({ src }: { src: string }) {
  return <span className="new-home__nav-icon"><img src={src} alt="" /></span>;
}

function Menu({ onNewChat, onResumeChat, onSection, threads, activeThreadId, section, showAutomations, hasNewAutomation }: {
  onNewChat: () => void;
  onResumeChat: (threadId: string) => void;
  onSection: (section: HomeSection) => void;
  threads: ChatThread[];
  activeThreadId?: string;
  section: HomeSection;
  showAutomations: boolean;
  hasNewAutomation: boolean;
}) {
  return (
    <aside className="new-home__menu">
      <div className="new-home__menu-head">
        <button className="new-home__logo-button hoverOpacity" type="button" onClick={() => onSection('home')} aria-label="Точка Банк, на главную">
          <img src={logo} alt="" />
        </button>
      </div>
      <nav className="new-home__menu-list" aria-label="Разделы банка">
        {sections.map((item) => 'page' in item ? (
          <button key={item.title} type="button" className="new-home__section-button new-home__chat-nav ts-500-s"
            onClick={() => onSection(item.page)} aria-current={section === item.page ? 'page' : undefined}>
            <NavIcon src={item.icon} />{item.title}
          </button>
        ) : <Cell key={item.title} title={item.title} titleClassName="ts-500-s" leftAccessory={<NavIcon src={item.icon} />} />)}
        {showAutomations && (
          <button type="button" className="new-home__section-button new-home__chat-nav ts-500-s"
            aria-current={section === 'automations' && !activeThreadId ? 'page' : undefined}
            aria-description={hasNewAutomation ? 'Есть новые правила' : undefined} onClick={() => onSection('automations')}>
            <span className="new-home__nav-icon new-home__automation-icon"><ArrowsRotationRight width={24} height={24} fill="currentColor" /></span>
            Автоматизации
            {hasNewAutomation && <span className="new-home__thread-unread new-home__automation-unread" aria-hidden="true" />}
          </button>
        )}
      </nav>
      <nav className="new-home__menu-list new-home__conversations" aria-label="Чаты">
        <button className="new-home__chat-nav ts-500-s hoverOpacity" type="button" onClick={onNewChat}>
          <NavIcon src={newChat} /> Новый чат
        </button>
        {threads.map(({ id, turns, pending, requests, hasUnreadReply }) => {
          const context = turns.find(({ title, draft }) => title || draft);
          const recipient = context?.draft?.recipient ?? pending?.recipient;
          const title = context?.title ?? (recipient ? `Оплата · ${recipient}` : turns[0]?.question ?? 'Новый чат');
          const isThinking = requests.length > 0;
          const status = isThinking ? 'Думаю...' : hasUnreadReply ? 'Новый ответ' : undefined;
          return (
            <button key={id} className="new-home__chat-nav new-home__thread ts-500-s hoverOpacity" type="button"
              onClick={() => onResumeChat(id)} aria-current={id === activeThreadId ? 'page' : undefined}
              aria-description={status}>
              <span className="new-home__thread-title">{title}</span>
              {isThinking ? <span className="new-home__thread-spinner" aria-hidden="true" />
                : hasUnreadReply && <span className="new-home__thread-unread" aria-hidden="true" />}
            </button>
          );
        })}
        {conversations.map((title) => <Cell key={title} title={title} titleClassName="ts-500-s" className="hoverOpacity" />)}
      </nav>
      <div className="new-home__menu-footer">
        <div className="new-home__utilities">
          {utilities.map(({ title, icon }) => (
            <div key={title} className="new-home__utility--counted">
              <IconButton size="s" variant="secondary" ariaLabel={title} icon={<img src={icon} alt="" />} />
              {section !== 'home' && title === 'Уведомления' && <Badge value={2} size="s" color="var(--primitive-error)" />}
            </div>
          ))}
        </div>
        <Button size="s" variant="secondary" className="new-home__profile"
          leftAccessory={(
            <span className="new-home__avatar" aria-hidden="true">
              <img src={avatar} alt="" />
              <span className="ts-600-xxs">КВ</span>
            </span>
          )}
          rightAccessory={<img src={activeThreadId ? chatProfileChevron : chevron} alt="" />}
        >
          Колесников В.С., ИП
        </Button>
      </div>
    </aside>
  );
}

function Overview({ onSend, onPay, onOpenPayments }: { onSend: (text: string) => void; onPay: () => void; onOpenPayments: () => void }) {
  return (
    <header className="new-home__overview">
      <h1 className="ts-400-3xl">Над чем хотите поработать?</h1>
      <AssistantComposer onSend={onSend} />
      <div className="new-home__actions">
        <PayMenu onSelect={onPay} onOpenPayments={onOpenPayments} />
        {['Скачать выписку', 'Выставить счёт'].map((title) => (
          <Button key={title} variant="secondary" size="xs" isHugWidth>{title}</Button>
        ))}
        <IconButton size="xs" variant="secondary" className="new-home__more" ariaLabel="Ещё действия" icon={<img src={more} alt="" />} />
      </div>
    </header>
  );
}

function HomeWidget({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Widget
      title={<span className="ts-500-s">{title}</span>}
      variant="filled"
      hasChevron={false}
      hasRightAccessory={false}
      hasDescription={false}
      minContentHeight={0}
      className="new-home__widget"
    >
      {children}
    </Widget>
  );
}

function DetailRow({ title, value, status }: { title: string; value?: string; status?: string }) {
  return (
    <Cell title={title} titleClassName="ts-400-s" className="new-home__detail"
      leftAccessory={status && <img src={status} alt="" />}
      rightAccessory={value && <span className="ts-500-s">{value}</span>}
    />
  );
}

function AnalyticsColumn({ title, amount, tone }: {
  title: string;
  amount: string;
  tone: 'income' | 'expense';
}) {
  const bars = analyticsBars[tone];
  const maxHeight = Math.max(...bars);
  return (
    <div className={`new-home__analytics-column new-home__analytics-column--${tone}`}>
      <div className="new-home__bars" aria-hidden="true">
        {bars.map((height, index) => <span key={index} style={{ height: `${height / maxHeight * 100}%` }} />)}
      </div>
      <div>
        <p className="ts-500-l">{amount}</p>
        <p className="ts-400-xs new-home__muted">{title}</p>
      </div>
    </div>
  );
}

function WidgetGrid({ revenueRule }: { revenueRule?: RevenueWidgetRule }) {
  return (
    <div className={revenueRule ? 'new-home__widgets new-home__widgets--with-revenue' : 'new-home__widgets'}>
      {revenueRule && (
        <HomeWidget title={revenueWidgetTitle}>
          <RevenueWidgetContent rule={revenueRule} />
        </HomeWidget>
      )}
      <HomeWidget title="Прогноз остатка">
        <p className="ts-500-l">3 422 785,37 ₽</p>
        <div className="new-home__forecast" aria-hidden="true">
          <img className="new-home__forecast-line" src={revenueRule ? pinnedForecastLine : forecastLine} alt="" />
          <img className="new-home__forecast-dashes" src={revenueRule ? pinnedForecastDashes : forecastDashes} alt="" />
          <img className="new-home__forecast-rule" src={revenueRule ? pinnedForecastRule : forecastRule} alt="" />
        </div>
        <p className="ts-400-xs new-home__muted">Остаток через 30 дней, если всё будет как обычно</p>
      </HomeWidget>
      <HomeWidget title="Аналитика в сентябре">
        <div className="new-home__analytics">
          <AnalyticsColumn title="Доходы" amount="+ 500 000 ₽" tone="income" />
          <AnalyticsColumn title="Расходы" amount="− 250 000 ₽" tone="expense" />
        </div>
      </HomeWidget>
      <HomeWidget title="Риски бизнеса">
        <p className="ts-500-l">Средний риск по операциям</p>
        <div className="new-home__details">
          {['Контрагенты', 'Требования ФНС', 'Арбитражные дела'].map((title) => (
            <DetailRow key={title} title={title} status={statusGreen} />
          ))}
        </div>
      </HomeWidget>
      <HomeWidget title={warehouseTitle}>
        <WarehouseStock />
      </HomeWidget>
    </div>
  );
}

function Signals({ balance, payments, onOpenSign, onOpenRisk, onOpenTax, onOpenTaxBlock }: {
  balance: AvailableBalance;
  payments: Payment[];
  onOpenSign: () => void;
  onOpenRisk: () => void;
  onOpenTax: () => void;
  onOpenTaxBlock: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const sum = payments.reduce((total, payment) => total + Math.abs(payment.sum), 0);
  const criticalCard = balance.blocked > 0 && (
    <button type="button" className="new-home__signal new-home__signal--critical ts-500-s hoverOpacity" onClick={onOpenTaxBlock}>
      {taxBlockSignal}
    </button>
  );
  const cards = [
    <button key="risk" type="button" className="new-home__signal new-home__signal--warning ts-500-s hoverOpacity" onClick={onOpenRisk}>
      {riskSignal}
    </button>,
    ...(payments.length > 0 ? [
      <button key="sign" type="button" className="new-home__signal new-home__signal--brand ts-500-s hoverOpacity" onClick={onOpenSign}>
        Подписать {paymentsWord(payments.length)}<br />на {formatRub(sum)}
      </button>,
    ] : []),
    <button key="tax" type="button" className="new-home__signal new-home__signal--brand ts-500-s hoverOpacity" onClick={() => {
      setIsOpen(false);
      onOpenTax();
    }}>Заплатить налог за IV квартал</button>,
    <Cell key="acquiring" title="Загрузить документы для эквайринга" titleClassName="ts-500-s" className="new-home__signal new-home__signal--brand" />,
    <Cell key="card" title="Активировать карту" titleClassName="ts-500-s" className="new-home__signal new-home__signal--brand" />,
  ];
  const close = () => setIsOpen(false);
  return (
    <aside className="new-home__aside" aria-label="Остаток, дела и сигналы">
      <BalanceBreakdown balance={balance} />
      <section className="new-home__signals" aria-labelledby="home-signals-title">
        <h2 id="home-signals-title" className="ts-500-l">Дела и сигналы</h2>
        <div className="new-home__signal-list">{criticalCard}{cards.slice(0, 3)}</div>
        <Button variant="secondary" size="xs" className="new-home__all-signals" onClick={() => setIsOpen(true)}>Все дела</Button>
      </section>
      <Drawer isOpen={isOpen} onClose={close} header={<DrawerHeader title="Дела и сигналы" onClose={close} />}>
        <div className="new-home__signal-list new-home__signal-list--drawer">{criticalCard}{cards}</div>
      </Drawer>
    </aside>
  );
}

interface ChatRequest {
  turnId: number;
  paymentId: string;
  sentAt: Date;
}

interface ChatThread {
  id: string;
  turns: PaymentChatTurn[];
  pending: Parameters<typeof resolvePaymentRequest>[1];
  requests: ChatRequest[];
  automationDraft?: AutomationDraft;
  hasUnreadReply?: boolean;
}

interface ChatState {
  activeThreadId?: string;
  threads: ChatThread[];
  prepared: TransferRecord[];
  nextId: number;
  taxBlockStatus: TaxBlockStatus;
  pinnedRevenueRule?: RevenueWidgetRule;
  automations: AutomationRule[];
  hasNewAutomation?: boolean;
}

type ChatAction =
  | { type: 'send'; threadId: string; text: string; paymentId: string; sentAt: Date }
  | { type: 'receive'; threadId: string; paymentId: string; operations: Payment[] }
  | { type: 'open'; threadId: string }
  | { type: 'pinRevenueWidget'; threadId: string; rule: RevenueWidgetRule }
  | { type: 'viewAutomations' }
  | { type: 'toggleAutomation'; id: number; enabled: boolean }
  | { type: 'payCollectionOrder' }
  | { type: 'close' };

type TransferNoticeState =
  | { record: TransferRecord; isPaid: false }
  | { record?: never; isPaid: true };

function getBalance(payments: Payment[], status: TaxBlockStatus) {
  return getAvailableBalance(payments, status === 'active' ? collectionOrder.amount : 0,
    status === 'paid' ? collectionOrder : undefined);
}

function chatTransfer(draft: PaymentDraft, id: string, date: Date): TransferRecord {
  const requisites = /викториал/i.test(draft.recipient) ? {
    ...demoChatRequisites,
    inn: '8176970371',
    kpp: '771 001 001',
    account: '40702810002270002495',
    corrAccount: '30101810845250000999',
  } : demoChatRequisites;
  return { ...draft, ...requisites, number: draft.id, id, date };
}

function chatReducer(state: ChatState, action: ChatAction): ChatState {
  if (action.type === 'close') return { ...state, activeThreadId: undefined };
  if (action.type === 'viewAutomations') return { ...state, activeThreadId: undefined, hasNewAutomation: false };
  if (action.type === 'toggleAutomation') {
    return { ...state, automations: state.automations.map((rule) => rule.id === action.id ? { ...rule, enabled: action.enabled } : rule) };
  }
  if (action.type === 'payCollectionOrder') {
    return state.taxBlockStatus === 'active' ? { ...state, taxBlockStatus: 'paid' } : state;
  }
  const thread = state.threads.find(({ id }) => id === action.threadId);
  if (action.type === 'pinRevenueWidget') {
    if (!thread) return state;
    const reply = state.pinnedRevenueRule
      ? 'Готово, обновил виджет «Выручка за сегодня» на главной.'
      : 'Готово! Теперь виджет «Выручка за сегодня» отображается на главной.';
    return {
      ...state,
      pinnedRevenueRule: action.rule,
      nextId: state.nextId + 1,
      threads: state.threads.map((item) => item.id === thread.id
        ? { ...item, turns: [...thread.turns, { id: state.nextId, reply }] }
        : item),
    };
  }
  if (action.type === 'open') {
    return {
      ...state,
      activeThreadId: action.threadId,
      threads: state.threads.map((thread) => thread.id === action.threadId && thread.hasUnreadReply
        ? { ...thread, hasUnreadReply: false }
        : thread),
    };
  }

  if (action.type === 'send') {
    const updatedThread: ChatThread = {
      id: action.threadId,
      pending: thread?.pending ?? null,
      automationDraft: thread?.automationDraft,
      requests: [...(thread?.requests ?? []), { turnId: state.nextId, paymentId: action.paymentId, sentAt: action.sentAt }],
      turns: [...(thread?.turns ?? []), { id: state.nextId, question: action.text }],
    };
    return {
      ...state,
      activeThreadId: action.threadId,
      threads: [updatedThread, ...state.threads.filter(({ id }) => id !== action.threadId)],
      nextId: state.nextId + 1,
    };
  }

  const request = thread?.requests[0];
  if (!thread || request?.paymentId !== action.paymentId) return state;
  const turn = thread.turns.find(({ id }) => id === request.turnId);
  if (!turn?.question) return state;
  const signalContext = thread.turns.reduce<string | undefined>((current, { title }) =>
    title === riskChatTitle || title === taxBlockChatTitle ? title : current, undefined);
  const hasRiskContext = signalContext === riskChatTitle;
  const riskReply = resolveRiskRequest(turn.question, action.operations, hasRiskContext);
  const taxBlockReply = resolveTaxBlockRequest(turn.question, state.taxBlockStatus, signalContext === taxBlockChatTitle);
  const revenueRule = thread.turns.reduce<RevenueWidgetRule | undefined>(
    (current, { revenueWidget }) => revenueWidget ?? current, undefined);
  const revenueReply = resolveRevenueWidgetRequest(turn.question, revenueRule);
  const cashFlowReply = resolveCashFlowRequest(turn.question, thread.turns.some(({ cashFlowSection }) => cashFlowSection === 'overview'));
  const asksForSender = /^(?:проверь|проверить|найди|найти|покажи)\s+(?:(?:входящий\s+)?плат[её]ж|поступление)\s+от контрагента[.!?]*$/i.test(turn.question.trim())
    || turn.question === incomingQuestion;
  const lastReply = thread.turns.reduce<PaymentChatTurn | undefined>((last, item) =>
    item.reply || item.draft || item.signingPaymentIds || item.showExampleRequests ? item : last, undefined);
  const senderSearch = lastReply?.awaitingIncomingSender && !/[?]/.test(turn.question)
    && /^(?:[«"]?(?:ооо|ип|ао)\s+.+|[«"]?ромашк[а-яё]*[»"]?(?=\s|[,.!]|$).*|[а-яёa-z0-9«»".-]+(?:,?\s+(?:ооо|ип|ао))?)$/i.test(turn.question.trim());
  const operationReply = riskReply ?? taxBlockReply ?? cashFlowReply ?? revenueReply
    ?? resolveSigningRequest(turn.question, action.operations) ?? resolveWarehouseRequest(turn.question)
    ?? (asksForSender ? { reply: 'От кого ждёте платёж? Напишите название контрагента и, если нужно, период.', awaitingIncomingSender: true }
      : resolveIncomingRequest(turn.question, action.operations))
    ?? resolveBalanceRequest(turn.question, getBalance(action.operations, state.taxBlockStatus));
  const senderReply = operationReply || !senderSearch ? undefined
    : resolveIncomingRequest(`Было ли поступление от ${turn.question}`, action.operations);
  const automation = operationReply || senderReply ? undefined : resolveAutomationRequest(turn.question, thread.automationDraft);
  const conditions = automation?.confirmedRule;
  const existingRule = conditions && state.automations.find((rule) => rule.recipient.toLowerCase() === conditions.recipient.toLowerCase()
    && rule.purpose.toLowerCase() === conditions.purpose.toLowerCase());
  const enabledRule = conditions && { ...conditions, id: existingRule?.id ?? turn.id, enabled: true };
  const automationReply = automation && {
    title: automation.title,
    reply: existingRule ? 'Обновил условия автооплаты. Актуальные лимиты можно проверить в разделе «Автоматизации» слева.' : automation.reply,
    suggestions: automation.suggestions,
    automationPreview: automation.automationPreview,
    automationId: enabledRule?.id,
  };
  const paymentReply = operationReply || senderReply || automation ? undefined : resolvePaymentRequest(turn.question, thread.pending, turn.id);
  const record = paymentReply?.draft && chatTransfer(paymentReply.draft, request.paymentId, request.sentAt);
  const reply = operationReply ?? senderReply ?? automationReply ?? (paymentReply
    ? { reply: paymentReply.text, draft: record }
    : { showExampleRequests: true });
  const updatedThread: ChatThread = {
    ...thread,
    pending: paymentReply ? paymentReply.pending : thread.pending,
    automationDraft: automation ? automation.automationDraft : thread.automationDraft,
    requests: thread.requests.slice(1),
    hasUnreadReply: state.activeThreadId !== thread.id,
    turns: thread.turns.map((item) => item.id === turn.id ? { ...item, ...reply } : item),
  };
  return {
    ...state,
    taxBlockStatus: state.taxBlockStatus === 'inactive' && hasRiskContext && riskReply?.completesRiskFlow
      ? 'active' : state.taxBlockStatus,
    threads: state.threads.map((item) => item.id === thread.id ? updatedThread : item),
    prepared: record ? [record, ...state.prepared] : state.prepared,
    automations: enabledRule ? [enabledRule, ...state.automations.filter(({ id }) => id !== enabledRule.id)] : state.automations,
    hasNewAutomation: !!enabledRule || state.hasNewAutomation,
  };
}

export function HomePage() {
  const [chatState, dispatch] = useReducer(chatReducer, { threads: [], prepared: [], nextId: 1, taxBlockStatus: 'inactive', automations: [] });
  const [isTaxDrawerOpen, setTaxDrawerOpen] = useState(false);
  const [isTransferOpen, setTransferOpen] = useState(false);
  const [section, setSection] = useState<HomeSection>('home');
  const [drawer, setDrawer] = useState<TransferRecord>();
  const [chatOperation, setChatOperation] = useState<Payment>();
  const [isChatOperationOpen, setChatOperationOpen] = useState(false);
  const [isChatCommentOpen, setChatCommentOpen] = useState(false);
  const [comments, setComments] = useState(() => load(COMMENTS_KEY, { ...HISTORY_COMMENTS, ...DEFAULT_COMMENTS }));
  const [commentHistory, setCommentHistory] = useState(() => load(HISTORY_KEY, DEFAULT_HISTORY));
  const [drawerVersion, setDrawerVersion] = useState(0);
  const [isDrawerOpen, setDrawerOpen] = useState(false);
  const [isCollectionDrawerOpen, setCollectionDrawerOpen] = useState(false);
  const [confirmation, setConfirmation] = useState<TransferRecord | 'collection'>();
  const [notice, setNotice] = useState<TransferNoticeState>();
  const [visiblePaidNotice, setVisiblePaidNotice] = useState<TransferNoticeState>();
  const [paidIds, setPaidIds] = useState<ReadonlySet<string>>(() => new Set());
  const [operationsInitialTab, setOperationsInitialTab] = useState(0);
  const [operationsInitialFilters, setOperationsInitialFilters] = useState<FilterState>({});
  const [transfers, setTransfers] = useState<Payment[]>([]);
  const nextTransfer = useRef(1);
  const drawerTrigger = useRef<HTMLElement>(null);
  const signTrigger = useRef<HTMLButtonElement>(null);
  const replyTimers = useRef(new Map<string, number>());
  const { threads, activeThreadId, taxBlockStatus, automations, hasNewAutomation } = chatState;
  const activeThread = threads.find(({ id }) => id === activeThreadId);
  const operations = useMemo(() => [
    ...transfers,
    ...chatState.prepared.map((record) => operationFromTransfer(record, 'sign')),
    ...OPERATIONS_PAYMENTS,
  ].map((payment) => payment.status === 'sign' && paidIds.has(payment.id)
    ? { ...payment, status: 'progress' as const } : payment), [chatState.prepared, paidIds, transfers]);
  const balance = useMemo(() => getBalance(operations, taxBlockStatus), [operations, taxBlockStatus]);
  const latestOperations = useRef(operations);
  const isHome = !activeThreadId && !isTransferOpen && section === 'home';
  const pendingSignatures = operations.filter(({ status }) => status === 'sign');

  const { pinnedRevenueRule } = chatState;

  useEffect(() => save(COMMENTS_KEY, comments), [comments]);
  useEffect(() => save(HISTORY_KEY, commentHistory), [commentHistory]);
  useEffect(() => { latestOperations.current = operations; }, [operations]);

  function savePaymentComments(targets: Payment[], value: string) {
    setComments((current) => {
      const next = { ...current };
      for (const { id } of targets) {
        if (value) next[id] = value;
        else delete next[id];
      }
      return next;
    });
    if (value) setCommentHistory((current) => [value, ...current.filter((item) => item !== value)]);
  }

  function removeCommentHistoryItem(value: string) {
    setCommentHistory((current) => current.filter((item) => item !== value));
  }

  function sendMessage(threadId: string, text: string) {
    const paymentId = `chat-${crypto.randomUUID()}`;
    dispatch({ type: 'send', threadId, text, paymentId, sentAt: new Date() });
  }

  function startChat(text: string) {
    sendMessage(crypto.randomUUID(), text);
    window.scrollTo(0, 0);
  }

  function openChat(threadId: string) {
    setTransferOpen(false);
    setSection('home');
    dispatch({ type: 'open', threadId });
    window.scrollTo(0, 0);
  }

  function showSection(section: HomeSection, operationsTab = 0, filters: FilterState = {}) {
    setTransferOpen(false);
    setSection(section);
    setOperationsInitialTab(operationsTab);
    setOperationsInitialFilters(filters);
    dispatch({ type: section === 'automations' ? 'viewAutomations' : 'close' });
    window.scrollTo(0, 0);
  }

  function openTransfer() {
    setTransferOpen(true);
    window.scrollTo(0, 0);
  }

  useEffect(() => {
    const timers = replyTimers.current;
    return () => {
      for (const timer of timers.values()) window.clearTimeout(timer);
      timers.clear();
    };
  }, []);

  useEffect(() => {
    const timers = replyTimers.current;
    for (const { id: threadId, requests } of threads) {
      const request = requests[0];
      if (!request || timers.has(request.paymentId)) continue;
      const { paymentId } = request;
      const timer = window.setTimeout(() => {
        timers.delete(paymentId);
        dispatch({ type: 'receive', threadId, paymentId, operations: latestOperations.current });
      }, ASSISTANT_REPLY_DELAY);
      timers.set(paymentId, timer);
    }
  }, [threads]);

  useEffect(() => {
    if (!notice) return;
    const delay = notice.isPaid ? 300 : 0;
    const show = notice.isPaid ? window.setTimeout(() => setVisiblePaidNotice(notice), delay) : undefined;
    const hide = window.setTimeout(() => setNotice(undefined), delay + 10_000);
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(hide);
    };
  }, [notice]);

  function openDrawer(record: TransferRecord, trigger?: HTMLElement) {
    drawerTrigger.current = trigger ?? null;
    setDrawerVersion((version) => version + 1);
    setDrawer(record);
    setDrawerOpen(true);
  }

  function closeDrawer() {
    if (confirmation) return;
    setDrawerOpen(false);
    drawerTrigger.current?.focus();
  }

  function closeCollectionDrawer() {
    if (confirmation) return;
    setCollectionDrawerOpen(false);
    drawerTrigger.current?.focus({ preventScroll: true });
  }

  function openChatOperation(payment: Payment, trigger: HTMLButtonElement) {
    drawerTrigger.current = trigger;
    setChatOperation(payment);
    setChatOperationOpen(true);
  }

  function prepareTransfer(transfer: Transfer, sign: boolean) {
    const number = nextTransfer.current++;
    const record = { ...transfer, number, id: `manual-${crypto.randomUUID()}`, date: new Date() };
    if (sign) setConfirmation(record);
    else {
      setTransfers((current) => [operationFromTransfer(record, 'sign'), ...current]);
      showSection('home');
      setNotice({ record, isPaid: false });
    }
  }

  function confirmTransfer() {
    if (!confirmation) return;
    if (confirmation === 'collection') {
      dispatch({ type: 'payCollectionOrder' });
      setCollectionDrawerOpen(false);
    } else {
      setPaidIds((previous) => new Set([...previous, confirmation.id]));
      if (confirmation.id.startsWith('manual-')) {
        setTransfers((current) => [operationFromTransfer(confirmation, 'progress'), ...current.filter(({ id }) => id !== confirmation.id)]);
      }
      setDrawerOpen(false);
    }
    setConfirmation(undefined);
    setChatOperationOpen(false);
    showSection('home');
    setNotice({ isPaid: true });
  }

  return (
    <div className={`new-home new-home--${isTransferOpen ? 'transfer' : activeThreadId ? 'assistant' : section}`}>
      <Menu threads={threads} activeThreadId={activeThreadId} section={section} onSection={showSection}
        onNewChat={() => openChat(crypto.randomUUID())} onResumeChat={openChat}
        showAutomations={automations.length > 0} hasNewAutomation={!!hasNewAutomation} />
      <main className="new-home__main">
        {isTransferOpen ? (
          <TransferForm onBack={() => showSection(section)} backLabel={section === 'payments' ? 'Назад в платежи' : undefined}
            onSign={(transfer) => prepareTransfer(transfer, true)} onSave={(transfer) => prepareTransfer(transfer, false)} />
        ) : activeThreadId ? (
          <PaymentChat key={activeThreadId} turns={activeThread?.turns ?? []} isThinking={!!activeThread?.requests.length}
            onSend={(text) => sendMessage(activeThreadId, text)}
            onClose={() => dispatch({ type: 'close' })}
            onOpenPayment={openDrawer} onOpenOperation={openChatOperation} paidIds={paidIds}
            isCollectionOrderPaid={taxBlockStatus === 'paid'} onOpenCollectionOrder={(trigger) => {
              drawerTrigger.current = trigger;
              setCollectionDrawerOpen(true);
            }}
            onShowPendingPayments={() => showSection('operations', 0, processingFilters)}
            onShowIncoming={(filters) => showSection('operations', 0, filters)}
            signingPayments={pendingSignatures}
            automations={automations} automationDraft={activeThread?.automationDraft}
            onShowAutomations={() => showSection('automations')}
            pinnedRevenueRule={pinnedRevenueRule}
            onPinRevenueWidget={(rule) => dispatch({ type: 'pinRevenueWidget', threadId: activeThreadId, rule })} />
        ) : section === 'payments' ? (
          <PaymentsHub onPayByRequisites={openTransfer} />
        ) : section === 'automations' ? (
          <Automations rules={automations} onCreate={() => startChat(automationQuestion)}
            onToggle={(id, enabled) => dispatch({ type: 'toggleAutomation', id, enabled })} />
        ) : section === 'operations' ? (
          <Suspense fallback={<p className="ts-400-s" role="status">Загружаем операции…</p>}>
            <AccountsOperations accounts={balance.accounts} payments={operations} initialTab={operationsInitialTab} initialFilters={operationsInitialFilters}
              comments={comments} history={commentHistory} onSaveComments={savePaymentComments} onRemoveHistoryItem={removeCommentHistoryItem}
              onSigned={(ids) => {
                setPaidIds((current) => new Set([...current, ...ids]));
                setNotice({ isPaid: true });
              }} />
          </Suspense>
        ) : (
          <>
            <Overview onSend={startChat} onPay={openTransfer} onOpenPayments={() => showSection('payments')} />
            <div className="new-home__widget-section">
              <WidgetGrid revenueRule={pinnedRevenueRule} />
              <Button variant="secondary" size="s" isHugWidth className="new-home__add-widget" leftAccessory={<img src={addWidget} alt="" />}
                onClick={() => startChat(newRevenueWidgetRequest)}>
                Добавить виджет
              </Button>
            </div>
          </>
        )}
      </main>
      {isHome && <Signals balance={balance} payments={pendingSignatures} onOpenSign={() => showSection('operations', 1)}
        onOpenRisk={() => startChat(riskQuestion)}
        onOpenTax={() => setTaxDrawerOpen(true)}
        onOpenTaxBlock={() => startChat(taxBlockQuestion)} />}
      <IconButton className="new-home__chat" ariaLabel="Чат с банком" icon={<img src={chat} alt="" />} />
      {isHome && <Drawer isOpen={isTaxDrawerOpen} onClose={() => setTaxDrawerOpen(false)}
        header={<DrawerHeader title="Налоги УСН 6% за 2026" onClose={() => setTaxDrawerOpen(false)} />}>
        <div className="new-home__details new-home__signal-list--drawer">
          <p className="ts-500-l">14 785,37 ₽</p>
          <DetailRow title="Уже заплатили" value="22 785,37 ₽" />
          <DetailRow title="Осталось" value="722 785,37 ₽" />
          <Button variant="secondary" size="xs" isHugWidth>Заплатить</Button>
        </div>
      </Drawer>}
      <PaymentDrawer payment={chatOperation} comment={chatOperation && comments[chatOperation.id]}
        account={balance.accounts.find(({ suffix }) => suffix === chatOperation?.sourceAccount)}
        isOpen={isChatOperationOpen} onClose={() => {
          if (isChatCommentOpen || confirmation) return;
          setChatOperationOpen(false);
          drawerTrigger.current?.focus({ preventScroll: true });
        }} onCommentClick={() => setChatCommentOpen(true)} onSign={(payment) => {
          signTrigger.current = document.activeElement instanceof HTMLButtonElement ? document.activeElement : null;
          setConfirmation({
            id: payment.id, date: new Date(), number: 0, amount: Math.abs(payment.sum), recipient: payment.recipient,
            purpose: payment.description, inn: payment.inn, account: payment.account, bank: { bik: payment.bik, name: payment.bank },
          });
        }} />
      <CommentModal isOpen={isChatCommentOpen} initialValue={(chatOperation && comments[chatOperation.id]) ?? ''}
        history={commentHistory} onRemoveFromHistory={removeCommentHistoryItem} onClose={() => setChatCommentOpen(false)}
        onSave={(value) => {
          if (chatOperation) savePaymentComments([chatOperation], value);
          setChatCommentOpen(false);
        }} />
      <TransferDrawer key={drawerVersion} record={drawer} isOpen={isDrawerOpen} isPaid={!!drawer && paidIds.has(drawer.id)}
        onClose={closeDrawer} onSign={(trigger) => {
          signTrigger.current = trigger;
          setConfirmation(drawer);
        }} />
      <CollectionOrderDrawer isOpen={isCollectionDrawerOpen} isPaid={taxBlockStatus === 'paid'} account={balance.accounts[0]} onClose={closeCollectionDrawer}
        onPay={(trigger) => {
          if (taxBlockStatus !== 'active') return;
          signTrigger.current = trigger;
          setConfirmation('collection');
        }} />
      {confirmation && <TransferCodeModal key={confirmation === 'collection' ? confirmation : confirmation.id}
        summary={confirmation === 'collection'
          ? { kind: 'single', amount: collectionOrder.amount, recipient: collectionOrder.issuer }
          : { ...confirmation, kind: 'single' }} onClose={() => {
        setConfirmation(undefined);
        if (isDrawerOpen || isCollectionDrawerOpen || isChatOperationOpen) signTrigger.current?.focus({ preventScroll: true });
      }} onConfirm={confirmTransfer} />}
      {notice && (notice.isPaid ? visiblePaidNotice === notice : isHome) && <TransferNotice isPaid={notice.isPaid}
        onClose={() => setNotice(undefined)}
        onDetails={() => { if (notice.record) openDrawer(notice.record); setNotice(undefined); }} />}
    </div>
  );
}
