import React from "react";
import ErrorState from "../components/ErrorState/ErrorState";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

const NotFound = () => {
  useDocumentTitle("Page Not Found");

  return (
    <div className="ch-page">
      <div className="ch-container" style={{ maxWidth: 680, marginTop: 40 }}>
        <ErrorState
          icon="bi-compass"
          title="404 — Scene Not Found"
          message="The page you're looking for doesn't exist or may have moved. Head back home to continue exploring CineHub."
          actionLabel="Return to CineHub"
          actionTo="/"
        />
      </div>
    </div>
  );
};

export default NotFound;
