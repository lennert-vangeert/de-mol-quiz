import {
  Anchor,
  Button,
  Stack,
  PasswordInput,
  Text,
  TextInput,
} from "@mantine/core";
import * as React from "react";
import { useForm } from "@mantine/form";
import { register } from "@global/firebase/auth";
import { useAuth } from "@global/firebase/useAuth";
import { FirebaseError } from "firebase/app";
import { Link, Navigate } from "react-router-dom";
import { useTranslate } from "@global/localization";
import Head from "@global/head";
import Screen from "@common/screen";
import { logger } from "@global/utils/logger";

const RegisterPage = () => {
  const { tL } = useTranslate();
  const [generalError, setGeneralError] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  const { profile } = useAuth();

  const form = useForm({
    initialValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },

    validate: {
      name: (value) => (value.length > 0 ? null : "Naam is verplicht"),
      email: (value) =>
        /^\S+@\S+\.\S+$/.test(value) ? null : "Ongeldige email",
      password: (value) =>
        /^(?=.*[!@#$%^&*(),.?":{}|<>]).{8,}$/.test(value)
          ? null
          : "Wachtwoord moet minstens 8 tekens zijn en een speciaal teken bevatten",
      confirmPassword: (value, values) =>
        value === values.password ? null : "Wachtwoorden komen niet overeen",
    },
  });

  const registerUser = React.useCallback(
    async (values: { name: string; email: string; password: string }) => {
      setGeneralError("");
      setLoading(true);
      try {
        await register(values.name, values.email, values.password);
      } catch (err) {
        logger.error("Registration failed", {
          error: err instanceof Error ? err.message : String(err),
        });
        setGeneralError(
          err instanceof FirebaseError &&
            err.code === "auth/email-already-in-use"
            ? "Er bestaat al een account met dit emailadres"
            : "Er is iets misgegaan bij registratie"
        );
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Waits for the profile, so the redirect cannot cut registration short.
  if (profile) return <Navigate to={tL("/")} replace />;

  return (
    <>
      <Head title="Registreren" description="Registreer" />
      <Screen title="Registreren">

          {generalError && (
            <Text c="red" size="sm" mb="1rem">
              {generalError}
            </Text>
          )}

          <form onSubmit={form.onSubmit(registerUser)}>
            <TextInput
              label="Naam"
              placeholder="jan jansens"
              mb="sm"
              {...form.getInputProps("name")}
            />
            <TextInput
              label="Email"
              placeholder="jouw@email.com"
              mb="sm"
              {...form.getInputProps("email")}
            />

            <PasswordInput
              label="Wachtwoord"
              placeholder="Wachtwoord"
              mb="sm"
              {...form.getInputProps("password")}
            />

            <PasswordInput
              label="Bevestig wachtwoord"
              placeholder="Bevestig wachtwoord"
              mb="md"
              {...form.getInputProps("confirmPassword")}
            />

            <Stack mt="lg" gap="md" align="center">
              <Button type="submit" loading={loading} fullWidth size="md">
                Registreren
              </Button>
              <Anchor component={Link} to={tL("/login")} size="sm">
                Heb je al een account? Log in
              </Anchor>
            </Stack>
          </form>
      </Screen>
    </>
  );
};

export default RegisterPage;
