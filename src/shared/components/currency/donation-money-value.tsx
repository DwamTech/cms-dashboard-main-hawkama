import { DonationMoney } from "./donation-money";
/** React-node form usable by server and client fact tables. */
export function donationMoney(minor: string | number, currency: string) {
  return <DonationMoney minor={minor} currency={currency} />;
}
