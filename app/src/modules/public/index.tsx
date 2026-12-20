import { RouteObject } from "react-router-dom";
import LoginPage from "./login";
import RegisterPage from "./register";
import RequestResetPasswordPage from "./requestResetPassword";
import InactivePage from "./inactive";

export const publicRoutes: RouteObject[] = [
  {
    path: "",
    children: [
      {
        path: "login",
        element: <LoginPage />,
      },
      {
        path: "register",
        element: <RegisterPage />,
      },
      {
        path: "request-reset-password",
        element: <RequestResetPasswordPage />,
      },
      {
        path: "inactive",
        element: <InactivePage />,
      }
    ],
  },
];
