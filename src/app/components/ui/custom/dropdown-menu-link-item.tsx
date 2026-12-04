'use client'

import { Menu as MenuPrimitive } from '@base-ui/react/menu'
import { cn } from 'cn'

export const DropdownMenuLinkItem = ({
  className,
  closeOnClick = true,
  ...props
}: MenuPrimitive.LinkItem.Props) => (
  <MenuPrimitive.LinkItem
    data-slot="dropdown-menu-link-item"
    closeOnClick={closeOnClick}
    className={cn(
      "relative flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
      className
    )}
    {...props}
  />
)
