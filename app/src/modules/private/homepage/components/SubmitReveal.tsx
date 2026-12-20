import { useMediaQuery } from "@mantine/hooks";
import * as React from "react";
import { Fingerprint } from "@common/fingerprint";
import classes from "./reveal.module.css";

type Phase = "scan" | "name" | "green";

type Props = {
  name: string;
  onDone: () => void;
};

/**
 * The show's execution screen, without the verdict: your name appears and the
 * screen turns green to say the test is in. Click or press a key to skip.
 */
const SubmitReveal = ({ name, onDone }: Props) => {
  const reducedMotion = useMediaQuery(
    "(prefers-reduced-motion: reduce)",
    false,
    { getInitialValueInEffect: false }
  );
  const [phase, setPhase] = React.useState<Phase>(
    reducedMotion ? "green" : "scan"
  );
  const ref = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => ref.current?.focus(), []);

  React.useEffect(() => {
    const [next, delay] =
      phase === "scan"
        ? [() => setPhase("name"), 900]
        : phase === "name"
          ? [() => setPhase("green"), 1400]
          : [onDone, 2200];
    const timer = window.setTimeout(next, delay);
    return () => window.clearTimeout(timer);
  }, [phase, onDone]);

  return (
    <button
      ref={ref}
      type="button"
      className={classes.overlay}
      data-phase={phase}
      onClick={onDone}
    >
      {phase === "scan" && <Fingerprint size={180} animate="once" />}
      {phase === "name" && <span className={classes.name}>{name}</span>}
      {phase === "green" && (
        <span className={classes.message} role="status">
          De antwoorden zijn opgeslagen.
        </span>
      )}
    </button>
  );
};

export default SubmitReveal;
