import type { NoticeDay } from '@/models/notice/notice'

import { DayCard } from './day-card'

type DayListProps = {
  days: NoticeDay[]
  height: number
  maxRowHeight: number
  oneColumnMax: number
}

const LIST_GAP = 20
// The size the day cards are drawn for, which every row scales from
const BASE_ROW_HEIGHT = 200

export const DayList = ({
  days,
  height,
  maxRowHeight,
  oneColumnMax
}: DayListProps) => {
  const columns = days.length > oneColumnMax ? 2 : 1
  const rows = Math.max(1, Math.ceil(days.length / columns))
  const rowHeight = Math.min(
    maxRowHeight,
    (height - LIST_GAP * (rows - 1)) / rows
  )

  return (
    <ul
      className="relative grid min-h-0 flex-1 content-center"
      style={{
        gap: LIST_GAP,
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        gridAutoRows: rowHeight
      }}
    >
      {days.map((day, index) => (
        <DayCard
          // Days have no id, and the art only shows them in order
          key={index}
          day={day}
          scale={rowHeight / BASE_ROW_HEIGHT}
          compact={columns > 1}
        />
      ))}
    </ul>
  )
}
