import { createBrowserRouter, Outlet, RouterProvider, useLocation } from "react-router-dom";
import { Suspense, lazy, useEffect } from "react";
import "./App.css";
const PublicSite = lazy(() => import("./site/PublicSite"));
const Admin = lazy(() => import("./pages/admin"));

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

function PageLayout() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={null}>
        <Outlet />
      </Suspense>
    </>
  );
}

const router = createBrowserRouter([{
  element: <PageLayout />,
  children: [
    { path: '*', element: <PublicSite /> },
    { path: '/admin', element: <Admin /> },
  ],
}], { basename: import.meta.env.BASE_URL });

export default function App() {
  return <RouterProvider router={router} />;
}
