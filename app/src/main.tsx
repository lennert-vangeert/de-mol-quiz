import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import "@fontsource/bebas-neue";
import "@fontsource-variable/inter";
import "@mantine/core/styles.css";
import "./global.css";
import { MantineStyles } from "@global/style/mantineTheme/index.tsx";
import { HelmetProvider } from "react-helmet-async";
import { router } from "./modules/routes";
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
  </StrictMode>,
);
