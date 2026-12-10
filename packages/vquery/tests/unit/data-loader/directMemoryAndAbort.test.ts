import { rstest } from '@rstest/core'
import { DatasetSourceBuilder, IndexedDBAdapter, VQuery } from '../../../src/browser'
import { loadRows } from '../../../src/dataset/source/loadRows'
import type { DatasetColumn } from '../../../src/types'

const columns: DatasetColumn[] = [
  { name: 'region', type: 'string' },
  { name: 'sales', type: 'number' },
]

describe('in-memory direct loading, 2D row tuples, chunking, and AbortSignal', () => {
  it('loads TidyDatum[] without calling JSON.stringify or Blob.text() on the InMemory fast path', async () => {
    const stringifySpy = rstest.spyOn(JSON, 'stringify')
    const vquery = new VQuery()
    await vquery.createDataset('direct_json', columns, {
      type: 'json',
      rawDataset: [
        { region: 'East', sales: 10 },
        { region: 'West', sales: '20' },
      ],
    })
    const dataset = await vquery.connectDataset('direct_json')
    expect(stringifySpy).not.toHaveBeenCalled()

    const result = await dataset.query({
      select: ['region', { field: 'sales', alias: 'total', aggr: { func: 'sum' } }],
      groupBy: ['region'],
      orderBy: [{ field: 'region', order: 'asc' }],
    })
    expect(result.dataset).toEqual([
      { region: 'East', total: 10 },
      { region: 'West', total: 20 },
    ])
    await vquery.close()
    stringifySpy.mockRestore()
  })

  it('loads 2D row arrays (type: rows) directly and lazily materializes blob only on demand', async () => {
    const stringifySpy = rstest.spyOn(JSON, 'stringify')
    const rawRows = [
      ['East', 10],
      ['West', 25],
      ['', ''],
    ]
    const source = await DatasetSourceBuilder.from({ type: 'rows', rawDataset: rawRows }).build()
    expect(source.rows).toBe(rawRows)
    expect(stringifySpy).not.toHaveBeenCalled()

    const loaded = await loadRows(source, columns, { chunkSize: 2 })
    expect(loaded).toEqual([
      { region: 'East', sales: 10 },
      { region: 'West', sales: 25 },
      { region: '', sales: null },
    ])
    expect(stringifySpy).not.toHaveBeenCalled()

    // Lazy blob materialization caches the Blob
    const blob1 = source.blob
    const blob2 = source.blob
    expect(blob1).toBe(blob2)
    expect(stringifySpy).toHaveBeenCalledTimes(1)
    expect(await blob1.text()).toBe('[["East",10],["West",25],["",""]]')

    // Blob-only rows source (e.g. after reading back from IndexedDB)
    expect(await loadRows({ type: 'rows', blob: new Blob([JSON.stringify(rawRows)]) }, columns)).toEqual(loaded)
    expect(await loadRows({ type: 'rows', blob: new Blob(['']) }, columns)).toEqual([])

    await expect(DatasetSourceBuilder.from({ type: 'rows', rawDataset: 'not-an-array' }).build()).rejects.toThrow(
      'Rows dataset must be a 2D array',
    )
    await expect(
      DatasetSourceBuilder.from({ type: 'rows', rawDataset: ['East', 'West'] as any }).build(),
    ).rejects.toThrow('Rows dataset must be a 2D array')
    await expect(loadRows({ type: 'rows', blob: new Blob(['{}']) }, columns)).rejects.toThrow(
      'Rows dataset must be a 2D array',
    )
    await expect(loadRows({ type: 'rows', rows: ['bad'] as any, blob: new Blob(['[]']) }, columns)).rejects.toThrow(
      'Rows dataset must be a 2D array',
    )
    // Fractional / invalid chunkSize values do not crash
    expect(await loadRows(source, columns, { chunkSize: 1.5 })).toEqual(loaded)
    expect(await loadRows(source, columns, { chunkSize: 0.5 })).toEqual(loaded)
    stringifySpy.mockRestore()
  })

  it('supports chunked async loading and AbortSignal across lifecycle and queries', async () => {
    const vquery = new VQuery()
    const aborted = new AbortController()
    aborted.abort(new Error('cancelled'))

    await expect(
      vquery.createDataset('aborted', columns, { type: 'rows', rawDataset: [['East', 1]] }, { signal: aborted.signal }),
    ).rejects.toThrow('cancelled')

    await vquery.createDataset('orders', columns, {
      type: 'rows',
      rawDataset: [
        ['East', 1],
        ['West', 2],
        ['North', 3],
      ],
    })
    await expect(
      vquery.updateDatasetSource(
        'orders',
        columns,
        { type: 'rows', rawDataset: [['East', 1]] },
        { signal: aborted.signal },
      ),
    ).rejects.toThrow('cancelled')
    await expect(vquery.connectDataset('orders', undefined, undefined, { signal: aborted.signal })).rejects.toThrow(
      'cancelled',
    )

    const dataset = await vquery.connectDataset('orders', undefined, undefined, { chunkSize: 2 })
    const okController = new AbortController()
    const result = await dataset.query({ select: ['region', 'sales'] }, { signal: okController.signal })
    expect(result.dataset).toHaveLength(3)

    await expect(dataset.query({ select: ['region'] }, { signal: aborted.signal })).rejects.toThrow('cancelled')
    await expect(dataset.queryBySQL('select * from orders', { signal: aborted.signal })).rejects.toThrow('cancelled')
    await expect(
      dataset.replaceSource(columns, { type: 'rows', rawDataset: [['South', 4]] }, { signal: aborted.signal }),
    ).rejects.toThrow('cancelled')

    // Abort mid-chunk during loadRows
    const midController = new AbortController()
    const manyRows = Array.from({ length: 10 }, (_, i) => ['R', i])
    const pending = loadRows(await DatasetSourceBuilder.from({ type: 'rows', rawDataset: manyRows }).build(), columns, {
      chunkSize: 2,
      signal: midController.signal,
    })
    midController.abort(new Error('mid-abort'))
    await expect(pending).rejects.toThrow('mid-abort')

    // URL fetch passes AbortSignal when provided, and checks abort after response.blob()
    const mockFetch = rstest.fn().mockResolvedValue({ blob: async () => new Blob(['[]']) })
    rstest.stubGlobal('fetch', mockFetch)
    await DatasetSourceBuilder.from({ type: 'json', rawDataset: 'https://example.com/data.json' }).build({
      signal: okController.signal,
    })
    expect(mockFetch).toHaveBeenCalledWith('https://example.com/data.json', { signal: okController.signal })

    const postBlobController = new AbortController()
    mockFetch.mockResolvedValueOnce({
      blob: async () => {
        postBlobController.abort(new Error('post-blob-abort'))
        return new Blob(['[]'])
      },
    })
    await expect(
      DatasetSourceBuilder.from({ type: 'json', rawDataset: 'https://example.com/data.json' }).build({
        signal: postBlobController.signal,
      }),
    ).rejects.toThrow('post-blob-abort')

    await vquery.close()
    rstest.unstubAllGlobals()
  })

  it('materializes lazy-row sources to plain blobs when persisted via IndexedDBAdapter', async () => {
    const put = rstest.fn((_record: any) => {
      const req: any = { result: undefined }
      queueMicrotask(() => req.onsuccess?.())
      return req
    })
    const fakeDb: any = {
      transaction: () => ({
        objectStore: () => ({ put }),
      }),
      close: rstest.fn(),
    }
    const adapter = new IndexedDBAdapter()
    ;(adapter as any).db = fakeDb
    const lazySource = await DatasetSourceBuilder.from({
      type: 'rows',
      rawDataset: [['East', 10]],
    }).build()
    await adapter.writeDataset('ds1', { datasetId: 'ds1', datasetAlias: 'ds1', columns }, lazySource)
    expect(put).toHaveBeenCalledTimes(1)
    const persisted = put.mock.calls[0][0].datasetSource
    expect(persisted.rows).toBeUndefined()
    expect(persisted.blob).toBeInstanceOf(Blob)
    expect(await persisted.blob.text()).toBe('[["East",10]]')

    // Synchronous getter error rejects the returned Promise cleanly
    const throwingSource = {
      type: 'rows' as const,
      rows: [['East', 10]],
      get blob(): Blob {
        throw new Error('serialization failed')
      },
    }
    await expect(
      adapter.writeDataset('ds2', { datasetId: 'ds2', datasetAlias: 'ds2', columns }, throwingSource),
    ).rejects.toThrow('serialization failed')
  })
})
