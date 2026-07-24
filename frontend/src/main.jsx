import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";

import { WagmiProvider, createConfig, http } from "wagmi";
import { mainnet, sepolia, foundry } from "wagmi/chains";
import { injected } from "wagmi/connectors";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ModalProvider } from "./context/ModalContext.jsx";
import { DaoParamsProvider } from "./context/DaoParamsContext.jsx";

const config = createConfig({
  chains: [sepolia, foundry, mainnet],
  connectors: [injected({ shimDisconnect: true })],
  transports: {
    [sepolia.id]: http(),
    [foundry.id]: http(),
    [mainnet.id]: http(),
  },
});

const queryClient = new QueryClient();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <DaoParamsProvider>
          <ModalProvider>
            <App />
          </ModalProvider>
        </DaoParamsProvider>
      </QueryClientProvider>
    </WagmiProvider>
  </React.StrictMode>,
);
