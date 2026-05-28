import { dinero, Dinero, DineroCurrency, NGN } from 'dinero.js';

export { dinero as Money };
export type Money = Dinero<number>;
export type Currency = DineroCurrency<number>;

export const toSubUnit = (amount: number, precision = 2): number => {
  const multiplier = 10 ** precision;
  return +`${amount * multiplier}`.split('.')[0];
};

export const unitToMoney = (amount: number, currency: Currency = NGN): Money => {
  return dinero({ amount: toSubUnit(amount), currency });
};

export const subunitToMoney = (amount: string | number, currency: Currency = NGN): Money => {
  return dinero({ amount: +amount, currency });
};
