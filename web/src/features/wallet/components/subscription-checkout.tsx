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
import { Loader2, WalletCards } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { Dialog } from '@/components/dialog'
import { GroupBadge } from '@/components/group-badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  paySubscriptionStripe,
  paySubscriptionCreem,
  paySubscriptionEpay,
  paySubscriptionWaffoPancake,
  paySubscriptionBalance,
} from '@/features/subscriptions/api'
import {
  formatDuration,
  formatPlanPrice,
  formatPlanQuota,
  formatResetPeriod,
} from '@/features/subscriptions/lib'
import type { SubscriptionPlan } from '@/features/subscriptions/types'
import { useSystemConfig } from '@/hooks/use-system-config'
import { formatQuota } from '@/lib/format'
import { handleServerError } from '@/lib/handle-server-error'
import { DEFAULT_CURRENCY_CONFIG } from '@/stores/system-config-store'

import { submitPaymentForm } from '../lib/payment'
import { getPaymentIcon } from '../lib/ui'
import {
  WalletPaymentMethodButton,
  walletPaymentGridClassName,
} from './wallet-payment-options'

interface PaymentMethod {
  type: string
  name?: string
  icon?: string
}

interface Props {
  plan: SubscriptionPlan
  enableStripe?: boolean
  enableCreem?: boolean
  enableWaffoPancake?: boolean
  enableOnlineTopUp?: boolean
  epayMethods?: PaymentMethod[]
  userQuota?: number
  onPaymentSubmitted: (paidWithBalance: boolean) => void
}

type CheckoutMethod = {
  id: string
  name: string
  icon: ReactNode
  pay: () => Promise<void>
  disabledReason?: string
}

export function SubscriptionCheckout(props: Props) {
  const { t } = useTranslation()
  const { currency } = useSystemConfig()
  const [paying, setPaying] = useState(false)
  const [selectedMethodId, setSelectedMethodId] = useState<string>()
  const plan = props.plan

  const hasStripe = props.enableStripe && !!plan.stripe_price_id
  const hasCreem = props.enableCreem && !!plan.creem_product_id
  const hasWaffoPancake =
    props.enableWaffoPancake &&
    !!plan.waffo_pancake_product_id &&
    (!plan.currency || plan.currency === 'USD')
  const quotaPerUnit =
    currency?.quotaPerUnit && currency.quotaPerUnit > 0
      ? currency.quotaPerUnit
      : DEFAULT_CURRENCY_CONFIG.quotaPerUnit
  const balanceCost = Math.max(
    0,
    Math.ceil(
      (Number(plan.price_amount || 0) /
        Math.max(Number(plan.price_exchange_rate || 1), 0.00000001)) *
        quotaPerUnit
    )
  )
  const userQuota = Math.max(0, Number(props.userQuota || 0))
  const allowBalancePay = plan.allow_balance_pay !== false
  const insufficientBalance = userQuota < balanceCost
  const finishCheckout = (paidWithBalance = false) => {
    setSelectedMethodId(undefined)
    props.onPaymentSubmitted(paidWithBalance)
  }

  const handlePayStripe = async () => {
    setPaying(true)
    try {
      const res = await paySubscriptionStripe({ plan_id: plan.id })
      if (res.message === 'success' && res.data?.pay_link) {
        window.open(res.data.pay_link, '_blank')
        toast.success(t('Payment page opened'))
        finishCheckout()
      } else {
        handleServerError(res, t('Payment request failed'))
      }
    } catch (error) {
      handleServerError(error, t('Payment request failed'))
    } finally {
      setPaying(false)
    }
  }

  const handlePayCreem = async () => {
    setPaying(true)
    try {
      const res = await paySubscriptionCreem({ plan_id: plan.id })
      if (res.message === 'success' && res.data?.checkout_url) {
        window.open(res.data.checkout_url, '_blank')
        toast.success(t('Payment page opened'))
        finishCheckout()
      } else {
        handleServerError(res, t('Payment request failed'))
      }
    } catch (error) {
      handleServerError(error, t('Payment request failed'))
    } finally {
      setPaying(false)
    }
  }

  // In-tab redirect (not window.open) — user-gesture context is lost
  // across the await, so a popup would be blocked. Same as the wallet hook.
  const handlePayWaffoPancake = async () => {
    setPaying(true)
    try {
      const res = await paySubscriptionWaffoPancake({ plan_id: plan.id })
      if (res.message === 'success' && res.data?.checkout_url) {
        toast.success(t('Redirecting to payment page...'))
        window.location.href = res.data.checkout_url
      } else {
        handleServerError(res, t('Payment request failed'))
      }
    } catch (error) {
      handleServerError(error, t('Payment request failed'))
    } finally {
      setPaying(false)
    }
  }

  const handlePayEpay = async (paymentMethod: string) => {
    setPaying(true)
    try {
      const res = await paySubscriptionEpay({
        plan_id: plan.id,
        payment_method: paymentMethod,
      })
      if (res.message === 'success' && res.url) {
        submitPaymentForm(res.url, res.data ?? {})
        toast.success(t('Payment initiated'))
        finishCheckout()
      } else {
        handleServerError(res, t('Payment request failed'))
      }
    } catch (error) {
      handleServerError(error, t('Payment request failed'))
    } finally {
      setPaying(false)
    }
  }

  const handlePayBalance = async () => {
    if (!allowBalancePay || insufficientBalance) return
    setPaying(true)
    try {
      const res = await paySubscriptionBalance({ plan_id: plan.id })
      if (res.success) {
        toast.success(t('Subscription purchased successfully'))
        finishCheckout(true)
      } else {
        handleServerError(res, t('Payment request failed'))
      }
    } catch (error) {
      handleServerError(error, t('Payment request failed'))
    } finally {
      setPaying(false)
    }
  }

  const methods: CheckoutMethod[] = []
  if (props.enableOnlineTopUp) {
    for (const method of props.epayMethods ?? []) {
      methods.push({
        id: `epay:${method.type}`,
        name: method.name || method.type,
        icon: getPaymentIcon(method.type, 'size-4', method.icon, method.name),
        pay: () => handlePayEpay(method.type),
      })
    }
  }
  for (const provider of [
    { enabled: hasStripe, id: 'stripe', name: 'Stripe', pay: handlePayStripe },
    { enabled: hasCreem, id: 'creem', name: 'Creem', pay: handlePayCreem },
    {
      enabled: hasWaffoPancake,
      id: 'waffo_pancake',
      name: 'Waffo Pancake',
      pay: handlePayWaffoPancake,
    },
  ]) {
    if (provider.enabled) {
      methods.push({ ...provider, icon: getPaymentIcon(provider.id, 'size-4') })
    }
  }
  if (allowBalancePay) {
    methods.push({
      id: 'balance',
      name: t('Pay with Balance'),
      icon: <WalletCards className='size-4' />,
      pay: handlePayBalance,
      disabledReason: insufficientBalance
        ? t('Insufficient balance')
        : undefined,
    })
  }
  const selectedMethod = methods.find(
    (method) => method.id === selectedMethodId
  )
  const payingWithBalance = selectedMethod?.id === 'balance'
  const resetPeriod = formatResetPeriod(plan, t)
  const details = [
    { label: t('Plan Name'), value: plan.title },
    { label: t('Plan Quota'), value: formatPlanQuota(plan, t) },
    { label: t('Validity Period'), value: formatDuration(plan, t) },
  ]
  if (resetPeriod !== t('No Reset')) {
    details.push({ label: t('Reset Period'), value: resetPeriod })
  }
  if (plan.max_purchase_per_user > 0) {
    details.push({
      label: t('Purchase Limit'),
      value: String(plan.max_purchase_per_user),
    })
  }
  if (payingWithBalance) {
    details.push({
      label: t('Available Balance'),
      value: formatQuota(userQuota),
    })
  }

  return (
    <>
      <div className='space-y-2.5 sm:space-y-3'>
        <Label className='text-muted-foreground text-xs font-medium tracking-wider uppercase'>
          {t('Payment Method')}
        </Label>
        {methods.length > 0 ? (
          <div
            className={walletPaymentGridClassName}
            role='group'
            aria-label={t('Payment Method')}
          >
            {methods.map((method) => (
              <WalletPaymentMethodButton
                key={method.id}
                icon={method.icon}
                detail={method.disabledReason}
                disabled={paying || Boolean(method.disabledReason)}
                onClick={() => setSelectedMethodId(method.id)}
              >
                {method.name}
              </WalletPaymentMethodButton>
            ))}
          </div>
        ) : (
          <Alert>
            <AlertDescription>
              {t('No payment methods available. Please contact administrator.')}
            </AlertDescription>
          </Alert>
        )}
      </div>

      <Dialog
        open={Boolean(selectedMethod)}
        onOpenChange={(open) => {
          if (!open && !paying) setSelectedMethodId(undefined)
        }}
        title={t('Confirm Payment')}
        description={t('Review your payment details')}
        contentClassName='max-sm:w-[calc(100vw-1.5rem)] sm:max-w-md'
        titleClassName='text-xl font-semibold'
        footer={
          <>
            <Button
              variant='outline'
              disabled={paying}
              onClick={() => setSelectedMethodId(undefined)}
            >
              {t('Cancel')}
            </Button>
            <Button
              disabled={
                paying ||
                !selectedMethod ||
                Boolean(selectedMethod.disabledReason)
              }
              onClick={() => void selectedMethod?.pay()}
            >
              {paying && <Loader2 className='size-4 animate-spin' />}
              {t('Confirm Payment')}
            </Button>
          </>
        }
      >
        {plan.subtitle && (
          <p className='text-muted-foreground mb-3 text-sm'>{plan.subtitle}</p>
        )}
        <dl className='space-y-3 text-sm sm:space-y-4'>
          {details.map((detail) => (
            <div
              key={detail.label}
              className='flex items-baseline justify-between gap-4'
            >
              <dt className='text-muted-foreground'>{detail.label}</dt>
              <dd className='text-end font-medium break-words'>
                {detail.value}
              </dd>
            </div>
          ))}
          {plan.upgrade_group && (
            <div className='flex items-center justify-between gap-4'>
              <dt className='text-muted-foreground'>{t('Upgrade Group')}</dt>
              <dd>
                <GroupBadge group={plan.upgrade_group} />
              </dd>
            </div>
          )}
          <div className='flex items-baseline justify-between gap-4'>
            <dt className='text-muted-foreground'>{t('You Pay')}</dt>
            <dd className='text-xl font-semibold'>
              {payingWithBalance
                ? formatQuota(balanceCost)
                : formatPlanPrice(plan, t)}
            </dd>
          </div>
          {selectedMethod && (
            <div className='flex items-center justify-between gap-4 border-t pt-3'>
              <dt className='text-muted-foreground'>{t('Payment Method')}</dt>
              <dd className='flex items-center gap-2 font-medium'>
                <span aria-hidden='true'>{selectedMethod.icon}</span>
                {selectedMethod.name}
              </dd>
            </div>
          )}
        </dl>
      </Dialog>
    </>
  )
}
