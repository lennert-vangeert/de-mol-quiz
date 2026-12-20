import { Center, Loader } from "@mantine/core";
import React from "react";
import { Navigate } from "react-router-dom";
import { useTranslate } from "@global/localization";
import { useAuth } from "@global/firebase/useAuth";
import useApp from "@global/hooks/useApp";
import CompleteProfile from "@common/completeProfile";
import ClosedPage from "../../modules/misc/closedPage";

type PrivateRouteProps = {
  allowedRoles: Array<"ADMIN" | "REGULAR" | null>;
  children: JSX.Element;
};

const PrivateRoute: React.FC<PrivateRouteProps> = ({
  allowedRoles,
  children,
}) => {
  const { tL } = useTranslate();
  const { user, profile, loading } = useAuth();
  const isActive = import.meta.env.VITE_ISACTIVE === "true";
  const userRole = useApp((s) => s.userRole);
  const isQuizClosed = useApp((s) => s.isQuizClosed);

  const spinner = (
    <Center mih="80vh">
      <Loader />
    </Center>
  );

  if (loading) return spinner;
  if (!user) {
    return <Navigate to={tL(isActive ? "/login" : "/inactive")} replace />;
  }
  if (profile === undefined) return spinner;
  if (profile === null) return <CompleteProfile user={user} />;

  if (!allowedRoles.includes(userRole)) {
    return <Navigate to={tL("/")} replace />;
  }
  if (isQuizClosed && userRole !== "ADMIN") {
    return <ClosedPage />;
  }

  return children;
};

export default PrivateRoute;
