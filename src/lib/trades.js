import { Droplets, Zap, BrickWall, Hammer, Grid2x2, PaintRoller, Flame, House, Layers, PanelTop } from 'lucide-react'

// One place for the trades, their plural names and their icons.
export const TRADE_LIST = [
  { name: 'Plumber', plural: 'Plumbers', icon: Droplets },
  { name: 'Electrician', plural: 'Electricians', icon: Zap },
  { name: 'Mason', plural: 'Masons', icon: BrickWall },
  { name: 'Carpenter', plural: 'Carpenters', icon: Hammer },
  { name: 'Tiler', plural: 'Tilers', icon: Grid2x2 },
  { name: 'Painter', plural: 'Painters', icon: PaintRoller },
  { name: 'Welder / Metalworker', plural: 'Welders and metalworkers', icon: Flame },
  { name: 'Roofer', plural: 'Roofers', icon: House },
  { name: 'POP / Ceiling Installer', plural: 'POP and ceiling installers', icon: Layers },
  { name: 'Aluminium / Glass Fabricator', plural: 'Aluminium and glass fabricators', icon: PanelTop },
]
