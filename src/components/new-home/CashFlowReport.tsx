import { useState } from 'react';
import { formatRub } from '../../data';
import { monthlyCashFlow, profitDrivers } from './cashFlowAnalysis';
import type { CashFlowSection } from './cashFlowAnalysis';
import './cash-flow-report.css';

const chartHeight = 180;
const chartWidth = 600;
const step = chartWidth / monthlyCashFlow.length;
const axis = [800, 400, 0, -200];
const y = (value: number) => (900 - value) / 1100 * chartHeight;
const x = (index: number) => (index + 0.5) * step;
const signedRub = (thousands: number) => `${thousands < 0 ? '−' : ''}${formatRub(thousands * 1000)}`;
const novemberBridge = [
  ['Прибыль', 250],
  ['Выплаты в пути', -290],
  ['Аванс за партию', -80],
  ['Денежный поток', -120],
] as const;

function CashFlowChart() {
  const [active, setActive] = useState(monthlyCashFlow.length - 1);
  const point = monthlyCashFlow[active];
  const line = monthlyCashFlow.map(({ profit }, i) => `${x(i)},${y(profit)}`).join(' ');

  return (
    <figure className="cash-flow__panel cash-flow__chart">
      <figcaption className="cash-flow__chart-title ts-500-m">
        Прибыль и движение денег
        <span className="ts-400-xs new-home__muted">тыс. ₽</span>
      </figcaption>
      <div className="cash-flow__legend ts-400-xs">
        <span><i className="cash-flow__line-key" />Прибыль</span>
        <span><i className="cash-flow__bar-key" />Операционный денежный поток</span>
      </div>
      <div className="cash-flow__graph">
        <div className="cash-flow__axis ts-400-xs new-home__muted" aria-hidden="true">
          {axis.map((tick) => <span key={tick} style={{ top: `${y(tick) / chartHeight * 100}%` }}>{tick}</span>)}
        </div>
        <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} preserveAspectRatio="none" aria-hidden="true">
          {axis.map((tick) => <path key={tick} d={`M0,${y(tick)} H${chartWidth}`}
            className={tick === 0 ? 'cash-flow__zero' : 'cash-flow__gridline'} />)}
          {monthlyCashFlow.map(({ cash, label }, i) => (
            <rect key={label} x={x(i) - 18} y={Math.min(y(cash), y(0))} width={36} height={Math.abs(y(cash) - y(0))} rx={3}
              className={`cash-flow__bar${cash < 0 ? ' cash-flow__bar--negative' : ''}${i === active ? ' is-active' : ''}`} />
          ))}
          <polyline points={line} className="cash-flow__profit-line" vectorEffect="non-scaling-stroke" />
          <circle className="cash-flow__point" cx={x(active)} cy={y(point.profit)} r={4} />
        </svg>
      </div>
      <div className="cash-flow__months" role="group" aria-label="Данные по месяцам">
        {monthlyCashFlow.map(({ label, month, profit, cash }, i) => (
          <button key={month} type="button" className="ts-500-xs" aria-pressed={i === active}
            aria-label={`${month}, прибыль ${signedRub(profit)}, денежный поток ${signedRub(cash)}`}
            onFocus={() => setActive(i)} onClick={() => setActive(i)} onPointerEnter={() => setActive(i)}>{label}</button>
        ))}
      </div>
      <div className="cash-flow__month-summary ts-400-xs" aria-live="polite">
        <strong className="ts-500-xs">{point.month}</strong>
        <span>Прибыль <strong className="ts-500-xs">{signedRub(point.profit)}</strong></span>
        <span>Денежный поток <strong className="ts-500-xs">{signedRub(point.cash)}</strong></span>
      </div>
    </figure>
  );
}

function ReportTable({ title, columns, rows, total }: {
  title: string;
  columns: string[];
  rows: string[][];
  total?: string[];
}) {
  return (
    <div className="cash-flow__panel">
      <table className="cash-flow__table ts-400-s">
        <caption className="ts-500-m">{title}</caption>
        <thead className="ts-500-xs new-home__muted">
          <tr>{columns.map((label) => <th key={label} scope="col">{label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map(([label, ...values]) => (
            <tr key={label}><th scope="row">{label}</th>{values.map((value, i) => <td key={i}>{value}</td>)}</tr>
          ))}
        </tbody>
        {total && <tfoot className="ts-500-s"><tr><th scope="row">{total[0]}</th><td>{total[1]}</td></tr></tfoot>}
      </table>
    </div>
  );
}

export function CashFlowReport({ section }: { section: CashFlowSection }) {
  if (section === 'payouts') return (
    <ReportTable title="Выплаты, ожидавшиеся на 30 ноября" columns={['Площадка', 'Дата выплаты', 'Сумма']}
      rows={ [['Ozon', '2 декабря', '120 000 ₽'], ['Wildberries', '4 декабря', '170 000 ₽']] } />
  );
  if (section === 'expenses') return (
    <ReportTable title="Рост расходов к июню" columns={['Статья', 'Ozon', 'Wildberries']}
      rows={ [['Доставка и хранение', '+45 000 ₽', '+75 000 ₽'], ['Комиссии', '+30 000 ₽', '+50 000 ₽'], ['Реклама', '+20 000 ₽', '+30 000 ₽']] } />
  );
  if (section === 'products') return (
    <ReportTable title="Товары с наибольшим снижением прибыли" columns={['Товар и причина', 'Июнь', 'Ноябрь']}
      rows={ [['Коробка S · упали продажи', '280 000 ₽', '70 000 ₽'], ['Пакет M · выросли скидки', '190 000 ₽', '50 000 ₽'], ['Набор L · подорожала доставка', '160 000 ₽', '50 000 ₽']] } />
  );
  return (
    <div className="cash-flow">
      <CashFlowChart />
      <ReportTable title="Что уменьшило прибыль" columns={['Ноябрь к июню', 'Влияние на прибыль']} rows={profitDrivers}
        total={['Итого', '−550 000 ₽']} />
      <section className="cash-flow__explanation">
        <h3 className="ts-500-m">Почему на счёте денег стало меньше</h3>
        <p className="ts-400-m">За ноябрь сумма выплат, которые площадки ещё не перечислили, выросла на 290 000 ₽. Ещё 80 000 ₽ ушли авансом за декабрьскую партию. Продажи уже учтены в прибыли, а аванс уже списан со счёта. Вместе эти суммы объясняют разницу в 370 000 ₽.</p>
        <dl className="cash-flow__panel cash-flow__bridge">
          {novemberBridge.map(([label, value]) => (
            <div key={label}>
              <dt className="ts-400-xs new-home__muted">{label}</dt>
              <dd className="ts-500-s">{signedRub(value)}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
