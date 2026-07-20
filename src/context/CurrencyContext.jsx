import React, { createContext, useState, useEffect, useContext } from 'react';
import { api } from '../utils/api';

const CurrencyContext = createContext();

export const CurrencyProvider = ({ children }) => {
  const [rates, setRates] = useState({});
  const [supported, setSupported] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchRates = async () => {
    try {
      const data = await api.get('/currency/rates?base=USD');
      setRates(data.rates || {});
      const supportList = await api.get('/currency/supported');
      setSupported(supportList || []);
    } catch (err) {
      console.error('Error fetching currency rates:', err);
      // Hardcoded fallback
      setRates({ USD: 1.0, EUR: 0.92, GBP: 0.78, INR: 83.4, CAD: 1.36 });
      setSupported([
        { code: 'USD', name: 'US Dollar', symbol: '$' },
        { code: 'EUR', name: 'Euro', symbol: '€' },
        { code: 'GBP', name: 'British Pound', symbol: '£' },
        { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
        { code: 'CAD', name: 'Canadian Dollar', symbol: 'CA$' }
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRates();
  }, []);

  const getSymbol = (code) => {
    const item = supported.find(c => c.code === code.toUpperCase());
    return item ? item.symbol : code;
  };

  // Format currency value nicely
  const formatVal = (amount, currencyCode) => {
    const symbol = getSymbol(currencyCode);
    const formatted = Math.abs(amount).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    return `${amount < 0 ? '-' : ''}${symbol}${formatted}`;
  };

  // Convert amount between arbitrary currencies
  const convertVal = (amount, fromCode, toCode) => {
    const fromRate = rates[fromCode.toUpperCase()];
    const toRate = rates[toCode.toUpperCase()];
    
    if (!fromRate || !toRate) return amount;
    
    // fromCode -> USD -> toCode
    return (amount / fromRate) * toRate;
  };

  return (
    <CurrencyContext.Provider value={{ rates, supported, loading, formatCurrency: formatVal, convertCurrency: convertVal, getSymbol, refreshRates: fetchRates }}>
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => useContext(CurrencyContext);
