import { Outlet } from 'react-router-dom';

/**
 * Layout wrapper for Vendors nested routes.
 * Renders child routes (Overview, Management, Board) via Outlet.
 */
export default function VendorsLayout() {
  return <Outlet />;
}
