import {
  Anchor,
  Button,
  Center,
  Group,
  Paper,
  Text,
  TextInput,
  Title,
  useMantineTheme,
} from "@mantine/core";
import * as React from "react";
import { useForm } from "@mantine/form";
import { signIn } from "@global/firebase/auth";
import { useAuth } from "@global/firebase/useAuth";
import { FirebaseError } from "firebase/app";
import { Link, Navigate } from "react-router-dom";
import { useTranslate } from "@global/localization";
import { useMediaQuery } from "@mantine/hooks";
import Head from "@global/head";

const LoginPage = () => {
  const { tL } = useTranslate();
  const theme = useMantineTheme();
  const isMobile = useMediaQuery(`(max-width: ${theme.breakpoints.sm})`);

  const [generalError, setGeneralError] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  const { user } = useAuth();

  const form = useForm({
    initialValues: {
      email: "",
      password: "",
    },

    validate: {
      email: (value) => (/^\S+@\S+$/.test(value) ? null : "Ongeldige email"),
      password: (value) =>
        value.length < 1 ? "Je moet wel een wachtwoord invullen hé" : null,
    },
  });

  const handleLogin = React.useCallback(
    (formData: { email: string; password: string }) => {
      setGeneralError("");
      setLoading(true);

      signIn(formData.email, formData.password)
        .catch((err) => {
          setGeneralError(
            err instanceof FirebaseError &&
              err.code === "auth/too-many-requests"
              ? "Te veel pogingen, probeer het later opnieuw."
              : "Ongeldige email of wachtwoord"
          );
        })
        .finally(() => setLoading(false));
    },
    []
  );

  if (user) return <Navigate to={tL("/")} replace />;

  return (
    <>
      <Head title="Inloggen" description="Log in" />
      <Center h="100dvh">
        <Paper
          shadow="xl"
          withBorder={!isMobile}
          miw="18rem"
          px="1.5rem"
          py="1rem"
        >
          <Title ta="center" mb="0.5rem" order={4}>
            De mol quiz
          </Title>
          <Title mb="0.5rem" order={5}>
            Log in
          </Title>
          {generalError && (
            <Text c="red" size="sm" mb="1.5rem">
              {generalError}
            </Text>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleLogin(form.values);
            }}
          >
            <TextInput
              label="Email"
              type="email"
              placeholder="jouw@email.com"
              key={form.key("email")}
              {...form.getInputProps("email")}
            />
            <TextInput
              label="Password"
              type="password"
              key={form.key("password")}
              {...form.getInputProps("password")}
            />

            <Anchor w="100%" ta="right" component={Link} to={tL("/request-reset-password")} size="sm">
              Wachtwoord vergeten?
            </Anchor>
            <Group justify="flex-end" mt="md">
              <Anchor component={Link} to={tL("/register")} size="sm">
                Nog geen account? Registreer hier
              </Anchor>
              <Button type="submit" loading={loading}>
                Log in
              </Button>
            </Group>
          </form>
        </Paper>
      </Center>
    </>
  );
};

export default LoginPage;
