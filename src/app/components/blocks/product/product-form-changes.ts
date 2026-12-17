import { isSameCodeSet } from '@/models/product/product'

export type ProductFormValues = {
  description: string
  unit: string
  voiceText: string
  signName: string
  signBrand: string
  signUnit: string
  codes: string[]
  // A photo picked in the form, an upload or a catalog image
  newPhoto: boolean
}

export const hasProductFormChanges = (
  initial: ProductFormValues,
  current: ProductFormValues
) =>
  current.newPhoto ||
  initial.description.trim() !== current.description.trim() ||
  initial.unit.trim() !== current.unit.trim() ||
  initial.voiceText.trim() !== current.voiceText.trim() ||
  initial.signName.trim() !== current.signName.trim() ||
  initial.signBrand.trim() !== current.signBrand.trim() ||
  initial.signUnit.trim() !== current.signUnit.trim() ||
  !isSameCodeSet(initial.codes, current.codes)

// What the server stores for a sign field: blank when it follows the description or unit
export const getSavedSignText = (value: string | null, fallback: string) =>
  value === null || value.trim() === fallback.trim() ? '' : value

// Values as getSavedSignText leaves them, so a sign text that follows the product counts as blank
export const hasCustomSignText = ({
  signName,
  signBrand,
  signUnit
}: Pick<ProductFormValues, 'signName' | 'signBrand' | 'signUnit'>) =>
  [signName, signBrand, signUnit].some((value) => value.trim() !== '')
