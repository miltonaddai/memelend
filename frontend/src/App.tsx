import { Navigate, Route, Routes } from "react-router-dom"
import { AppLayout } from "@/components/layout/AppLayout"
import Markets from "@/pages/Markets"
import Borrow from "@/pages/Borrow"
import Dashboard from "@/pages/Dashboard"
import Earn from "@/pages/Earn"
import Liquidations from "@/pages/Liquidations"
import Stats from "@/pages/Stats"
import WalletTest from "@/pages/WalletTest"
import Token from "@/pages/Token"

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to="/markets" replace />} />
        <Route path="/markets" element={<Markets />} />
        <Route path="/markets/:symbol" element={<Token />} />
        <Route path="/borrow" element={<Borrow />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/earn" element={<Earn />} />
        <Route path="/pools" element={<Navigate to="/earn" replace />} />
        <Route path="/liquidations" element={<Liquidations />} />
        <Route path="/stats" element={<Stats />} />
        <Route path="/wallet-test" element={<WalletTest />} />
        <Route path="*" element={<Navigate to="/markets" replace />} />
      </Route>
    </Routes>
  )
}
