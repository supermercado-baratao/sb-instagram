import { RotateCcw, TriangleAlert } from 'lucide-react'
import { flushSync } from 'react-dom'

import { Button } from '@/app/components/ui/shadcn/button'
import { FieldLegend, FieldSet } from '@/app/components/ui/shadcn/field'
import type { TemplateDraft } from '@/models/brand/brand'
import {
  getPosterPartColors,
  getPosterPartName,
  type LowContrastPart,
  type PosterPartColorOverrides,
  posterPartGroups,
  type PosterPartRole,
  posterPartRoles,
  toPosterPartColorOverrides
} from '@/models/poster/part-colors'

import { ColorField } from './color-field'

type PartColorsFieldsProps = {
  id: string
  template: TemplateDraft
  lowContrast: LowContrastPart[]
  onChange: (partColors: PosterPartColorOverrides) => void
}

const defaultHints: Record<PosterPartRole, string> = {
  background: 'cor principal',
  highlight: 'cor de destaque',
  highlightTitle: 'amarelo',
  highlightText: 'branco',
  brandBox: 'branco',
  brandText: 'cor principal',
  noticeBrandText: 'branco',
  card: 'branco',
  cardText: 'cor principal',
  label: 'cor principal',
  labelText: 'branco',
  priceTag: 'branco',
  price: 'cor principal, um pouco mais escura',
  priceDetails: 'cor de destaque'
}

const formatList = (names: string[]) =>
  new Intl.ListFormat('pt-BR', { type: 'conjunction' }).format(names)

export const getPartFieldId = (id: string, role: PosterPartRole) =>
  `${id}-part-${role}`

export const PartColorsFields = ({
  id,
  template,
  lowContrast,
  onChange
}: PartColorsFieldsProps) => {
  const colors = getPosterPartColors(template)
  const overrides = template.partColors ?? {}
  const warnings = new Map(lowContrast.map(({ role, on }) => [role, on]))

  const reset = (role: PosterPartRole) => {
    const rest = Object.fromEntries(
      Object.entries(overrides).filter(([key]) => key !== role)
    )
    // The button leaves with the change, so the focus goes back to the color
    flushSync(() => onChange(rest))
    document
      .querySelector<HTMLElement>(`#${CSS.escape(getPartFieldId(id, role))}`)
      ?.focus()
  }

  return (
    <div className="flex flex-col gap-6">
      {posterPartGroups.map((group) => (
        <FieldSet key={group.id} className="gap-4">
          <FieldLegend variant="label">{group.name}</FieldLegend>
          <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
            {posterPartRoles
              .filter((role) => role.group === group.id)
              .map((role) => {
                const changed = overrides[role.id] !== undefined
                const on = warnings.get(role.id)
                return (
                  <ColorField
                    key={role.id}
                    id={getPartFieldId(id, role.id)}
                    label={role.name}
                    value={colors[role.id]}
                    onChange={(color) =>
                      onChange(
                        toPosterPartColorOverrides(
                          { ...colors, [role.id]: color },
                          template.colors
                        )
                      )
                    }
                    action={
                      changed && (
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Usar a cor padrão em ${role.name}`}
                          onClick={() => reset(role.id)}
                        >
                          <RotateCcw aria-hidden />
                        </Button>
                      )
                    }
                    description={
                      <>
                        {on && (
                          <span className="flex items-start gap-1.5 text-foreground">
                            <TriangleAlert
                              className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400"
                              aria-hidden
                            />
                            {`Pouco contraste com ${formatList(
                              on.map((part) =>
                                getPosterPartName(part).toLowerCase()
                              )
                            )}: difícil de ler no celular.`}
                          </span>
                        )}
                        {`${changed ? 'Alterada. ' : ''}Padrão: ${defaultHints[role.id]}.`}
                      </>
                    }
                  />
                )
              })}
          </div>
        </FieldSet>
      ))}
    </div>
  )
}
