/**
 * 內容查詢的起點與共用導覽樹：草稿、片段一律排除
 * Content v3 沒有 v2「預設排除 _draft、_partial」的行為，漏掉條件就會把草稿公開
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { queryPublishedContent } from '~/utils/contentQuery'

/** 記錄查詢條件的假 builder */
function fakeBuilder<T>(result: T) {
  const builder = {
    where: vi.fn(() => builder),
    then: (resolve: (value: T) => unknown) => Promise.resolve(result).then(resolve),
  }
  return builder
}

const { queryCollectionMock, queryCollectionNavigationMock } = vi.hoisted(() => ({
  queryCollectionMock: vi.fn(),
  queryCollectionNavigationMock: vi.fn(),
}))

mockNuxtImport('queryCollection', () => queryCollectionMock)
mockNuxtImport('queryCollectionNavigation', () => queryCollectionNavigationMock)

beforeEach(() => {
  queryCollectionMock.mockReset()
  queryCollectionNavigationMock.mockReset()
})

describe('queryPublishedContent', () => {
  it('查 content 集合，並排除草稿與片段', () => {
    const builder = fakeBuilder([])
    queryCollectionMock.mockReturnValue(builder)

    const result = queryPublishedContent()

    expect(queryCollectionMock).toHaveBeenCalledWith('content')
    expect(builder.where.mock.calls).toEqual([
      ['draft', '=', false],
      ['partial', '=', false],
    ])
    expect(result).toBe(builder)
  })
})

describe('useContentNavigation', () => {
  it('導覽樹帶上 type、sortAnchor 欄位，並排除草稿與片段', async () => {
    const tree = [{ title: 'Content', path: '/content', children: [] }]
    const builder = fakeBuilder(tree)
    queryCollectionNavigationMock.mockReturnValue(builder)

    const { data } = await useContentNavigation()

    expect(queryCollectionNavigationMock).toHaveBeenCalledWith('content', ['type', 'sortAnchor'])
    expect(builder.where.mock.calls).toEqual([
      ['draft', '=', false],
      ['partial', '=', false],
    ])
    expect(data.value).toEqual(tree)
  })
})
