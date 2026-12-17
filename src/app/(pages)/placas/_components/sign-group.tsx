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
import { getSignSize, type SignSizeId } from '@/models/sign/sign'
import {
  describeSignCount,
  getCommonValue,
  type SignChanges,
  type SignItem
} from '@/models/sign/sign-list'

import { bannerOptions, sizeOptions, styleOptions } from './sign-select'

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
  size: SignSizeId
  signs: SignItem[]
  checkedCount: number
  disabled: boolean
  onCheckAll: (checked: boolean) => void
  onChange: (changes: SignChanges) => void
  children: ReactNode
}

export const SignGroup = ({
  id,
  size,
  signs,
  checkedCount,
  disabled,
  onCheckAll,
  onChange,
  children
}: SignGroupProps) => {
  const { name } = getSignSize(size)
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
              value={getCommonValue(signs, 'style')}
              options={styleOptions}
              onChange={(style) => onChange({ style })}
            />
            <GroupMenuSub
              label="Faixa"
              value={getCommonValue(signs, 'banner')}
              options={bannerOptions}
              onChange={(banner) => onChange({ banner })}
            />
            <GroupMenuSub
              label="Tamanho"
              value={size}
              options={sizeOptions}
              onChange={(next) => {
                if (next !== size) onChange({ size: next })
              }}
            />
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="overflow-hidden rounded-lg border border-border">
        {/* Fixed columns line the groups up with each other */}
        <Table aria-labelledby={titleId} className="min-w-176 table-fixed">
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
              <TableHead className="w-32">Estilo</TableHead>
              <TableHead className="w-36">Faixa</TableHead>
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
