import {
  formatNoticeDate,
  formatNoticeHours,
  type NoticeDay
} from '@/models/notice/notice'

type DayCardProps = {
  day: NoticeDay
  scale: number
  // Two columns leave no room for the hours beside the day, so they go below it
  compact: boolean
}

export const DayCard = ({ day, scale, compact }: DayCardProps) => {
  const date = formatNoticeDate(day.date)
  const px = (value: number) => value * scale
  const hours = (
    <p
      className={
        day.open
          ? 'shrink-0 font-(family-name:--font-poster-heading) text-(--poster-accent-dark) uppercase'
          : 'shrink-0 rounded-full bg-(--poster-label) font-(family-name:--font-poster-heading) text-(--poster-label-text) uppercase'
      }
      style={{
        fontSize: px(compact ? 44 : 56),
        lineHeight: 1.05,
        paddingInline: day.open ? 0 : px(26),
        paddingBlock: day.open ? 0 : px(4)
      }}
    >
      {formatNoticeHours(day)}
    </p>
  )

  return (
    <li
      className="flex min-w-0 items-stretch overflow-hidden rounded-[26px] border-[5px] border-white bg-linear-to-b from-(--poster-card) to-(--poster-card-tint) shadow-[0_8px_0_var(--poster-shadow)]"
      style={{ borderRadius: px(30) }}
    >
      <div
        className="flex shrink-0 flex-col items-center justify-center bg-linear-to-b from-(--poster-accent) to-(--poster-accent-dark) font-(family-name:--font-poster-heading) text-(--poster-highlight-text) uppercase"
        style={{ width: px(compact ? 130 : 170) }}
      >
        <span style={{ fontSize: px(92), lineHeight: 0.95 }}>
          {date?.day ?? '--'}
        </span>
        <span
          className="tracking-wide text-(--poster-highlight-title)"
          style={{ fontSize: px(36), lineHeight: 1 }}
        >
          {date?.month ?? '---'}
        </span>
      </div>
      <div
        className="flex min-w-0 flex-1 items-center"
        style={{ gap: px(20), paddingInline: px(compact ? 20 : 30) }}
      >
        <div
          className="flex min-w-0 flex-1 flex-col justify-center"
          style={{ gap: px(compact ? 6 : 4) }}
        >
          <p
            className="font-(family-name:--font-poster-heading) text-(--poster-card-text) uppercase"
            style={{ fontSize: px(compact ? 40 : 52), lineHeight: 1.05 }}
          >
            {day.name || date?.weekday}
          </p>
          {day.name && date && (
            <p
              className="truncate font-semibold text-(--poster-card-text-deep)"
              style={{ fontSize: px(compact ? 30 : 34), lineHeight: 1.1 }}
            >
              {date.weekday}
            </p>
          )}
          {compact && <div className="flex">{hours}</div>}
        </div>
        {!compact && hours}
      </div>
    </li>
  )
}
