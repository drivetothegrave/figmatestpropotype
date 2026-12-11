import { Avatar, Button, Cell, Chip, Dropdown, IconButton, Input, TabsCarousel, TextArea } from '@pluginwoman/t-ds';
import { useState } from 'react';
import type { FormEvent } from 'react';
import back from '../../assets/home/pay-back.svg';
import more from '../../assets/home/pay-form-more.svg';
import russiaLogo from '../../assets/logos/Russia.svg';
import type { PaymentDraft } from './paymentRequest';

const recipientTabs = ['Бизнесу', 'Физлицу', 'Самозанятому', 'В бюджет', 'За границу'];
const vatOptions = ['НДС 20%', 'НДС 10%', 'НДС 7%', 'НДС 5%', 'НДС 0%', 'Без НДС'];
const banks = [
  { bik: '044525104', name: 'АО «Точка Банк»' },
  { bik: '044525225', name: 'ПАО Сбербанк' },
  { bik: '044525974', name: 'АО «Т-Банк»' },
  { bik: '044525593', name: 'АО «Альфа-Банк»' },
];
export const debitAccounts = [
  { balance: '50 275,37 ₽', title: 'Расчётный, **9804' },
  { balance: '2 374,77 ₽', title: 'Операционный, **8934' },
];

export type Transfer = Pick<PaymentDraft, 'recipient' | 'amount' | 'purpose'> & {
  inn?: string;
  kpp?: string;
  account?: string;
  bank?: typeof banks[number];
  corrAccount?: string;
  source?: typeof debitAccounts[number];
  email?: string;
  vat?: string;
};

type Field = 'inn' | 'recipient' | 'account' | 'bank' | 'amount' | 'purpose' | 'email';
type Errors = Partial<Record<Field, string>>;
const digits = (value: string, length: number) => value.replace(/\D/g, '').slice(0, length);
export const groupedDigits = (value: string) => value.replace(/\s/g, '').match(/.{1,4}/g)?.join(' ') ?? '';

export function TransferForm({ onBack, backLabel = 'Назад на главную', onSign, onSave }: {
  onBack: () => void;
  backLabel?: string;
  onSign: (transfer: Transfer) => void;
  onSave: (transfer: Transfer) => void;
}) {
  const [tab, setTab] = useState(0);
  const [values, setValues] = useState({ inn: '', recipient: '', account: '', purpose: '', email: '' });
  const [amount, setAmount] = useState<number | null>(null);
  const [bank, setBank] = useState<typeof banks[number]>();
  const [bankSearch, setBankSearch] = useState('');
  const [source, setSource] = useState(debitAccounts[0]);
  const [vat, setVat] = useState<string>();
  const [errors, setErrors] = useState<Errors>({});
  const filteredBanks = banks.filter(({ bik, name }) => `${bik} ${name}`.toLowerCase().includes(bankSearch.trim().toLowerCase()));
  const error = (field: Field) => ({ isError: !!errors[field], errorMessage: errors[field] });
  const clearError = (field: Field) => setErrors((current) => ({ ...current, [field]: undefined }));
  const change = (field: keyof typeof values) => (value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    clearError(field);
  };

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const invalid: Errors = {};
    if (![10, 12].includes(values.inn.length)) invalid.inn = 'Укажите ИНН из 10 или 12 цифр';
    if (!values.recipient.trim()) invalid.recipient = 'Укажите получателя';
    if (values.account.length !== 20) invalid.account = 'Укажите номер счёта из 20 цифр';
    if (!bank) invalid.bank = 'Выберите банк получателя';
    if (!amount || amount <= 0) invalid.amount = 'Укажите сумму больше нуля';
    if (!values.purpose.trim()) invalid.purpose = 'Укажите назначение платежа';
    else if (values.purpose.length > 210) invalid.purpose = 'Сократите назначение до 210 символов';
    if (values.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) invalid.email = 'Проверьте адрес электронной почты';
    setErrors(invalid);
    const firstError = Object.keys(invalid)[0];
    if (firstError) {
      const field = event.currentTarget.querySelector<HTMLElement>(`[data-field="${firstError}"]`);
      field?.scrollIntoView({ block: 'center' });
      field?.querySelector<HTMLElement>('input, textarea, [role="combobox"]')?.focus({ preventScroll: true });
      return;
    }
    if (!amount || !bank) return;
    const transfer = { ...values, recipient: values.recipient.trim(), purpose: values.purpose.trim(), amount, bank, source, vat };
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    if (submitter?.getAttribute('data-action') === 'save') onSave(transfer);
    else onSign(transfer);
  }

  return (
    <div className="transfer-page">
      <header className="transfer-page__header">
        <IconButton ariaLabel={backLabel} variant="transparent" size="xs" className="hoverOpacity" onClick={onBack} icon={<img src={back} alt="" />} />
        <h1 className="ts-500-m">Платёж по реквизитам</h1>
      </header>
      <form className="transfer-page__form" onSubmit={submit} noValidate>
        <div className="transfer-page__scroll">
          <div className="transfer-page__content">
            <div className="transfer-page__recognize" aria-disabled="true">
              <span className="ts-500-l">Распознать платёж</span>
              <span className="ts-400-s new-home__muted">Фото, 1С или PDF</span>
            </div>
            <div className="transfer-page__fields">
              <TabsCarousel size="xl" selectedIndex={tab} onTabChange={setTab} tabs={recipientTabs.map((label) => ({ label }))} />
              <div data-field="inn"><Input label="ИНН" placeholder="10 или 12 цифр" value={values.inn} onChange={(value) => change('inn')(digits(value, 12))} {...error('inn')} /></div>
              <div data-field="recipient"><Input label="Получатель" placeholder="Название контрагента" value={values.recipient} onChange={change('recipient')} {...error('recipient')} /></div>
              <div data-field="account"><Input label="Номер счёта" placeholder="0000 0000 0000 0000 0000" value={groupedDigits(values.account)} onChange={(value) => change('account')(digits(value, 20))} {...error('account')} /></div>
              <div data-field="bank">
                <Dropdown label="БИК банка" placeholder="Выберите из списка" value={bank ? `${bank.bik} — ${bank.name}` : ''} hasSearch
                  searchPlaceholder="БИК или название банка" onSearchChange={setBankSearch} isEmpty={!filteredBanks.length} {...error('bank')}>
                  {filteredBanks.map((item) => <Cell key={item.bik} title={item.name} description={item.bik} verticalPadding="2x"
                    onClick={() => { setBank(item); setBankSearch(''); clearError('bank'); }} />)}
                </Dropdown>
              </div>
              <div data-field="amount"><Input label="Сумма" placeholder="0 ₽" format="currency" value={amount} onValueChange={(value) => { setAmount(value); clearError('amount'); }} {...error('amount')} /></div>
              <Dropdown label="Со счёта" value={`${source.balance} — ${source.title}`}
                right={<Avatar size={32} shape="circle" imageUrl={russiaLogo} label="Рублёвый счёт" />}>
                {debitAccounts.map((item) => <Cell key={item.title} title={`${item.balance} — ${item.title}`} verticalPadding="2x" onClick={() => setSource(item)} />)}
              </Dropdown>
              <div data-field="purpose"><TextArea label="Назначение платежа" placeholder="Опишите, за что платите контрагенту. Если есть акт, счёт или договор, укажите его номер, дату и выберите НДС"
                maxLength={210} value={values.purpose} onChange={change('purpose')} {...error('purpose')} /></div>
              <div className="transfer-page__vat" aria-label="Ставка НДС">
                {vatOptions.map((value) => <Chip key={value} variant="chip" isSelected={vat === value} onClick={() => setVat(vat === value ? undefined : value)}>{value}</Chip>)}
              </div>
            </div>
            <section className="transfer-page__email">
              <h2 className="ts-500-xl">Отправить платёжку</h2>
              <div data-field="email"><Input type="email" placeholder="Электронная почта" value={values.email} onChange={change('email')} {...error('email')} /></div>
            </section>
          </div>
        </div>
        <footer className="transfer-page__footer">
          <div className="transfer-page__actions">
            <IconButton ariaLabel="Ещё действия" variant="secondary" icon={<img src={more} alt="" />} />
            <button type="submit" data-action="save" className="button button--secondary button--m"><span className="ts-500-m">Сохранить на подпись</span></button>
            <Button type="submit" variant="primary">Подписать и оплатить</Button>
          </div>
        </footer>
      </form>
    </div>
  );
}
