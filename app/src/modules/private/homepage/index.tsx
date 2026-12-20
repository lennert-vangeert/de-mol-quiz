import { Anchor, Center, Paper, Text } from "@mantine/core";
import * as React from "react";
import { useForm } from "@mantine/form";
import Head from "@global/head";
import { getQuizStatus, submitAnswer } from "@services/answers";
import { useAuth } from "@global/firebase/useAuth";
import type { Quiz } from "@data/quizzes";
import { FingerprintLoader } from "@common/fingerprint";
import QuizSteps from "./components/QuizSteps";
import SubmitReveal from "./components/SubmitReveal";
import SavedState from "./components/SavedState";

const Homepage = () => {
  const { user, profile } = useAuth();
  const [quiz, setQuiz] = React.useState<Quiz | null>(null);
  const [isSubmitted, setIsSubmitted] = React.useState(false);
  const [isRevealing, setIsRevealing] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const form = useForm<{ [key: string]: string }>({
    initialValues: {},
  });
  const { setValues } = form;

  React.useEffect(() => {
    if (!user) return;
    getQuizStatus(user.uid)
      .then((status) => {
        if (!status.quiz) {
          setError("Er is nog geen quiz beschikbaar voor deze week.");
          return;
        }
        setQuiz(status.quiz);
        setIsSubmitted(status.isSubmitted);
        setValues(
          Object.fromEntries(
            status.quiz.questions.map((q) => [q.questionId, ""])
          )
        );
      })
      .catch(() => setError("Er ging iets fout, probeer het opnieuw."))
      .finally(() => setLoading(false));
  }, [user, setValues]);

  const handleSubmit = () => {
    if (!quiz || submitting) return;
    setSubmitting(true);

    submitAnswer({
      quizId: quiz.id,
      answers: quiz.questions.map((q) => ({
        questionId: q.questionId,
        userAnswer: form.getValues()[q.questionId] || "",
      })),
    })
      .then(() => {
        setIsRevealing(true);
        setIsSubmitted(true);
      })
      .catch(() => setError("Er ging iets fout, probeer het opnieuw."))
      .finally(() => setSubmitting(false));
  };

  const finishReveal = React.useCallback(() => setIsRevealing(false), []);

  if (loading) return <FingerprintLoader />;

  if (error || !quiz) {
    return (
      <Center mih="60vh" py="xl">
        <Paper withBorder p="xl" maw="32rem">
          <Text mb="sm">{error}</Text>
          <Anchor component="button" onClick={() => window.location.reload()}>
            Refresh
          </Anchor>
        </Paper>
      </Center>
    );
  }

  return (
    <>
      <Head title="Quiz" description="Weekly quiz for De Mol" SEODisabled />
      {isRevealing ? (
        <SubmitReveal name={profile?.name ?? ""} onDone={finishReveal} />
      ) : isSubmitted ? (
        <SavedState week={quiz.week} />
      ) : (
        <QuizSteps
          quiz={quiz}
          values={form.values}
          onAnswer={form.setFieldValue}
          onSubmit={handleSubmit}
          submitting={submitting}
        />
      )}
    </>
  );
};

export default Homepage;
