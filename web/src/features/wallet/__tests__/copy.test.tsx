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
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { createInstance } from 'i18next'
import { I18nextProvider, initReactI18next } from 'react-i18next'
import { beforeEach, expect, it, vi } from 'vitest'

import { BillingHistoryDialog } from '@/features/wallet/components/dialogs/billing-history-dialog'
import en from '@/i18n/locales/en.json'
import zh from '@/i18n/locales/zh.json'
import { api } from '@/lib/api'

import { RechargeFormCard } from '../components/recharge-form-card'
import { SubscriptionPlansCard } from '../components/subscription-plans-card'

const i18n = createInstance()

it('lets users select a plan, see its payment methods on the page and confirm the chosen payment', async () => {
  const history = ['expired', 'cancelled'].map((status, index) => ({
    subscription: {
      id: index + 641,
      plan_id: 1,
      status,
      end_time: 1,
      amount_total: 0,
    },
  }))
  vi.spyOn(api, 'get').mockImplementation(async (url) => ({
    data: {
      success: true,
      data: url.endsWith('/plans')
        ? [
            {
              plan: {
                id: 1,
                title: '基础月度套餐',
                total_amount: 25_000_000,
                quota_currency: 'USD',
                price_amount: 100,
                currency: 'CNY',
                duration_unit: 'month',
                duration_value: 1,
              },
            },
            {
              plan: {
                id: 2,
                title: '标准月度套餐',
                total_amount: 100_000_000,
                quota_currency: 'USD',
                price_amount: 300,
                currency: 'CNY',
                duration_unit: 'month',
                duration_value: 1,
              },
            },
          ]
        : { subscriptions: [], all_subscriptions: history },
    },
  }))
  const post = vi
    .spyOn(api, 'post')
    .mockResolvedValue({ data: { message: 'error' } })
  const client = new QueryClient()
  render(
    <QueryClientProvider client={client}>
      <I18nextProvider i18n={i18n}>
        <SubscriptionPlansCard
          topupInfo={{
            enable_online_topup: true,
            enable_stripe_topup: false,
            pay_methods: [
              { type: 'alipay', name: '支付宝' },
              { type: 'wxpay', name: '微信' },
            ],
            min_topup: 1,
            stripe_min_topup: 1,
            amount_options: [],
            discount: {},
          }}
        />
      </I18nextProvider>
    </QueryClientProvider>
  )
  const quota = await screen.findByText('50 美元')
  const price = screen.getByText('支付 100 元')
  expect(
    quota.compareDocumentPosition(price) & Node.DOCUMENT_POSITION_FOLLOWING
  ).toBeTruthy()
  const disclosure = screen.getByRole('button', { name: '历史订阅 (2)' })
  expect(disclosure).toHaveAttribute('aria-expanded', 'false')
  expect(screen.queryByText(/#641/)).toBeNull()
  fireEvent.click(disclosure)
  expect(screen.getByText(/#641/)).toBeVisible()
  expect(screen.getByText(/#642/)).toBeVisible()
  fireEvent.click(disclosure)
  const first = screen.getByRole('button', { name: /基础月度套餐/ })
  const second = screen.getByRole('button', { name: /标准月度套餐/ })
  expect(first).toHaveAttribute('aria-pressed', 'true')
  fireEvent.click(second)
  expect(first).toHaveAttribute('aria-pressed', 'false')
  expect(second).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('button', { name: '支付宝' })).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: '微信' }))
  const dialog = within(await screen.findByRole('dialog'))
  expect(dialog.getByText('标准月度套餐')).toBeVisible()
  expect(dialog.getByText('300 元')).toBeVisible()
  expect(dialog.getByText('微信')).toBeVisible()
  expect(post).not.toHaveBeenCalled()
  await act(async () =>
    fireEvent.click(dialog.getByRole('button', { name: '确认付款' }))
  )
  expect(post).toHaveBeenCalledWith('/api/subscription/epay/pay', {
    plan_id: 2,
    payment_method: 'wxpay',
  })
})

beforeEach(async () => {
  await i18n.use(initReactI18next).init({
    lng: 'zh',
    fallbackLng: false,
    nsSeparator: false,
    resources: { en, zh },
    interpolation: { escapeValue: false },
  })
})

it('translates billing history statuses and updates them when the language changes', async () => {
  vi.spyOn(api, 'get').mockResolvedValue({
    data: {
      success: true,
      data: {
        total: 3,
        items: ['success', 'pending', 'expired'].map((status, id) => ({
          id,
          status,
          amount: 10,
          money: 10,
          trade_no: `order-${id}`,
          payment_method: 'stripe',
          create_time: 1,
        })),
      },
    },
  })
  render(
    <I18nextProvider i18n={i18n}>
      <BillingHistoryDialog open onOpenChange={vi.fn()} />
    </I18nextProvider>
  )
  await screen.findByText('order-0')
  for (const label of ['成功', '待确认', '已过期']) {
    expect(screen.getByText(label)).toBeVisible()
  }
  await act(() => i18n.changeLanguage('en'))
  for (const label of ['Success', 'Pending', 'Expired']) {
    expect(screen.getByText(label)).toBeVisible()
  }
})

it.each([
  { priceRatio: 7.3, paid: '584', saved: '146', full: '146' },
  { priceRatio: 0.000123, paid: '0.0098', saved: '0.0025', full: '0.0025' },
])(
  'translates recharge presets and minimum amount without changing precision at price ratio $priceRatio',
  async ({ priceRatio, paid, saved, full }) => {
    render(
      <I18nextProvider i18n={i18n}>
        <RechargeFormCard
          topupInfo={{
            enable_online_topup: true,
            enable_stripe_topup: false,
            pay_methods: [],
            min_topup: 1,
            stripe_min_topup: 1,
            amount_options: [100, 20],
            discount: {},
          }}
          presetAmounts={[{ value: 100, discount: 0.8 }, { value: 20 }]}
          selectedPreset={null}
          topupAmount={1}
          paymentAmount={priceRatio}
          priceRatio={priceRatio}
          calculating={false}
          paymentLoading={null}
          redemptionCode=''
          redeeming={false}
          onSelectPreset={vi.fn()}
          onTopupAmountChange={vi.fn()}
          onPaymentMethodSelect={vi.fn()}
          onRedemptionCodeChange={vi.fn()}
          onRedeem={vi.fn()}
        />
      </I18nextProvider>
    )
    expect(screen.getByText('额度充值')).toBeVisible()
    expect(screen.getByRole('button', { name: /^100 / })).toHaveTextContent(
      `优惠 20%支付 ${paid} 元 • 节省 ${saved} 元`
    )
    expect(screen.getByRole('button', { name: /^20 / })).toHaveTextContent(
      `20 美元支付 ${full} 元`
    )
    expect(screen.getByPlaceholderText('最低 1')).toBeVisible()
    await act(() => i18n.changeLanguage('en'))
    expect(screen.getByRole('button', { name: /^100 / })).toHaveTextContent(
      `20% OFFPay ${paid} CNY • Save ${saved} CNY`
    )
    expect(screen.getByRole('button', { name: /^20 / })).toHaveTextContent(
      `20 USDPay ${full} CNY`
    )
    expect(screen.getByPlaceholderText('Minimum 1')).toBeVisible()
  }
)
