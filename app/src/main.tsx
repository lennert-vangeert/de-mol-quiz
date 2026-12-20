import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import "@mantine/core/styles.css";
import "./global.css";
import { MantineStyles } from "@global/style/mantineTheme/index.tsx";
import { HelmetProvider } from "react-helmet-async";
import { router } from "./modules/routes";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { AuthProvider } from "@global/firebase/AuthProvider";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <HelmetProvider>
      <MantineStyles>
        <AuthProvider>
          <RouterProvider router={router} />
        </AuthProvider>
      </MantineStyles>
    </HelmetProvider>
    <SpeedInsights />
  </StrictMode>
);
