import {
  AppShellHeader,
  Burger,
  Drawer,
  Indicator,
  UnstyledButton,
} from "@mantine/core";
import logo from "@common/appIcon/_assets/de-mol-logo.png";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useTranslate } from "@global/localization";
import { useCallback, useEffect, useState } from "react";
import { getQuizStatus } from "@services/answers";
import { signOut } from "@global/firebase/auth";
import { useAuth } from "@global/firebase/useAuth";
import useApp from "@global/hooks/useApp";
import classes from "./header.module.css";

const Header = () => {
  const { tL } = useTranslate();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [hasQuiz, setHasQuiz] = useState(false);
  const [drawerOpened, setDrawerOpened] = useState(false);
  const userRole = useApp((s) => s.userRole);
  const { user } = useAuth();

  const closeDrawer = () => setDrawerOpened(false);

  const handleLogout = useCallback(() => {
    void signOut().then(() => navigate(tL("/login")));
  }, [navigate, tL]);

  useEffect(() => {
    if (!user) return;
    getQuizStatus(user.uid)
      .then((status) => {
        setHasQuiz(Boolean(status.quiz));
        setIsSubmitted(status.isSubmitted);
      })
      .catch(() => setHasQuiz(false));
    // Checked again per page, so the dot goes away once the quiz is in.
  }, [user, pathname]);

  const links = (
    <>
      <Indicator
        disabled={!hasQuiz || isSubmitted}
        size={10}
        color="red"
        processing
      >
        <NavLink className={classes.link} to={tL("/")} end onClick={closeDrawer}>
          Quiz
        </NavLink>
      </Indicator>
      <NavLink className={classes.link} to={tL("/scoreboard")} onClick={closeDrawer}>
        Scoreboard
      </NavLink>
      {userRole === "ADMIN" && (
        <NavLink className={classes.link} to={tL("/admin")} onClick={closeDrawer}>
          Admin
        </NavLink>
      )}
      <UnstyledButton
        className={classes.link}
        onClick={() => {
          closeDrawer();
          handleLogout();
        }}
      >
        Log uit
      </UnstyledButton>
    </>
  );

  return (
    <AppShellHeader className={classes.header}>
      <Link to={tL("/")} className={classes.brand}>
        <img src={logo} alt="De Mol" className={classes.logo} />
      </Link>
      <nav className={classes.inline}>{links}</nav>
      <Burger
        className={classes.burger}
        aria-label="Menu"
        opened={drawerOpened}
        onClick={() => setDrawerOpened((open) => !open)}
      />
      <Drawer
        opened={drawerOpened}
        onClose={closeDrawer}
        size="100%"
        closeButtonProps={{ "aria-label": "Menu sluiten" }}
      >
        <nav className={classes.stacked}>{links}</nav>
      </Drawer>
    </AppShellHeader>
  );
};

export default Header;
