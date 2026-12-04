'use client'

import {
  ToggleGroup,
  ToggleGroupItem
} from '@/app/components/ui/shadcn/toggle-group'
import {
  isPosterFormat,
  type PosterFormat,
  posterFormats
} from '@/models/poster/poster'

type PosterFormatToggleProps = {
  value: PosterFormat
  onValueChange: (format: PosterFormat) => void
  className?: string
} & ({ 'aria-label': string } | { 'aria-labelledby': string })

export const PosterFormatToggle = ({
  value,
  onValueChange,
  className,
  ...props
}: PosterFormatToggleProps) => (
  <ToggleGroup
    variant="outline"
    spacing={0}
    {...props}
    className={className}
    value={[value]}
    onValueChange={([format]) => {
      if (isPosterFormat(format)) onValueChange(format)
    }}
  >
    {posterFormats.map(({ id, name }) => (
      <ToggleGroupItem key={id} value={id}>
        {name}
      </ToggleGroupItem>
    ))}
  </ToggleGroup>
)
