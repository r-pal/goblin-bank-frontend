import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { HomePage } from './pages/HomePage'
import { BankerLoginPage } from './pages/BankerLoginPage'
import { HouseLoginPage } from './pages/HouseLoginPage'
import { TVDisplayPage } from './pages/tv/TVDisplayPage'
import { BankerLayout } from './pages/banker/BankerLayout'
import { BankerDashboard } from './pages/banker/BankerDashboard'
import { PawnShopPage } from './pages/banker/PawnShopPage'
import { HouseLayout } from './pages/house/HouseLayout'
import { HouseOverviewPage } from './pages/house/HouseOverviewPage'
import { HouseTradePage } from './pages/house/HouseTradePage'
import { HousePositionsPage } from './pages/house/HousePositionsPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login/banker" element={<BankerLoginPage />} />
        <Route path="/login/house" element={<HouseLoginPage />} />
        <Route path="/tv" element={<TVDisplayPage />} />

        <Route path="/banker" element={<BankerLayout />}>
          <Route index element={<BankerDashboard />} />
          <Route path="pawn-shop" element={<PawnShopPage />} />
        </Route>

        <Route path="/house" element={<HouseLayout />}>
          <Route index element={<HouseOverviewPage />} />
          <Route path="trade" element={<HouseTradePage />} />
          <Route path="positions" element={<HousePositionsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
