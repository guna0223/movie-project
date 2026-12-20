import { useEffect } from "react";

export const useDocumentTitle = (title) => {
  useEffect(() => {
    const prev = document.title;
    document.title = title ? `${title} — CineHub` : "CineHub — Discover Movies, TV Shows & More";
    return () => {
      document.title = prev;
    };
  }, [title]);
};
