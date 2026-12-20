import {
  Anchor,
  Button,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";
import * as React from "react";
import { useForm } from "@mantine/form";
import { signIn } from "@global/firebase/auth";
import { useAuth } from "@global/firebase/useAuth";
import { FirebaseError } from "firebase/app";
import { Link, Navigate } from "react-router-dom";
import { useTranslate } from "@global/localization";
import Head from "@global/head";
import Screen from "@common/screen";

const LoginPage = () => {
  const { tL } = useTranslate();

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
      <Screen title="Log in">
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
              mt="sm"
              label="Password"
              type="password"
              key={form.key("password")}
              {...form.getInputProps("password")}
            />

            <Anchor display="block" mt="xs" ta="right" component={Link} to={tL("/request-reset-password")} size="sm">
              Wachtwoord vergeten?
            </Anchor>
            <Stack mt="lg" gap="md" align="center">
              <Button type="submit" loading={loading} fullWidth size="md">
                Log in
              </Button>
              <Anchor component={Link} to={tL("/register")} size="sm">
                Nog geen account? Registreer hier
              </Anchor>
            </Stack>
          </form>
      </Screen>
    </>
  );
};

export default LoginPage;
