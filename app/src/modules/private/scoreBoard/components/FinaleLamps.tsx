import type { CSSProperties } from "react";
import type { ScoreEntry } from "@data/scores";
import classes from "./finale.module.css";

const listNames = new Intl.ListFormat("nl-BE", { type: "conjunction" });

/**
 * The finale: three desk lamps that go out one by one until only the winner's
 * stays lit. Expects entries sorted from highest to lowest score.
 */
const FinaleLamps = ({ entries }: { entries: ScoreEntry[] }) => {
  const topScore = entries[0].score;
  const winners = entries.filter((e) => e.score === topScore);
  const finalists = entries.slice(0, Math.max(3, winners.length));
  const losers = finalists.length - winners.length;
  const names = listNames.format(winners.map((e) => e.name));

  // Seconds at which a lamp goes out: the lowest score first.
  const offAt = (index: number) => 1 + (finalists.length - 1 - index) * 1.1;

  return (
    <section className={classes.finale}>
      <ul className={classes.lamps}>
        {finalists.map((entry, index) => (
          <li
            key={entry.id}
            className={classes.lamp}
            data-winner={entry.score === topScore || undefined}
            style={{ "--off": `${offAt(index)}s` } as CSSProperties}
          >
            <span className={classes.glow} aria-hidden="true" />
            <span className={classes.shade} aria-hidden="true" />
            <span className={classes.foot} aria-hidden="true" />
            <span className={classes.label}>{entry.name}</span>
          </li>
        ))}
      </ul>
      <p
        className={classes.verdict}
        style={{ "--off": `${1 + losers * 1.1}s` } as CSSProperties}
      >
        Proficiat {names}!{" "}
        {winners.length > 1 ? "Jullie zijn de winnaars" : "Jij bent de winnaar"}{" "}
        met {topScore} punten! 🎉
      </p>
    </section>
  );
};

export default FinaleLamps;
