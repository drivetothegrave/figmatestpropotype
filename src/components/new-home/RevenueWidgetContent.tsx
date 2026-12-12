import { Cell } from '@pluginwoman/t-ds';
import statusGreen from '../../assets/home/status-green.svg';
import { formatRub } from '../../data';
import { revenueChannels } from './revenueWidget';
import type { RevenueWidgetRule } from './revenueWidget';

export function RevenueWidgetContent({ rule }: { rule: RevenueWidgetRule }) {
  const channels = revenueChannels.filter(({ id }) => rule.channels.includes(id));
  const total = channels.reduce((sum, { amount }) => sum + amount, 0);

  return (
    <div className="revenue-widget__content">
      <p className="ts-500-l">{formatRub(total / 100)}</p>
      <div className="revenue-widget__channels">
        {channels.map(({ id, label, amount }) => (
          <Cell key={id} title={label} titleClassName="ts-400-s"
            rightAccessory={<span className="ts-500-s revenue-widget__amount">{formatRub(amount / 100)}</span>} />
        ))}
      </div>
      <div className="revenue-widget__source ts-400-s">
        <img src={statusGreen} alt="" />
        <span>2 терминала и касса</span>
      </div>
    </div>
  );
}
