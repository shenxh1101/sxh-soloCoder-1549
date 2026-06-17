import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from '@/components/Layout';
import Dashboard from '@/pages/Dashboard';
import IdPhoto from '@/pages/IdPhoto';
import Printing from '@/pages/Printing';
import Customers from '@/pages/Customers';
import CustomerDetail from '@/pages/CustomerDetail';
import Inventory from '@/pages/Inventory';
import Statistics from '@/pages/Statistics';

export default function App() {
  return (
    <Router>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/id-photo" element={<IdPhoto />} />
          <Route path="/printing" element={<Printing />} />
          <Route path="/customers" element={<Customers />} />
          <Route path="/customers/:id" element={<CustomerDetail />} />
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/statistics" element={<Statistics />} />
        </Route>
      </Routes>
    </Router>
  );
}
