import { Cell, IconButton, TabsCarousel } from '@pluginwoman/t-ds';
import type { ReactNode } from 'react';
import agent from '../../assets/payment-hub/agent.svg';
import calendar from '../../assets/payment-hub/calendar.svg';
import card from '../../assets/payment-hub/card.svg';
import earth from '../../assets/payment-hub/earth.svg';
import exchange from '../../assets/payment-hub/exchange.svg';
import file1c from '../../assets/payment-hub/file-1c.svg';
import foreignCard from '../../assets/payment-hub/foreign-card.svg';
import globe from '../../assets/payment-hub/globe.svg';
import incoming from '../../assets/payment-hub/incoming.svg';
import invoiceTile from '../../assets/payment-hub/invoice-tile.svg';
import invoice from '../../assets/payment-hub/invoice.svg';
import mobile from '../../assets/payment-hub/mobile.svg';
import more from '../../assets/payment-hub/more.svg';
import person from '../../assets/payment-hub/person.svg';
import phoneTile from '../../assets/payment-hub/phone-tile.svg';
import phone from '../../assets/payment-hub/phone.svg';
import photo from '../../assets/payment-hub/photo.svg';
import recurring from '../../assets/payment-hub/recurring.svg';
import requisitesTile from '../../assets/payment-hub/requisites-tile.svg';
import requisites from '../../assets/payment-hub/requisites.svg';
import sber from '../../assets/payment-hub/sber.svg';
import tax from '../../assets/payment-hub/tax.svg';
import tbankBase from '../../assets/payment-hub/tbank-base.svg';
import tbankLogo from '../../assets/payment-hub/tbank-logo.svg';
import tochka from '../../assets/payment-hub/tochka.svg';
import uralsib from '../../assets/payment-hub/uralsib.svg';
import './payments-hub.css';

const shortcuts = [
  { label: 'По номеру телефона', lines: ['По номеру', 'телефона'], icon: phoneTile },
  { label: 'Заплатить по реквизитам', lines: ['Заплатить', 'по реквизитам'], icon: requisitesTile, opensRequisites: true },
  { label: 'Выставить счёт', lines: ['Выставить', 'счёт'], icon: invoiceTile },
];

const templates = [
  { title: 'ФГАОУ ВО "УРФУ ИМЕНИ ПЕРВОГО ПРЕЗИДЕНТА РОССИИ Б.Н. ЕЛЬЦИНА"', amount: '172 334,37 ₽', icon: sber },
  { title: 'Миллениум, ООО', amount: '45 000 ₽', icon: tochka },
  { title: 'Носковец О.Н., ИП', amount: '33 004,37 ₽', icon: tbankBase, mark: tbankLogo },
  { title: 'Василёк, ООО', amount: '230 000 ₽', icon: uralsib },
];

interface HubAction {
  title: string;
  icon: string;
  description?: string;
  opensRequisites?: boolean;
}

const actionColumns: { title: string; actions: HubAction[] }[][] = [
  [
    { title: 'Платёж', actions: [
      { title: 'По реквизитам', description: 'Компании, физлицу или в бюджет', icon: requisites, opensRequisites: true },
      { title: 'Налоги и взносы', description: 'Платежи в бюджет в этом месяце', icon: tax },
      { title: 'По фото или документу', icon: photo },
      { title: 'Загрузить из 1С', icon: file1c },
      { title: 'Отложенный платёж', description: 'Компании или физлицу', icon: calendar },
      { title: 'Регулярный платёж', description: 'Компании или физлицу', icon: recurring },
    ] },
    { title: 'Перевод', actions: [
      { title: 'На карту', description: 'В Точку или другие банки', icon: card },
      { title: 'Между своими счетами', description: 'В Точке или других банков', icon: incoming },
      { title: 'По номеру телефона', description: 'Через систему быстрых платежей', icon: phone },
    ] },
  ],
  [
    { title: 'Валютные операции', actions: [
      { title: 'Заплатить через агента', description: 'Платежи в Китай, Европу, ОАЭ и другие страны', icon: agent },
      { title: 'Отправить рубли за границу', description: 'Платежи в рублях в иностранные банки', icon: earth },
      { title: 'Валютный платёж', description: 'Иностранным контрагентам или на свой счёт', icon: globe },
      { title: 'Обменять валюту', description: 'Покупка и продажа валюты онлайн', icon: exchange },
      { title: 'Пополнить свою зарубежную карту', description: 'Переводы на карты банков-партнёров', icon: foreignCard },
    ] },
    { title: 'Другое', actions: [
      { title: 'Выставить счёт', icon: invoice },
      { title: 'Контрагенты', icon: person },
      { title: 'Оплатить мобильную связь', description: 'Любые номера без комиссии', icon: mobile },
      { title: 'Пополнить счёт', description: 'Переводы в Точку с карт любых банков', icon: incoming },
    ] },
  ],
];

function RequisitesEntry({ onClick, children, className, label }: {
  onClick?: () => void;
  children: ReactNode;
  className: string;
  label: string;
}) {
  return onClick
    ? <button type="button" className={className} aria-label={label} onClick={onClick}>{children}</button>
    : <div className={className}>{children}</div>;
}

function Templates() {
  return (
    <TabsCarousel className="payments-hub__tabs" tabs={[
      { label: 'Шаблоны', content: (
        <div className="payments-hub__templates">
          {templates.map(({ title, amount, icon, mark }) => (
            <Cell key={title} className="payments-hub__template" title={<span title={title}>{title}</span>} description={amount}
              verticalPadding="2x"
              leftAccessory={<span className="payments-hub__icon">
                {mark ? <span className="payments-hub__bank-logo" style={{ maskImage: `url("${icon}")` }}><img src={mark} alt="" /></span>
                  : <img src={icon} alt="" />}
              </span>}
              rightAccessory={<IconButton variant="transparent" size="xs" ariaLabel={`Действия с шаблоном «${title}»`} icon={<img src={more} alt="" />} />}
            />
          ))}
        </div>
      ) },
      { label: 'Автоплатежи', content: <p className="payments-hub__empty ts-400-s new-home__muted">Автоплатежей пока нет</p> },
    ]} />
  );
}

export function PaymentsHub({ onPayByRequisites }: { onPayByRequisites: () => void }) {
  return (
    <div className="payments-hub" aria-label="Платежи">
      <section className="payments-hub__shortcuts" aria-label="Быстрые платежи">
        {shortcuts.map(({ label, lines, icon, opensRequisites }) => (
          <RequisitesEntry key={label} className="payments-hub__shortcut ts-500-s" label={label}
            onClick={opensRequisites ? onPayByRequisites : undefined}>
            <span className="payments-hub__tile-icon"><img src={icon} alt="" /></span>
            <span>{lines[0]}<br />{lines[1]}</span>
          </RequisitesEntry>
        ))}
      </section>
      <Templates />
      <div className="payments-hub__columns">
        {actionColumns.map((column) => (
          <div key={column[0].title} className="payments-hub__column">
            {column.map(({ title, actions }) => (
              <section key={title} className="payments-hub__group">
                <h2 className="ts-600-xl">{title}</h2>
                {actions.map((item) => (
                  <RequisitesEntry key={item.title} className={item.opensRequisites ? 'payments-hub__entry hoverOpacity' : 'payments-hub__entry'} label={item.title}
                    onClick={item.opensRequisites ? onPayByRequisites : undefined}>
                    <Cell className="payments-hub__action" title={item.title} titleClassName="ts-500-l"
                      description={item.description} verticalPadding="4x"
                      leftAccessory={item.icon === phone
                        ? <span className="payments-hub__icon"><img src={item.icon} alt="" /></span>
                        : <span className="payments-hub__icon payments-hub__action-icon" aria-hidden="true"
                            style={{ maskImage: `url("${item.icon}")` }} />}
                    />
                  </RequisitesEntry>
                ))}
              </section>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
