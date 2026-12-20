import Head from "@global/head";
import Screen from "@common/screen";
import {
  Button,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";
import * as React from "react";
import { useForm } from "@mantine/form";
import { requestPasswordReset } from "@global/firebase/auth";
import { logger } from "@global/utils/logger";

const RequestResetPasswordPage = () => {

  const [generalError, setGeneralError] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [success, setSuccess] = React.useState(false);
  const form = useForm({
    initialValues: {
      email: "",
    },

    validate: {
      email: (value) => (/^\S+@\S+$/.test(value) ? null : "Ongeldige email"),
    },
  });

  const handleRequestResetPassword = React.useCallback(
    (formData: { email: string }) => {
      setGeneralError("");
      setLoading(true);

      requestPasswordReset(formData.email)
        .then(() => setSuccess(true))
        .catch((err) => {
          logger.error("Password reset failed", { error: String(err) });
          setGeneralError("Er ging iets fout");
        })
        .finally(() => setLoading(false));
    },
    []
  );

  return (
    <>
      <Head
        title="Wachtwoord reset"
        SEODisabled
        description="Reset je wachtwoord"
      />
      <Screen title="Wachtwoord reset">
          {generalError && (
            <Text c="red" size="sm" mb="1.5rem">
              {generalError}
            </Text>
          )}
          {success ? (
            <Text c="mol" size="sm" mb="1.5rem">
              Je zou een mail moeten ontvangen met een link om je wachtwoord
              opnieuw in te stellen.
            </Text>
          ) : (
            <form onSubmit={form.onSubmit(handleRequestResetPassword)}>
              <TextInput
                label="Email"
                type="email"
                placeholder="jouw@email.com"
                key={form.key("email")}
                {...form.getInputProps("email")}
              />

              <Stack mt="lg" gap="md" align="center">
                <Button type="submit" loading={loading} fullWidth size="md">
                  Reset wachtwoord
                </Button>
              </Stack>
            </form>
          )}
      </Screen>
    </>
  );
};

export default RequestResetPasswordPage;
