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
import type { TFunction } from 'i18next'
import { expect, test } from 'vitest'

import {
  DEFAULT_CURRENCY_CONFIG,
  useSystemConfigStore,
} from '@/stores/system-config-store'

import {
  formatPlanPrice,
  formatPlanQuota,
  formValuesToPlanPayload,
  PLAN_FORM_DEFAULTS,
  planToFormValues,
} from '../lib'
import { subscriptionPlanSchema } from '../types'

test('preserves a CNY payment price and USD quota with a custom internal quota unit', () => {
  const previousCurrency = useSystemConfigStore.getState().config.currency
  useSystemConfigStore.getState().setConfig({
    currency: {
      ...DEFAULT_CURRENCY_CONFIG,
      quotaDisplayType: 'CNY',
      quotaPerUnit: 100_000,
      usdExchangeRate: 7.3,
    },
  })
  try {
    const values = {
      ...PLAN_FORM_DEFAULTS,
      title: 'Monthly plan',
      price_amount: 100,
      currency: 'CNY',
      price_exchange_rate: 7.3,
      total_amount: 50,
    }
    const plan = subscriptionPlanSchema.parse({
      ...formValuesToPlanPayload(values).plan,
      id: 1,
    })
    expect(plan.total_amount).toBe(5_000_000)
    expect(planToFormValues(plan)).toEqual(values)
    expect(formatPlanPrice(plan)).toBe('100 CNY')
    expect(
      formatPlanQuota(plan, ((key: string) =>
        key === 'US dollars' ? 'USD' : key) as TFunction)
    ).toBe('50 USD')
  } finally {
    useSystemConfigStore.getState().setConfig({ currency: previousCurrency })
  }
})
