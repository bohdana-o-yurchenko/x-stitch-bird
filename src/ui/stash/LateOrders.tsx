"use client";

import { LateOrdersView } from "./LateOrdersView";
import { useLateOrders } from "./useLateOrders";

/** One quiet line when orders have been on their way for over two weeks (BACKLOG B61). */
export function LateOrders() {
  const l = useLateOrders();
  return l ? <LateOrdersView n={l.n} since={l.since} onReceiveAll={l.receiveAll} onHide={l.hide} /> : null;
}
