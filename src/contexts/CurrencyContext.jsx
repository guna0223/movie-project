import { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import {
  fetchUsdToInrRate,
  getFallbackRate,
  convertUsdToInr,
  formatINR,
  formatINRCompact,
  formatUsdAsInr,
} from "../services/currency";

const CurrencyContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useCurrency = () => useContext(CurrencyContext);

export const CurrencyProvider = ({ children }) => {
  const [rateInfo, setRateInfo] = useState({
    rate: getFallbackRate(),
    source: "fallback",
    timestamp: 0,
    updatedAt: null,
  });

  const refreshRate = useCallback(async (force = false) => {
    const info = await fetchUsdToInrRate(force);
    setRateInfo(info);
    return info;
  }, []);

  useEffect(() => {
    refreshRate(false);
  }, [refreshRate]);

  const toInr = useCallback(
    (usdAmount) => convertUsdToInr(usdAmount, rateInfo.rate),
    [rateInfo.rate]
  );

  const formatFromUsd = useCallback(
    (usdAmount, options) => formatUsdAsInr(usdAmount, rateInfo.rate, options),
    [rateInfo.rate]
  );

  const value = useMemo(
    () => ({
      rate: rateInfo.rate,
      rateSource: rateInfo.source,
      rateUpdatedAt: rateInfo.updatedAt,
      refreshRate,
      toInr,
      formatINR,
      formatINRCompact,
      formatFromUsd,
    }),
    [rateInfo, refreshRate, toInr, formatFromUsd]
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
};
