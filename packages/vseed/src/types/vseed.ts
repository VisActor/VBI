import type {
  Area,
  AreaPercent,
  Bar,
  BarParallel,
  BarPercent,
  BoxPlot,
  Column,
  ColumnParallel,
  ColumnPercent,
  Donut,
  DualAxis,
  Funnel,
  Gauge,
  GaugeSegment,
  Heatmap,
  Histogram,
  Line,
  Pie,
  PivotTable,
  Radar,
  Rose,
  RoseParallel,
  Scatter,
  Table,
  RaceBar,
  RaceColumn,
  RaceScatter,
  RaceLine,
  RacePie,
  RaceDonut,
  TreeMap,
  Sunburst,
  CirclePacking,
  HierarchySankey,
  Sankey,
  Waterfall,
} from './chartType'

export type VSeed =
  // table
  | Table
  | PivotTable

  // cartesian
  | Line
  | Column
  | ColumnParallel
  | ColumnPercent
  | Bar
  | BarParallel
  | BarPercent
  | Area
  | AreaPercent
  | Scatter
  | DualAxis
  | Waterfall

  // polar
  | Rose
  | RoseParallel
  | Pie
  | Donut
  | Radar
  | Gauge
  | GaugeSegment

  // race
  | RaceBar
  | RaceColumn
  | RaceScatter
  | RaceLine
  | RacePie
  | RaceDonut

  // hierarchy
  | TreeMap
  | Sunburst
  | CirclePacking
  | HierarchySankey
  | Sankey

  // other
  | Funnel
  | Heatmap
  | BoxPlot
  | Histogram

export type VSeedDSL = VSeed
