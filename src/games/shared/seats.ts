import type { Seat } from '@tastic/shell'

/** The CPU's seat, when there's one */
export const CPU_SEAT: Seat = 2
export const otherSeat = (seat: Seat): Seat => (seat === 1 ? 2 : 1)
