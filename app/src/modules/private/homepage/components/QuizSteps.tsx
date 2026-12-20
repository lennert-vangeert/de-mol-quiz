import { Button, Group, TextInput, Title } from "@mantine/core";
import * as React from "react";
import type { Quiz } from "@data/quizzes";
import QuizBackdrop from "./QuizBackdrop";
import classes from "./quiz.module.css";

type Props = {
  quiz: Quiz;
  values: Record<string, string>;
  onAnswer: (questionId: string, answer: string) => void;
  onSubmit: () => void;
  submitting: boolean;
};

/** One question per screen. Answers live in the parent, so going back keeps them. */
const QuizSteps = ({ quiz, values, onAnswer, onSubmit, submitting }: Props) => {
  const [step, setStep] = React.useState(0);
  const [picks, setPicks] = React.useState(0);
  const headingRef = React.useRef<HTMLHeadingElement>(null);
  const hasMoved = React.useRef(false);

  const total = quiz.questions.length;
  const question = quiz.questions[step];
  const isLast = step === total - 1;
  const headingId = `${question.questionId}-title`;
  const answered = quiz.questions.filter((q) => values[q.questionId]).length;

  const goTo = (next: number) => {
    hasMoved.current = true;
    setStep(next);
  };

  // Tell keyboard and screen reader users which question they landed on.
  React.useEffect(() => {
    if (hasMoved.current) headingRef.current?.focus();
  }, [step]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (isLast) onSubmit();
    else goTo(step + 1);
  };

  return (
    <>
      <QuizBackdrop
        answered={answered}
        total={total}
        step={step}
        picks={picks}
      />
      <div className={classes.quiz}>
        <Title order={1} fz="1.75rem" c="mol">
          De Mol Quiz - Week {quiz.week}
        </Title>

        <div className={classes.progress}>
          {quiz.questions.map((q, i) => (
            <button
              key={q.questionId}
              type="button"
              className={classes.segment}
              data-answered={Boolean(values[q.questionId]) || undefined}
              aria-current={i === step ? "step" : undefined}
              aria-label={`Vraag ${i + 1}`}
              onClick={() => goTo(i)}
            />
          ))}
        </div>
        <p className={classes.counter}>
          Vraag {step + 1} van {total}
        </p>

        <form
          onSubmit={handleSubmit}
          // Enter only submits implicitly when there is a submit button.
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              !isLast &&
              event.target instanceof HTMLInputElement
            ) {
              event.preventDefault();
              goTo(step + 1);
            }
          }}
        >
          <div key={question.questionId} className={classes.step}>
            <h2
              id={headingId}
              ref={headingRef}
              tabIndex={-1}
              className={classes.question}
            >
              {question.questionText}
            </h2>

            {question.questionType === "multiple-choice" && question.options ? (
              <div
                className={classes.options}
                role="radiogroup"
                aria-labelledby={headingId}
              >
                {question.options.map((option, i) => (
                  <label key={i} className={classes.option}>
                    <input
                      type="radio"
                      id={`${question.questionId}-opt-${i}`}
                      name={question.questionId}
                      value={option.optionText}
                      checked={values[question.questionId] === option.optionText}
                      onChange={() => {
                        setPicks((n) => n + 1);
                        onAnswer(question.questionId, option.optionText);
                      }}
                    />
                    <span>{option.optionText}</span>
                  </label>
                ))}
              </div>
            ) : (
              <TextInput
                size="lg"
                aria-labelledby={headingId}
                placeholder="Jouw antwoord"
                value={values[question.questionId] ?? ""}
                onChange={(e) =>
                  onAnswer(question.questionId, e.currentTarget.value)
                }
              />
            )}
          </div>

          <Group justify="space-between" mt="xl" wrap="nowrap">
            <Button
              type="button"
              variant="default"
              size="md"
              disabled={step === 0}
              onClick={() => goTo(step - 1)}
            >
              Vorige
            </Button>
            {/* Separate keys: a reused button would turn into "submit" mid-click. */}
            {isLast ? (
              <Button
                key="submit"
                type="submit"
                size="md"
                loading={submitting}
                // It sits where "Volgende" was: a double tap must not submit.
                onClick={(event) => {
                  if (event.detail > 1) event.preventDefault();
                }}
              >
                Doorsturen
              </Button>
            ) : (
              <Button
                key="next"
                type="button"
                size="md"
                onClick={() => goTo(step + 1)}
              >
                Volgende
              </Button>
            )}
          </Group>
        </form>
      </div>
    </>
  );
};

export default QuizSteps;
