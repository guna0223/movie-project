import React, { Suspense } from "react";
import { Outlet } from "react-router-dom";
import Navbar from "./components/Navbar/Navbar";
import Footer from "./components/Footer/Footer";
import ScrollToTop from "./components/ScrollToTop/ScrollToTop";
import { GridSkeleton } from "./components/Skeleton/Skeleton";

const PageFallback = () => (
  <div className="ch-page">
    <div className="ch-container">
      <GridSkeleton count={10} />
    </div>
  </div>
);

const App = () => {
  return (
    <div className="ch-app">
      <ScrollToTop />
      <Navbar />
      <main className="ch-main">
        <Suspense fallback={<PageFallback />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
};

export default App;
