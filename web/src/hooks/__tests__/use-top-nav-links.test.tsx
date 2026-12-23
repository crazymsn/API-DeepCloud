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
import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it } from 'vitest'

import { useTopNavLinks } from '@/hooks/use-top-nav-links'
import { STATUS_QUERY_KEY } from '@/lib/status-query'

function renderNavLinks(status: Record<string, unknown>) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  client.setQueryData(STATUS_QUERY_KEY, status)

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )

  return renderHook(() => useTopNavLinks(), { wrapper })
}

afterEach(() => {
  localStorage.clear()
})

describe('useTopNavLinks', () => {
  it('places Model Leaderboard, DeepLab and Agent-Link immediately after Model Square and before Rankings', () => {
    const { result } = renderNavLinks({
      model_leaderboard_link: '  https://artificialanalysis.ai/zh/models  ',
      deeplab_link: '  https://deeplab.meding.site  ',
      agent_link: 'https://link.meding.site',
      HeaderNavModules: JSON.stringify({
        home: true,
        console: true,
        pricing: { enabled: true, requireAuth: false },
        rankings: { enabled: true, requireAuth: false },
        docs: true,
        about: true,
      }),
    })

    const titles = result.current.map((link) => link.title)
    const pricingIndex = titles.indexOf('Model Square')
    expect(pricingIndex).toBeGreaterThanOrEqual(0)
    expect(result.current.slice(pricingIndex, pricingIndex + 5)).toEqual([
      { title: 'Model Square', href: '/pricing', requiresAuth: false },
      {
        title: 'Model Leaderboard',
        href: 'https://artificialanalysis.ai/zh/models',
        external: true,
      },
      {
        title: 'DeepLab',
        href: 'https://deeplab.meding.site',
        external: true,
      },
      {
        title: 'Agent-Link',
        href: 'https://link.meding.site',
        external: true,
      },
      { title: 'Rankings', href: '/rankings', requiresAuth: false },
    ])
  })

  it('omits empty or non-HTTP(S) external nav URLs', () => {
    const { result } = renderNavLinks({
      model_leaderboard_link: 'ftp://example.com',
      deeplab_link: 'javascript:alert(1)',
      agent_link: '   ',
    })

    const titles = result.current.map((link) => link.title)
    expect(titles).not.toContain('Model Leaderboard')
    expect(titles).not.toContain('DeepLab')
    expect(titles).not.toContain('Agent-Link')
  })
})
