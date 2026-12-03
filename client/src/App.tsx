import { Outlet } from 'react-router'

export default function App() {
  return (
    <main className="[:where(&)_a]:text-link [:where(&)_a]:focus-visible:outline-2 [:where(&)_a]:focus-visible:outline-offset-3 [:where(&)_a]:focus-visible:outline-current [:where(&)_a]:active:text-link-active">
      <Outlet />
    </main>
  )
}
