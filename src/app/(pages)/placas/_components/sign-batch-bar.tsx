'use client'

import { Trash2, X } from 'lucide-react'
import { useId, useState } from 'react'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@/app/components/ui/shadcn/alert-dialog'
import { Button } from '@/app/components/ui/shadcn/button'
import { Field, FieldLabel } from '@/app/components/ui/shadcn/field'
import { Input } from '@/app/components/ui/shadcn/input'
import type { PosterTemplate } from '@/models/poster/poster'
import { getSignProfileKey, type SignProfile } from '@/models/sign/profile'
import { getSignKindChanges } from '@/models/sign/sign'
import {
  describeSignCount,
  getCommonKind,
  getCommonProfile,
  getCommonValue,
  SIGN_MAX_COPIES,
  type SignChanges,
  type SignItem
} from '@/models/sign/sign-list'
import type { SignSize } from '@/models/sign/size'

import { parseCopies } from './copies-field'
import { SignTemplateSelect } from './sign-look-fields'
import { getSizeOptions, kindOptions, SignSelect } from './sign-select'

const MIXED = 'Vários'

type CopiesBatchProps = {
  copies: number | null
  onApply: (copies: number) => void
}

const CopiesBatch = ({ copies, onApply }: CopiesBatchProps) => {
  const id = useId()
  const [text, setText] = useState(copies === null ? '' : String(copies))
  const parsed = parseCopies(text)

  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        if (parsed !== undefined) onApply(parsed)
      }}
    >
      <Field className="w-20">
        <FieldLabel htmlFor={id}>Cópias</FieldLabel>
        <Input
          id={id}
          type="number"
          min={1}
          max={SIGN_MAX_COPIES}
          placeholder={MIXED}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </Field>
      <Button
        type="submit"
        variant="outline"
        disabled={parsed === undefined}
        focusableWhenDisabled
      >
        Aplicar
      </Button>
    </form>
  )
}

const NO_PROFILE = 'nenhum'

const toProfileValue = (profile: SignProfile | null) =>
  profile ? getSignProfileKey(profile) : NO_PROFILE

type SignBatchBarProps = {
  signs: SignItem[]
  sizes: SignSize[]
  templates: PosterTemplate[]
  // This browser's profiles and the list's, each once
  profileOptions: { profile: SignProfile; label: string }[]
  // Changes with the selection, so the copies field starts again from what it shares
  selectionId: string
  onChange: (changes: SignChanges) => void
  onRemove: () => void
  onClear: () => void
}

export const SignBatchBar = ({
  signs,
  sizes,
  templates,
  profileOptions,
  selectionId,
  onChange,
  onRemove,
  onClear
}: SignBatchBarProps) => {
  const count = describeSignCount(signs.length)
  const commonProfile = getCommonProfile(signs)
  const profiles = [
    ...profileOptions.map(({ profile, label }) => ({
      value: toProfileValue(profile),
      label,
      profile
    })),
    { value: NO_PROFILE, label: 'Sem perfil', profile: null }
  ]

  return (
    <div
      role="region"
      aria-label="Alterar as placas selecionadas"
      className="sticky bottom-4 z-10 flex flex-wrap items-end gap-3 rounded-lg border border-border bg-background p-3 shadow-sm"
    >
      <div className="flex basis-full items-center justify-between gap-2">
        <p className="text-sm font-medium">
          {signs.length === 1
            ? '1 placa selecionada'
            : `${signs.length} placas selecionadas`}
        </p>
        <Button variant="ghost" size="sm" onClick={onClear}>
          <X data-icon="inline-start" aria-hidden />
          Limpar seleção
        </Button>
      </div>
      <SignSelect
        label="Estilo"
        value={getCommonKind(signs)}
        placeholder={MIXED}
        options={kindOptions}
        onChange={(kind) => onChange(getSignKindChanges(kind))}
        className="w-32"
      />
      <SignSelect
        label="Tamanho"
        value={getCommonValue(signs, 'size')}
        placeholder={MIXED}
        options={getSizeOptions(sizes)}
        onChange={(size) => onChange({ size })}
        className="w-56"
      />
      <SignTemplateSelect
        templates={templates}
        value={getCommonValue(signs, 'templateId')}
        placeholder={MIXED}
        onChange={(templateId) => onChange({ templateId })}
        className="w-36"
      />
      <SignSelect
        label="Perfil"
        value={
          commonProfile === undefined ? null : toProfileValue(commonProfile)
        }
        placeholder={MIXED}
        options={profiles}
        onChange={(value) => {
          const option = profiles.find((candidate) => candidate.value === value)
          if (option) onChange({ profile: option.profile })
        }}
        className="w-40"
      />
      <CopiesBatch
        key={selectionId}
        copies={getCommonValue(signs, 'copies')}
        onApply={(copies) => onChange({ copies })}
      />
      <AlertDialog>
        <AlertDialogTrigger render={<Button variant="outline" />}>
          <Trash2 data-icon="inline-start" aria-hidden />
          Remover
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {signs.length === 1 ? 'Remover 1 placa?' : `Remover ${count}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {signs.length === 1
                ? 'A placa selecionada sai da lista.'
                : 'As placas selecionadas saem da lista.'}{' '}
              Os produtos continuam cadastrados.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={onRemove}>
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
