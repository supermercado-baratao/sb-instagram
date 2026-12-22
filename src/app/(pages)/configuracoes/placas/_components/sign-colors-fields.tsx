import { RotateCcw, TriangleAlert } from 'lucide-react'
import { flushSync } from 'react-dom'

import { ColorField } from '@/app/components/blocks/brand/color-field'
import { Button } from '@/app/components/ui/shadcn/button'
import type { PosterTemplate } from '@/models/poster/poster'
import {
  getLowContrastRoles,
  getSignColors,
  type SignColorOverrides,
  type SignColorRole,
  signColorRoles,
  toSignColorOverrides
} from '@/models/sign/colors'

type SignColorsFieldsProps = {
  id: string
  template: PosterTemplate
  overrides: SignColorOverrides | undefined
  onChange: (overrides: SignColorOverrides) => void
}

const defaultHints: Record<SignColorRole, string> = {
  name: 'cor principal do modelo',
  brand: 'cor de destaque do modelo',
  banner: 'cor de destaque do modelo',
  bannerText: 'branco',
  promotionName: 'cinza escuro',
  price: 'cinza escuro',
  priceDetails: 'verde'
}

export const SignColorsFields = ({
  id,
  template,
  overrides,
  onChange
}: SignColorsFieldsProps) => {
  const colors = getSignColors(template, overrides)
  const lowContrast = new Set(getLowContrastRoles(colors))

  return (
    <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
      {signColorRoles.map((role) => {
        const changed = overrides?.[role.id] !== undefined
        const warning = lowContrast.has(role.id)
        return (
          <ColorField
            key={`${template.id}-${role.id}`}
            id={`${id}-${role.id}`}
            label={role.name}
            value={colors[role.id]}
            onChange={(color) =>
              onChange(
                toSignColorOverrides({ ...colors, [role.id]: color }, template)
              )
            }
            action={
              changed && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Usar a cor padrão em ${role.name}`}
                  onClick={() => {
                    const rest = Object.fromEntries(
                      Object.entries(overrides ?? {}).filter(
                        ([key]) => key !== role.id
                      )
                    )
                    // The button leaves with the change, so the focus goes back to the color
                    flushSync(() => onChange(rest))
                    document
                      .querySelector<HTMLElement>(
                        `#${CSS.escape(`${id}-${role.id}`)}`
                      )
                      ?.focus()
                  }}
                >
                  <RotateCcw aria-hidden />
                </Button>
              )
            }
            description={
              <>
                {warning && (
                  <span className="flex items-start gap-1.5 text-foreground">
                    <TriangleAlert
                      className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400"
                      aria-hidden
                    />
                    {role.paper
                      ? 'Pouco contraste com o papel branco: difícil de ler de longe.'
                      : 'Pouco contraste com o fundo da faixa: difícil de ler de longe.'}
                  </span>
                )}
                {`${changed ? 'Alterada. ' : ''}Padrão: ${defaultHints[role.id]}.`}
              </>
            }
          />
        )
      })}
    </div>
  )
}
