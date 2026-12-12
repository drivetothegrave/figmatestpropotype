import { Cell } from '@pluginwoman/t-ds';
import { warehouseStock } from './chatTasks';

export function WarehouseStock() {
  return (
    <>
      <p className="ts-500-l">Хватит на {warehouseStock.days} дней</p>
      <div className="new-home__details">
        {warehouseStock.rows.map(({ title, value, status }) => (
          <Cell key={title} title={title} titleClassName="ts-400-s" className="new-home__detail"
            leftAccessory={<img src={status} alt="" />} rightAccessory={<span className="ts-500-s">{value}</span>} />
        ))}
      </div>
    </>
  );
}
