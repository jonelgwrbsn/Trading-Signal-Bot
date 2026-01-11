// Router Configuration
import LandingPage from './LandingPage';
import TradingDashboard from './App';

export const routes = [
  {
    path: '/',
    component: LandingPage
  },
  {
    path: '/dashboard',
    component: TradingDashboard
  }
];

export default routes;
