import { ArrowDown, ArrowUp, Copy, Trash2 } from 'lucide-react'

import { Badge } from '@/app/components/ui/shadcn/badge'
import { Button } from '@/app/components/ui/shadcn/button'
import {
  Field,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet
} from '@/app/components/ui/shadcn/field'
import { Input } from '@/app/components/ui/shadcn/input'
import {
  describeSignSize,
  getModeChanges,
  getSignSizeError,
  sheetOrientations,
  SIGN_SIZE_LIMITS,
  signLayouts,
  type SignSizeDraft,
  type SignSizeField,
  signSizeModes
} from '@/models/sign/size'

import { ChoiceToggle } from './choice-toggle'
import { MeasureField } from './measure-field'

export const getSizeLabel = (size: SignSizeDraft, number: number) =>
  size.name.trim() || `Tamanho ${number}`

export const getSizeFieldId = (id: string, field: SignSizeField) =>
  `${id}-${field}`

type SizeCardProps = {
  id: string
  number: number
  size: SignSizeDraft
  // The saved sign list prints it, so it can't be removed
  inUse: boolean
  canRemove: boolean
  // Below the limit of sizes
  canAdd: boolean
  // What says why adding is off at the limit
  limitHintId: string
  isFirst: boolean
  isLast: boolean
  error: { field: SignSizeField; message: string } | undefined
  onChange: (changes: Partial<SignSizeDraft>) => void
  onMove: (offset: -1 | 1) => void
  onDuplicate: () => void
  onRemove: () => void
  onPreview: () => void
}

export const SizeCard = ({
  id,
  number,
  size,
  inUse,
  canRemove,
  canAdd,
  limitHintId,
  isFirst,
  isLast,
  error,
  onChange,
  onMove,
  onDuplicate,
  onRemove,
  onPreview
}: SizeCardProps) => {
  const label = getSizeLabel(size, number)
  const fieldError = (field: SignSizeField) =>
    error?.field === field ? error.message : undefined
  const nameError = fieldError('name')
  const valid = !getSignSizeError(size)
  const getRemoveHint = () => {
    if (inUse) {
      return 'Em uso na lista de placas: mude o tamanho delas antes de excluir.'
    }
    if (!canRemove) return 'É preciso ter pelo menos um tamanho.'
  }
  const removeHint = getRemoveHint()

  return (
    <li
      className="rounded-lg border border-border bg-card p-4"
      onFocusCapture={onPreview}
      onPointerDown={onPreview}
    >
      <FieldSet className="gap-5">
        <FieldLegend className="sr-only">{label}</FieldLegend>
        <div className="flex flex-wrap items-start gap-3">
          <Field
            className="min-w-48 flex-1"
            data-invalid={nameError ? true : undefined}
          >
            <FieldLabel htmlFor={getSizeFieldId(id, 'name')}>
              Nome do tamanho {number}
            </FieldLabel>
            <Input
              id={getSizeFieldId(id, 'name')}
              autoComplete="off"
              maxLength={SIGN_SIZE_LIMITS.nameLength}
              aria-invalid={nameError ? true : undefined}
              aria-describedby={nameError ? `${id}-name-error` : undefined}
              value={size.name}
              onChange={(event) => onChange({ name: event.target.value })}
            />
            {nameError && (
              <FieldError id={`${id}-name-error`}>{nameError}</FieldError>
            )}
          </Field>
          <div className="flex gap-1 pt-6">
            <Button
              id={`${id}-up`}
              variant="ghost"
              size="icon"
              aria-label={`Subir ${label}`}
              disabled={isFirst}
              focusableWhenDisabled
              onClick={() => onMove(-1)}
            >
              <ArrowUp aria-hidden />
            </Button>
            <Button
              id={`${id}-down`}
              variant="ghost"
              size="icon"
              aria-label={`Descer ${label}`}
              disabled={isLast}
              focusableWhenDisabled
              onClick={() => onMove(1)}
            >
              <ArrowDown aria-hidden />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Duplicar ${label}`}
              aria-describedby={canAdd ? undefined : limitHintId}
              disabled={!canAdd}
              focusableWhenDisabled
              onClick={onDuplicate}
            >
              <Copy aria-hidden />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Excluir ${label}`}
              aria-describedby={removeHint ? `${id}-remove-hint` : undefined}
              disabled={!canRemove || inUse}
              focusableWhenDisabled
              onClick={onRemove}
            >
              <Trash2 aria-hidden />
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-4">
          <ChoiceToggle
            label="Folha"
            value={size.orientation}
            options={sheetOrientations}
            onChange={(orientation) => onChange({ orientation })}
          />
          <ChoiceToggle
            label="Tamanho da placa"
            value={size.mode}
            options={signSizeModes}
            onChange={(mode) => onChange(getModeChanges(size, mode))}
          />
        </div>

        <div className="flex flex-wrap items-start gap-4">
          {size.mode === 'grid' ? (
            <>
              <MeasureField
                id={getSizeFieldId(id, 'columns')}
                label="Colunas"
                integer
                value={size.columns}
                error={fieldError('columns')}
                onChange={(columns) => onChange({ columns })}
              />
              <MeasureField
                id={getSizeFieldId(id, 'rows')}
                label="Linhas"
                integer
                value={size.rows}
                error={fieldError('rows')}
                onChange={(rows) => onChange({ rows })}
              />
            </>
          ) : (
            <>
              <MeasureField
                id={getSizeFieldId(id, 'width')}
                label="Largura (mm)"
                value={size.width}
                error={fieldError('width')}
                onChange={(width) => onChange({ width })}
              />
              <MeasureField
                id={getSizeFieldId(id, 'height')}
                label="Altura (mm)"
                value={size.height}
                error={fieldError('height')}
                onChange={(height) => onChange({ height })}
              />
            </>
          )}
          <MeasureField
            id={getSizeFieldId(id, 'padding')}
            label="Margem interna (mm)"
            value={size.padding}
            error={fieldError('padding')}
            onChange={(padding) => onChange({ padding })}
          />
          <ChoiceToggle
            label="Disposição"
            value={size.layout}
            options={signLayouts}
            description={
              size.layout === 'box'
                ? 'Texto em cima, preço embaixo.'
                : 'Texto à esquerda, preço à direita.'
            }
            onChange={(layout) => onChange({ layout })}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span>
            {valid ? describeSignSize(size) : 'Confira as medidas da placa.'}
          </span>
          {inUse && <Badge variant="secondary">Em uso</Badge>}
          {removeHint && <span id={`${id}-remove-hint`}>{removeHint}</span>}
        </div>
      </FieldSet>
    </li>
  )
}
