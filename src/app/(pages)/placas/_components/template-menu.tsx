'use client'

import { ChevronDown, Palette } from 'lucide-react'

import { Button } from '@/app/components/ui/shadcn/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger
} from '@/app/components/ui/shadcn/dropdown-menu'
import type { PosterTemplate } from '@/models/poster/poster'

type TemplateMenuProps = {
  templates: PosterTemplate[]
  template: PosterTemplate
  disabled: boolean
  onChange: (templateId: string) => void
}

// Most stores print every sign in one template, so it stays out of the scan field's way (#170)
export const TemplateMenu = ({
  templates,
  template,
  disabled,
  onChange
}: TemplateMenuProps) => (
  <DropdownMenu>
    <DropdownMenuTrigger
      render={<Button variant="ghost" size="sm" />}
      disabled={disabled}
    >
      <Palette data-icon="inline-start" aria-hidden />
      Modelo: {template.name}
      <ChevronDown data-icon="inline-end" aria-hidden />
    </DropdownMenuTrigger>
    <DropdownMenuContent className="w-auto">
      <DropdownMenuRadioGroup
        value={template.id}
        onValueChange={(templateId: string) => onChange(templateId)}
      >
        <DropdownMenuLabel>Cores das placas</DropdownMenuLabel>
        {templates.map(({ id, name }) => (
          <DropdownMenuRadioItem key={id} value={id} closeOnClick>
            {name}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </DropdownMenuContent>
  </DropdownMenu>
)
