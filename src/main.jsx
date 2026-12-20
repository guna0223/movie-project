import { StrictMode, lazy } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";

import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import "bootstrap/dist/css/bootstrap.min.css";

import "./styles/theme.css";
import "./styles/pages.css";

import { ThemeProvider } from "./contexts/ThemeContext.jsx";
import { CurrencyProvider } from "./contexts/CurrencyContext.jsx";
import { ToastProvider } from "./contexts/ToastContext.jsx";
import { MovieProvider } from "./contexts/MovieContext.jsx";
import App from "./App.jsx";
import Home from "./pages/Home.jsx";

const Favorite = lazy(() => import("./pages/Favorite.jsx"));
const TvShows = lazy(() => import("./pages/TvShows.jsx"));
const Discover = lazy(() => import("./pages/Discover.jsx"));
const Analytics = lazy(() => import("./pages/Analytics.jsx"));
const PersonDetails = lazy(() => import("./pages/PersonDetails.jsx"));
const MovieDetails = lazy(() => import("./components/Moviedetails/MovieDetails.jsx"));
const TvDetails = lazy(() => import("./components/TvShowsDetails/TvShowsDetails.jsx"));
const SearchResult = lazy(() => import("./components/SearchResult/SearchResult.jsx"));
const NotFound = lazy(() => import("./pages/NotFound.jsx"));

const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      { index: true, element: <Home /> },
      { path: "favourite", element: <Favorite /> },
      { path: "favorites", element: <Favorite /> },
      { path: "watchlist", element: <Favorite /> },
      { path: "Movie/:id", element: <MovieDetails /> },
      { path: "movie/:id", element: <MovieDetails /> },
      { path: "tv/:id", element: <TvDetails /> },
      { path: "person/:id", element: <PersonDetails /> },
      { path: "search/:query", element: <SearchResult /> },
      { path: "TvShows", element: <TvShows /> },
      { path: "tvshows", element: <TvShows /> },
      { path: "discover", element: <Discover /> },
      { path: "analytics", element: <Analytics /> },
      { path: "*", element: <NotFound /> },
    ],
  },
]);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ThemeProvider>
      <CurrencyProvider>
        <ToastProvider>
          <MovieProvider>
            <RouterProvider router={router} />
          </MovieProvider>
        </ToastProvider>
      </CurrencyProvider>
    </ThemeProvider>
  </StrictMode>
);
