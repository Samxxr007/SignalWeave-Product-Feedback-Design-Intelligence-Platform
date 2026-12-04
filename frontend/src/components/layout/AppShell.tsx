import { Outlet } from 'react-router-dom'
import NavRail from './NavRail'
import CommandBar from './CommandBar'

import { useAppStore } from '../../store/appStore'

export default function AppShell() {
  const datasetId = useAppStore(s => s.activeDatasetId)
  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <NavRail />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <CommandBar />
        <main style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
          <Outlet key={datasetId} />
        </main>
      </div>
    </div>
  )
}
