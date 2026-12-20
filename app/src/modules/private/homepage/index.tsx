import {
  Anchor,
  Box,
  Button,
  Center,
  CheckIcon,
  Group,
  Loader,
  Paper,
  Radio,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import * as React from "react";
import { useForm } from "@mantine/form";
import Head from "@global/head";
import { getQuizStatus, submitAnswer } from "@services/answers";
import { useAuth } from "@global/firebase/useAuth";
import type { Quiz } from "@data/quizzes";
import classes from "./homepage.module.css";

const Homepage = () => {
  const { user } = useAuth();
  const [quiz, setQuiz] = React.useState<Quiz | null>(null);
  const [isSubmitted, setIsSubmitted] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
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

  const handleSubmit = form.onSubmit((values) => {
    if (!quiz) return;
    setLoading(true);

    submitAnswer({
      quizId: quiz.id,
      answers: quiz.questions.map((q) => ({
        questionId: q.questionId,
        userAnswer: values[q.questionId] || "",
      })),
    })
      .then(() => setIsSubmitted(true))
      .catch(() => setError("Er ging iets fout, probeer het opnieuw."))
      .finally(() => setLoading(false));
  });

  if (loading) {
    return (
      <Center h="100%" p="2rem" className={classes.background}>
        <Loader />
      </Center>
    );
  }

  if (error) {
    return (
      <Center h="100%" p="2rem" className={classes.background}>
        <Paper shadow="xl" withBorder p="md" style={{ maxWidth: 600 }}>
          <Text>{error}</Text>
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
      {!isSubmitted ? (
        <Center h="100%" p="2rem" className={classes.background}>
          <Box p="md" w="100%" maw="45rem">
            {quiz ? (
              <>
                <Title className={classes.neontitle} order={2} mb="md">
                  De Mol Quiz - Week {quiz.week}
                </Title>
                <form onSubmit={handleSubmit}>
                  {quiz.questions.map((q) => (
                    <Box key={q.questionId} mb="1.5rem">
                      <Title mt="2rem" mb="1rem" order={4}>
                        {q.questionText}
                      </Title>
                      {q.questionType === "multiple-choice" && q.options ? (
                        <Radio.Group
                          name={q.questionId}
                          value={form.values[q.questionId]}
                          onChange={(val) =>
                            form.setFieldValue(q.questionId, val)
                          }
                        >
                          {q.options.map((opt, i) => (
                            <Radio
                              icon={CheckIcon}
                              mt="1rem"
                              key={i}
                              value={opt.optionText}
                              label={opt.optionText}
                              id={`${q.questionId}-opt-${i}`}
                            />
                          ))}
                        </Radio.Group>
                      ) : (
                        <TextInput {...form.getInputProps(q.questionId)} />
                      )}
                    </Box>
                  ))}
                  <Group>
                    <Button type="submit">Doorsturen</Button>
                  </Group>
                </form>
              </>
            ) : (
              <Text>No quiz available.</Text>
            )}
          </Box>
        </Center>
      ) : (
        <Center h="100%" p="2rem">
          <Paper shadow="xl" withBorder p="md" style={{ maxWidth: 600 }}>
            <Title order={2} mb="md">
              De Mol Quiz - Week {quiz?.week}
            </Title>
            <Text>De antwoorden zijn opgeslagen.</Text>
          </Paper>
        </Center>
      )}
    </>
  );
};

export default Homepage;
