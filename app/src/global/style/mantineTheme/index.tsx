import {
  createTheme,
  MantineProvider,
  type MantineColorsTuple,
} from "@mantine/core";
import { ModalsProvider } from "@mantine/modals";
import type * as React from "react";

/** Teal taken from the fingerprint in the logo. */
const mol: MantineColorsTuple = [
  "#e6f6f5",
  "#cbeae8",
  "#a3dad7",
  "#7acac6",
  "#58bab6",
  "#3fa9a6",
  "#338c89",
  "#28706e",
  "#1d5453",
  "#123837",
];

/** Mantine builds its dark scheme from these: 0 text, 4 borders, 6 surface, 7 body. */
const dark: MantineColorsTuple = [
  "#d7dee0",
  "#b9c4c6",
  "#8a9a9d",
  "#55686c",
  "#24393d",
  "#1a2d31",
  "#132225",
  "#0b1416",
  "#081012",
  "#050a0b",
];

const red: MantineColorsTuple = [
  "#ffeced",
  "#ffd9da",
  "#f9b1b3",
  "#f4868a",
  "#ee6368",
  "#e5484d",
  "#d93a40",
  "#c12d33",
  "#ad262c",
  "#981b22",
];

const body = '"Inter Variable", system-ui, -apple-system, sans-serif';

const theme = createTheme({
  primaryColor: "mol",
  primaryShade: 5,
  colors: { mol, dark, red },
  autoContrast: true,
  luminanceThreshold: 0.28,
  fontFamily: body,
  fontSizes: {
    xs: "0.75rem",
    sm: "0.875rem",
    md: "1rem",
    lg: "1.125rem",
    xl: "1.375rem",
  },
  headings: {
    fontFamily: "var(--mol-display)",
    fontWeight: "400",
    textWrap: "balance",
    sizes: {
      h1: { fontSize: "3.25rem", lineHeight: "1" },
      h2: { fontSize: "2.75rem", lineHeight: "1.05" },
      h3: { fontSize: "2rem", lineHeight: "1.1" },
      h4: { fontSize: "1.25rem", lineHeight: "1.4" },
      h5: { fontSize: "1.125rem", lineHeight: "1.4" },
      h6: { fontSize: "1rem", lineHeight: "1.4" },
    },
  },
  breakpoints: {
    xs: "20rem",
    sm: "36rem",
    md: "48rem",
    lg: "58.75rem",
    xl: "87.5rem",
  },
  spacing: {
    xs: "0.5rem",
    sm: "0.75rem",
    md: "1rem",
    lg: "1.5rem",
    xl: "2rem",
  },
  defaultRadius: "md",
  focusRing: "auto",
  components: {
    Paper: { defaultProps: { radius: "lg" } },
    Button: { styles: { root: { fontWeight: 600 } } },
    Input: { styles: { input: { backgroundColor: "var(--mol-ink)" } } },
    Modal: {
      defaultProps: { centered: true, radius: "lg" },
      styles: {
        content: { backgroundColor: "var(--mol-surface)" },
        header: { backgroundColor: "var(--mol-surface)" },
        title: { fontWeight: 700 },
      },
    },
    Table: {
      defaultProps: { verticalSpacing: "sm" },
      styles: { th: { color: "var(--mol-muted)", fontWeight: 600 } },
    },
    Tabs: { styles: { tab: { fontWeight: 600 } } },
  },
});

type MantineStylesProps = {
  children: React.ReactNode;
};

export const MantineStyles = ({ children }: MantineStylesProps) => (
  <MantineProvider theme={theme} forceColorScheme="dark">
    <ModalsProvider>{children}</ModalsProvider>
  </MantineProvider>
);
