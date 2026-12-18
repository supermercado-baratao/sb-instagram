'use client'

import { ChevronDown, Pencil, Plus, Trash2, UserRound } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/app/components/ui/shadcn/alert-dialog'
import { Button } from '@/app/components/ui/shadcn/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/app/components/ui/shadcn/dropdown-menu'
import type { useSignProfiles } from '@/app/hooks/use-sign-profiles'
import type { StoreFont } from '@/models/font/font'
import type { SavedSignProfile } from '@/models/sign/profile'

import { ProfileDialog } from './profile-dialog'

const NO_PROFILE = 'nenhum'

const STORAGE_ERROR =
  'Não foi possível guardar o perfil neste navegador. Confira se ele permite guardar dados do site.'

// Stays until closed, like every error toast
const fail = () => toast.error(STORAGE_ERROR, { duration: Infinity })

type ProfileDialogName = 'create' | 'edit' | 'delete'

type ProfileMenuProps = {
  profiles: ReturnType<typeof useSignProfiles>
  fonts: StoreFont[]
  disabled: boolean
}

// Who is making the signs, kept in this browser: each sign added takes a copy of it (#172)
export const ProfileMenu = ({
  profiles,
  fonts,
  disabled
}: ProfileMenuProps) => {
  const [dialog, setDialog] = useState<ProfileDialogName>()
  // Remounts the form each time it opens, so it starts from the profile it edits
  const [opening, setOpening] = useState(0)
  // Kept while its dialog closes, since the current profile is gone once deleted
  const [target, setTarget] = useState<SavedSignProfile>()
  const trigger = useRef<HTMLButtonElement>(null)
  const { current } = profiles

  const openDialog = (name: ProfileDialogName) => {
    setOpening((count) => count + 1)
    setTarget(name === 'create' ? undefined : current)
    setDialog(name)
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          ref={trigger}
          render={<Button variant="ghost" size="sm" />}
          disabled={disabled}
        >
          <UserRound data-icon="inline-start" aria-hidden />
          {current ? `Perfil: ${current.name}` : 'Sem perfil'}
          <ChevronDown data-icon="inline-end" aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          className="w-auto"
          // Unmounting after its exit animation, the menu would take the focus from the open dialog
          finalFocus={() => !dialog}
        >
          <DropdownMenuRadioGroup
            value={current?.id ?? NO_PROFILE}
            onValueChange={(id: string) => {
              if (!profiles.select(id === NO_PROFILE ? null : id)) fail()
            }}
          >
            <DropdownMenuLabel>Quem faz as placas</DropdownMenuLabel>
            {profiles.profiles.map(({ id, name }) => (
              <DropdownMenuRadioItem key={id} value={id} closeOnClick>
                {name}
              </DropdownMenuRadioItem>
            ))}
            <DropdownMenuRadioItem value={NO_PROFILE} closeOnClick>
              Sem perfil (fontes padrão)
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={() => openDialog('create')}>
              <Plus aria-hidden />
              Novo perfil…
            </DropdownMenuItem>
            {current && (
              <>
                <DropdownMenuItem onClick={() => openDialog('edit')}>
                  <Pencil aria-hidden />
                  Editar {current.name}…
                </DropdownMenuItem>
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => openDialog('delete')}
                >
                  <Trash2 aria-hidden />
                  Excluir {current.name}…
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <ProfileDialog
        key={opening}
        open={dialog === 'create' || dialog === 'edit'}
        onOpenChange={(open) => {
          if (!open) setDialog(undefined)
        }}
        profile={target}
        otherNames={profiles.profiles
          .filter(({ id }) => id !== target?.id)
          .map(({ name }) => name)}
        fonts={fonts}
        finalFocus={trigger}
        onSave={(profile) => {
          const saved = target
            ? profiles.update({ ...profile, id: target.id })
            : profiles.create(profile)
          if (!saved) {
            fail()
            return
          }
          setDialog(undefined)
          toast.success(
            target
              ? `Perfil ${profile.name} salvo. As próximas placas saem com ele.`
              : `Perfil ${profile.name} criado. As próximas placas saem com ele.`
          )
        }}
      />

      <AlertDialog
        open={dialog === 'delete'}
        onOpenChange={(open) => {
          if (!open) setDialog(undefined)
        }}
      >
        <AlertDialogContent finalFocus={trigger}>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Excluir o perfil {target?.name}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              O perfil sai deste navegador. As placas que já estão na lista
              continuam com o nome e as fontes dele.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (!target) return
                if (!profiles.remove(target.id)) {
                  fail()
                  return
                }
                setDialog(undefined)
                toast.success(`Perfil ${target.name} excluído.`)
              }}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
