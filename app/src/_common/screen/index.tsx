import { Paper, Title } from "@mantine/core";
import type { ReactNode } from "react";
import { Fingerprint } from "@common/fingerprint";
import logo from "@common/appIcon/_assets/de-mol-logo.png";
import classes from "./screen.module.css";

type Props = {
  title: string;
  children?: ReactNode;
  /** Hides the logo where the header already shows it. */
  compact?: boolean;
};

/** A centred panel for sign-in and status screens. */
const Screen = ({ title, children, compact = false }: Props) => (
  <div className={compact ? classes.compact : classes.full}>
    {!compact && <Fingerprint size="130vmin" className={classes.backdrop} />}
    <div className={classes.column}>
      {!compact && <img src={logo} alt="De Mol" className={classes.logo} />}
      <Paper withBorder p="xl" w="100%" className={classes.panel}>
        <Title order={1} fz="2.5rem" ta="center" mb="lg">
          {title}
        </Title>
        {children}
      </Paper>
    </div>
  </div>
);

export default Screen;
