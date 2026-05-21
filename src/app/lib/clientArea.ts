/** Стартовая страница каталога для клиентов (ограниченный режим) */
export const CLIENT_CATALOG_PATH = '/catalog/Холодильники';

/** Страницы, доступные авторизованному клиенту (не админу) */
export function isClientAllowedPath(pathname: string): boolean {
  if (pathname === '/' || pathname === '/about') return true;
  if (pathname.startsWith('/catalog/')) return true;
  if (pathname.startsWith('/product/')) return true;
  if (pathname === '/cart') return true;
  if (pathname === '/account') return true;
  return false;
}
