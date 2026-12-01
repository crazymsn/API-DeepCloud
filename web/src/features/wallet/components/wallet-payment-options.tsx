/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import type { ComponentProps, ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export const walletPaymentGridClassName =
  'grid grid-cols-2 gap-1.5 sm:gap-3 lg:grid-cols-3'

// The side-by-side wallet cards share header, selection, payment, and detail rows.
export const walletAlignedCardClassName =
  'xl:row-span-4 xl:grid xl:grid-rows-subgrid'
export const walletAlignedContentClassName =
  'xl:row-span-3 xl:grid xl:grid-rows-subgrid xl:items-start'

type AmountOptionProps = ComponentProps<typeof Button> & { selected: boolean }

export function WalletAmountOption({
  selected,
  className,
  ...props
}: AmountOptionProps) {
  return (
    <Button
      {...props}
      variant='outline'
      aria-pressed={selected}
      className={cn(
        'flex min-h-16 min-w-0 flex-col items-start rounded-lg px-3 py-2.5 text-left whitespace-normal sm:min-h-[72px] sm:p-4',
        selected
          ? 'border-foreground bg-foreground/5 dark:border-foreground dark:bg-foreground/10'
          : 'border-muted',
        className
      )}
    />
  )
}

type PaymentMethodButtonProps = ComponentProps<typeof Button> & {
  icon: ReactNode
  detail?: string
}

export function WalletPaymentMethodButton({
  icon,
  detail,
  children,
  className,
  ...props
}: PaymentMethodButtonProps) {
  return (
    <Button
      {...props}
      variant='outline'
      className={cn(
        'min-h-14 min-w-0 justify-start gap-2 rounded-lg px-3 py-2 text-left',
        className
      )}
    >
      <span aria-hidden='true' className='shrink-0'>
        {icon}
      </span>
      <span className='flex min-w-0 flex-col items-start gap-0.5'>
        <span className='max-w-full truncate'>{children}</span>
        {detail && (
          <span className='text-muted-foreground max-w-full truncate text-[11px] leading-4 font-normal'>
            {detail}
          </span>
        )}
      </span>
    </Button>
  )
}
