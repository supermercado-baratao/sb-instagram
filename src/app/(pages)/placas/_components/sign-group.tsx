'use client'

import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'

import { Button } from '@/app/components/ui/shadcn/button'
import { Checkbox } from '@/app/components/ui/shadcn/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from '@/app/components/ui/shadcn/dropdown-menu'
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow
} from '@/app/components/ui/shadcn/table'
import type { PosterTemplate } from '@/models/poster/poster'
import { getSignKindChanges } from '@/models/sign/sign'
import {
  describeSignCount,
  getCommonKind,
  getCommonValue,
  type SignChanges,
  type SignItem
} from '@/models/sign/sign-list'
import { getSignSize, type SignSize } from '@/models/sign/size'

import { getSizeOptions, kindOptions } from './sign-select'

type GroupMenuOption<T extends string> = {
  label: string
  value: T | null
  options: readonly { value: T; label: string }[]
  onChange: (value: T) => void
}

const GroupMenuSub = <T extends string>({
  label,
  value,
  options,
  onChange
}: GroupMenuOption<T>) => (
  <DropdownMenuSub>
    <DropdownMenuSubTrigger>{label}</DropdownMenuSubTrigger>
    <DropdownMenuSubContent>
      <DropdownMenuRadioGroup
        value={value ?? ''}
        onValueChange={(next: string) => {
          const option = options.find((candidate) => candidate.value === next)
          if (option) onChange(option.value)
        }}
      >
        {options.map((option) => (
          <DropdownMenuRadioItem
            key={option.value}
            value={option.value}
            closeOnClick
          >
            {option.label}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </DropdownMenuSubContent>
  </DropdownMenuSub>
)

type SignGroupProps = {
  id: string
  size: string
  sizes: SignSize[]
  signs: SignItem[]
  templates: PosterTemplate[]
  checkedCount: number
  disabled: boolean
  onCheckAll: (checked: boolean) => void
  onChange: (changes: SignChanges) => void
  children: ReactNode
}

export const SignGroup = ({
  id,
  size,
  sizes,
  signs,
  templates,
  checkedCount,
  disabled,
  onCheckAll,
  onChange,
  children
}: SignGroupProps) => {
  const { name } = getSignSize(sizes, size)
  const titleId = `${id}-title`
  const allChecked = checkedCount === signs.length

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={titleId} className="font-medium">
          {name}
          <span className="font-normal text-muted-foreground">
            {' '}
            · {describeSignCount(signs.length)}
          </span>
        </h3>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="outline" size="sm" />}
            disabled={disabled}
            aria-label={`Alterar o grupo ${name}`}
          >
            Alterar o grupo
            <ChevronDown data-icon="inline-end" aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-auto">
            <GroupMenuSub
              label="Estilo"
              value={getCommonKind(signs)}
              options={kindOptions}
              onChange={(kind) => onChange(getSignKindChanges(kind))}
            />
            <GroupMenuSub
              label="Tamanho"
              value={size}
              options={getSizeOptions(sizes)}
              onChange={(next) => {
                if (next !== size) onChange({ size: next })
              }}
            />
            {templates.length > 1 && (
              <GroupMenuSub
                label="Modelo"
                value={getCommonValue(signs, 'templateId')}
                options={templates.map((template) => ({
                  value: template.id,
                  label: template.name
                }))}
                onChange={(templateId) => onChange({ templateId })}
              />
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="overflow-hidden rounded-lg border border-border">
        {/* Fixed columns line the groups up with each other */}
        <Table aria-labelledby={titleId} className="min-w-184 table-fixed">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-10">
                <Checkbox
                  checked={allChecked}
                  indeterminate={checkedCount > 0 && !allChecked}
                  onCheckedChange={onCheckAll}
                  aria-label={`Selecionar todas as placas de ${name}`}
                />
              </TableHead>
              <TableHead>Produto</TableHead>
              <TableHead className="w-28">Preço (R$)</TableHead>
              <TableHead className="w-52">Tamanho</TableHead>
              <TableHead className="w-32">Estilo</TableHead>
              <TableHead className="w-20">Cópias</TableHead>
              <TableHead className="w-20">
                <span className="sr-only">Ações</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>{children}</TableBody>
        </Table>
      </div>
    </section>
  )
}
