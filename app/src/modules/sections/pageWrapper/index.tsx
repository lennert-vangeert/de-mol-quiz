import { AppShell, AppShellMain } from "@mantine/core";
import Header from "../header";
import Footer from "../footer";
import { ReactNode } from "react";
import { Outlet } from "react-router-dom";
import style from "./pageWrapper.module.css";
type PageWrapperProps = {
  children?: ReactNode;
};

const PageWrapper = ({ children }: PageWrapperProps) => (
  <AppShell header={{ height: 64 }}>
    <Header />
    <AppShellMain className={style.layout}>
      <div className={style.main}>
        {/* Render direct children if provided, otherwise fallback to nested routes */}
        {children ?? <Outlet />}
      </div>
      <Footer />
    </AppShellMain>
  </AppShell>
);

export default PageWrapper;
