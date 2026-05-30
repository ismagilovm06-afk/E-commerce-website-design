import { createBrowserRouter } from 'react-router';
import Layout from './components/Layout';
import Home from './pages/Home';
import Catalog from './pages/Catalog';
import Cart from './pages/Cart';
import Login from './pages/Login';
import Register from './pages/Register';
import About from './pages/About';
import Admin from './pages/Admin';
import ProductPage from './pages/ProductPage';
import Account from './pages/Account';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || undefined;

export const router = createBrowserRouter(
  [
    {
      path: '/',
      Component: Layout,
      children: [
        { index: true, Component: Home },
        { path: 'product/:productId', Component: ProductPage },
        { path: 'catalog/:category', Component: Catalog },
        { path: 'cart', Component: Cart },
        { path: 'account', Component: Account },
        { path: 'login', Component: Login },
        { path: 'register', Component: Register },
        { path: 'about', Component: About },
        { path: 'admin', Component: Admin },
      ],
    },
  ],
  { basename }
);
