import { createContext, useContext } from "react";
import { useUpsilonDAO } from "../hooks/useUpsilonDAO";
import { useUpsilonToken } from "../hooks/useUpsilonToken";

const DaoParamsContext = createContext(null);

export function DaoParamsProvider({ children }) {
  const dao = useUpsilonDAO();
  const token = useUpsilonToken(dao.daoTokenAddress);

  return (
    <DaoParamsContext.Provider value={{ dao, token }}>
      {children}
    </DaoParamsContext.Provider>
  );
}

export function useDaoParams() {
  const ctx = useContext(DaoParamsContext);
  if (!ctx) throw new Error("useDaoParams must be used within DaoParamsProvider");
  return ctx;
}
