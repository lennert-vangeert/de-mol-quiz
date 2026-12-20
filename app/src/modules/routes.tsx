import { Root, RootErrorBoundary } from "./root";
import {
  createBrowserRouter,
  Navigate,
} from "react-router-dom";
import { PushLocaleToRoute } from "@global/localization";
import { publicRoutes } from "./public";
import { privateRoutes } from "./private";

// Define our application routes
const appRoutes = [
  {
    path: "/:maybeLang?",
    element: <PushLocaleToRoute />,
    children: [
      ...publicRoutes,
      ...privateRoutes,
      // If you had any private or other routes, they’d go here
    ],
  },
];

// Create the router using the new data APIs, adding an errorElement to handle errors
export const router = createBrowserRouter([
  {
    path: "/",
    element: <Root />,
    errorElement: <RootErrorBoundary />,
    children: appRoutes,
  },
  // Fallback route in case of invalid paths; feel free to customize the redirect destination
  {
    path: "*",
    element: <Navigate to="/" replace />,
  },
]);
