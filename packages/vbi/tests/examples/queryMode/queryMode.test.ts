import { rs } from '@rstest/core'
import { VBI, type VBIChartBuilder } from '@visactor/vbi'
import { registerDemoConnector } from '../../demoConnector'

const MOCK_SYSTEM_TIME = new Date('2026-03-23T00:00:00.000Z')

describe('chart / QueryMode', () => {
  beforeAll(async () => {
    rs.useFakeTimers({ toFake: ['Date'] })
    rs.setSystemTime(MOCK_SYSTEM_TIME)
    registerDemoConnector()
  })

  afterAll(() => {
    rs.useRealTimers()
  })

  it('aggregate-sales', async () => {
    const builder = VBI.chart.create({
      connectorId: 'demoSupermarket',
      chartType: 'table',
      dimensions: [
        {
          field: 'area',
          alias: '区域',
        },
      ],
      measures: [
        {
          field: 'sales',
          alias: '销售额合计',
          aggregate: {
            func: 'sum',
          },
        },
      ],
      whereFilter: {
        id: 'root',
        op: 'and',
        conditions: [],
      },
      havingFilter: {
        id: 'root',
        op: 'and',
        conditions: [],
      },
      theme: 'light',
      locale: 'zh-CN',
      version: 1,
      limit: 10,
    })

    const applyBuilder = (builder: VBIChartBuilder) => {
      const original = builder.buildVQuery()
      builder.queryMode.setMode('aggregate')
      if (JSON.stringify(builder.buildVQuery()) !== JSON.stringify(original)) {
        throw new Error('Explicit aggregate mode must preserve the existing query')
      }
    }
    await applyBuilder(builder)

    const vbiDSL = builder.build()
    expect(vbiDSL).toMatchInlineSnapshot(`
      {
        "chartType": "table",
        "connectorId": "demoSupermarket",
        "dimensions": [
          {
            "alias": "区域",
            "field": "area",
            "id": "id-2",
          },
        ],
        "havingFilter": {
          "conditions": [],
          "id": "root",
          "op": "and",
        },
        "limit": 10,
        "locale": "zh-CN",
        "measures": [
          {
            "aggregate": {
              "func": "sum",
            },
            "alias": "销售额合计",
            "field": "sales",
            "id": "id-1",
          },
        ],
        "queryMode": "aggregate",
        "theme": "light",
        "uuid": "uuid-1",
        "version": 1,
        "whereFilter": {
          "conditions": [],
          "id": "root",
          "op": "and",
        },
      }
    `)

    const vQueryDSL = builder.buildVQuery()
    expect(vQueryDSL).toMatchInlineSnapshot(`
      {
        "groupBy": [
          "area",
        ],
        "limit": 10,
        "orderBy": [
          {
            "field": "id-2",
            "order": "asc",
          },
        ],
        "select": [
          {
            "aggr": {
              "func": "sum",
            },
            "alias": "id-1",
            "field": "sales",
          },
          {
            "alias": "id-2",
            "field": "area",
          },
        ],
      }
    `)

    const vSeedDSL = await builder.buildVSeed()
    expect(vSeedDSL).toMatchInlineSnapshot(`
      {
        "chartType": "table",
        "dataset": [
          {
            "id-1": 2681567.469000001,
            "id-2": "东北",
          },
          {
            "id-1": 4137415.0929999948,
            "id-2": "中南",
          },
          {
            "id-1": 4684506.442,
            "id-2": "华东",
          },
          {
            "id-1": 2447301.017000004,
            "id-2": "华北",
          },
          {
            "id-1": 815039.5959999998,
            "id-2": "西北",
          },
          {
            "id-1": 1303124.508000002,
            "id-2": "西南",
          },
        ],
        "dimensions": [
          {
            "alias": "区域",
            "id": "id-2",
          },
        ],
        "locale": "zh-CN",
        "measures": [
          {
            "alias": "销售额合计",
            "id": "id-1",
          },
        ],
        "profile": {
          "columns": {
            "id-1": {
              "bins": [
                {
                  "count": 1,
                  "max": 815039.5959999998,
                  "min": 815039.5959999998,
                },
                {
                  "count": 1,
                  "max": 1303124.508000002,
                  "min": 1303124.508000002,
                },
                {
                  "count": 1,
                  "max": 2447301.017000004,
                  "min": 2447301.017000004,
                },
                {
                  "count": 1,
                  "max": 2681567.469000001,
                  "min": 2681567.469000001,
                },
                {
                  "count": 1,
                  "max": 4137415.0929999948,
                  "min": 4137415.0929999948,
                },
                {
                  "count": 1,
                  "max": 4684506.442,
                  "min": 4684506.442,
                },
              ],
              "max": 4684506.442,
              "min": 815039.5959999998,
              "missingCount": 0,
              "type": "number",
              "validCount": 6,
            },
            "id-2": {
              "distinctCount": 6,
              "missingCount": 0,
              "otherCount": 3,
              "top": [
                {
                  "count": 1,
                  "value": "东北",
                },
                {
                  "count": 1,
                  "value": "中南",
                },
                {
                  "count": 1,
                  "value": "华东",
                },
              ],
              "type": "string",
              "validCount": 6,
            },
          },
          "rowCount": 6,
        },
        "theme": "light",
      }
    `)
  })

  it('detail-sales', async () => {
    const builder = VBI.chart.create({
      connectorId: 'demoSupermarket',
      chartType: 'table',
      dimensions: [
        {
          field: 'order_id',
          alias: '订单 ID',
        },
        {
          field: 'order_date',
          alias: '日期',
        },
        {
          field: 'area',
          alias: '区域',
        },
      ],
      measures: [
        {
          field: 'sales',
          alias: '销售额',
          aggregate: {
            func: 'sum',
          },
          format: {
            fractionDigits: 2,
          },
        },
      ],
      whereFilter: {
        id: 'root',
        op: 'and',
        conditions: [],
      },
      havingFilter: {
        id: 'root',
        op: 'and',
        conditions: [],
      },
      theme: 'light',
      locale: 'zh-CN',
      version: 1,
      limit: 10,
    })

    const applyBuilder = async (builder: VBIChartBuilder) => {
      builder.queryMode.setMode('detail')
      const query = builder.buildVQuery()
      if (query.groupBy || query.having || query.select.some((item) => typeof item !== 'string' && item.aggr)) {
        throw new Error('Detail queries must project source fields without aggregation')
      }
      const result = await builder.query()
      if (result.dataset.length !== 10) throw new Error('Detail limit counts source records')
    }
    await applyBuilder(builder)

    const vbiDSL = builder.build()
    expect(vbiDSL).toMatchInlineSnapshot(`
      {
        "chartType": "table",
        "connectorId": "demoSupermarket",
        "dimensions": [
          {
            "alias": "订单 ID",
            "field": "order_id",
            "id": "id-2",
          },
          {
            "alias": "日期",
            "field": "order_date",
            "id": "id-3",
          },
          {
            "alias": "区域",
            "field": "area",
            "id": "id-4",
          },
        ],
        "havingFilter": {
          "conditions": [],
          "id": "root",
          "op": "and",
        },
        "limit": 10,
        "locale": "zh-CN",
        "measures": [
          {
            "aggregate": {
              "func": "sum",
            },
            "alias": "销售额",
            "field": "sales",
            "format": {
              "fractionDigits": 2,
            },
            "id": "id-1",
          },
        ],
        "queryMode": "detail",
        "theme": "light",
        "uuid": "uuid-1",
        "version": 1,
        "whereFilter": {
          "conditions": [],
          "id": "root",
          "op": "and",
        },
      }
    `)

    const vQueryDSL = builder.buildVQuery()
    expect(vQueryDSL).toMatchInlineSnapshot(`
      {
        "limit": 10,
        "select": [
          {
            "alias": "id-1",
            "field": "sales",
          },
          {
            "alias": "id-2",
            "field": "order_id",
          },
          {
            "alias": "id-3",
            "field": "order_date",
          },
          {
            "alias": "id-4",
            "field": "area",
          },
        ],
      }
    `)

    const vSeedDSL = await builder.buildVSeed()
    expect(vSeedDSL).toMatchInlineSnapshot(`
      {
        "chartType": "table",
        "dataset": [
          {
            "id-1": 129.696,
            "id-2": "US-2019-1357144",
            "id-3": "2019-04-27",
            "id-4": "华东",
          },
          {
            "id-1": 125.44,
            "id-2": "CN-2019-1973789",
            "id-3": "2019-06-15",
            "id-4": "西南",
          },
          {
            "id-1": 31.92,
            "id-2": "CN-2019-1973789",
            "id-3": "2019-06-16",
            "id-4": "西南",
          },
          {
            "id-1": 321.216,
            "id-2": "US-2019-3017568",
            "id-3": "2019-12-09",
            "id-4": "华东",
          },
          {
            "id-1": 1375.92,
            "id-2": "CN-2018-2975416",
            "id-3": "2018-05-31",
            "id-4": "中南",
          },
          {
            "id-1": 11129.58,
            "id-2": "CN-2017-4497736",
            "id-3": "2017-10-27",
            "id-4": "华东",
          },
          {
            "id-1": 479.92,
            "id-2": "CN-2017-4497736",
            "id-3": "2017-10-27",
            "id-4": "华东",
          },
          {
            "id-1": 8659.84,
            "id-2": "CN-2017-4497736",
            "id-3": "2017-10-27",
            "id-4": "华东",
          },
          {
            "id-1": 588,
            "id-2": "CN-2017-4497736",
            "id-3": "2017-10-27",
            "id-4": "华东",
          },
          {
            "id-1": 154.28,
            "id-2": "CN-2017-4497736",
            "id-3": "2017-10-27",
            "id-4": "华东",
          },
        ],
        "dimensions": [
          {
            "alias": "订单 ID",
            "id": "id-2",
          },
          {
            "alias": "日期",
            "id": "id-3",
          },
          {
            "alias": "区域",
            "id": "id-4",
          },
        ],
        "locale": "zh-CN",
        "measures": [
          {
            "alias": "销售额",
            "autoFormat": false,
            "id": "id-1",
            "numFormat": {
              "fractionDigits": 2,
            },
          },
        ],
        "profile": {
          "columns": {
            "id-1": {
              "bins": [
                {
                  "count": 1,
                  "max": 31.92,
                  "min": 31.92,
                },
                {
                  "count": 1,
                  "max": 125.44,
                  "min": 125.44,
                },
                {
                  "count": 1,
                  "max": 129.696,
                  "min": 129.696,
                },
                {
                  "count": 1,
                  "max": 154.28,
                  "min": 154.28,
                },
                {
                  "count": 1,
                  "max": 321.216,
                  "min": 321.216,
                },
                {
                  "count": 1,
                  "max": 479.92,
                  "min": 479.92,
                },
                {
                  "count": 1,
                  "max": 588,
                  "min": 588,
                },
                {
                  "count": 1,
                  "max": 1375.92,
                  "min": 1375.92,
                },
                {
                  "count": 1,
                  "max": 8659.84,
                  "min": 8659.84,
                },
                {
                  "count": 1,
                  "max": 11129.58,
                  "min": 11129.58,
                },
              ],
              "max": 11129.58,
              "min": 31.92,
              "missingCount": 0,
              "type": "number",
              "validCount": 10,
            },
            "id-2": {
              "distinctCount": 5,
              "missingCount": 0,
              "otherCount": 2,
              "top": [
                {
                  "count": 5,
                  "value": "CN-2017-4497736",
                },
                {
                  "count": 2,
                  "value": "CN-2019-1973789",
                },
                {
                  "count": 1,
                  "value": "CN-2018-2975416",
                },
              ],
              "type": "string",
              "validCount": 10,
            },
            "id-3": {
              "distinctCount": 6,
              "missingCount": 0,
              "otherCount": 3,
              "top": [
                {
                  "count": 5,
                  "value": "2017-10-27",
                },
                {
                  "count": 1,
                  "value": "2018-05-31",
                },
                {
                  "count": 1,
                  "value": "2019-04-27",
                },
              ],
              "type": "string",
              "validCount": 10,
            },
            "id-4": {
              "distinctCount": 3,
              "missingCount": 0,
              "otherCount": 0,
              "top": [
                {
                  "count": 7,
                  "value": "华东",
                },
                {
                  "count": 2,
                  "value": "西南",
                },
                {
                  "count": 1,
                  "value": "中南",
                },
              ],
              "type": "string",
              "validCount": 10,
            },
          },
          "rowCount": 10,
        },
        "theme": "light",
      }
    `)
  })
})
