import { Fingerprint } from "@common/fingerprint";
import { ridges } from "@common/fingerprint/ridges";
import classes from "./backdrop.module.css";

type Props = {
  answered: number;
  total: number;
  step: number;
  /** Counts answer picks; each change flashes the print once. */
  picks: number;
};

/**
 * A large faint print behind the quiz that locks in ridge by ridge. It only
 * reflects how far along the player is, never what they answered.
 */
const QuizBackdrop = ({ answered, total, step, picks }: Props) => (
  <div className={classes.backdrop} aria-hidden="true" data-backdrop>
    <div
      className={classes.print}
      style={{ transform: `rotate(${step * 7 - 12}deg)` }}
    >
      <Fingerprint size="100%" className={classes.base} />
      <div className={classes.locked} data-locked>
        <Fingerprint
          size="100%"
          animate="once"
          lit={Math.round((answered / total) * ridges.length)}
        />
      </div>
      {picks > 0 && (
        <div key={picks} className={classes.pulse}>
          <Fingerprint size="100%" />
        </div>
      )}
    </div>
    <div key={step} className={classes.scan} />
  </div>
);

export default QuizBackdrop;
