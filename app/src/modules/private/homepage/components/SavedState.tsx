import { Button, Center, Paper, Text, Title } from "@mantine/core";
import { Link } from "react-router-dom";
import { Fingerprint } from "@common/fingerprint";
import { useTranslate } from "@global/localization";
import classes from "./quiz.module.css";

const SavedState = ({ week }: { week: number }) => {
  const { tL } = useTranslate();

  return (
    <Center mih="60vh" py="xl">
      <Paper withBorder p="xl" w="100%" maw="28rem" className={classes.saved}>
        <Fingerprint size={72} />
        <Title order={1} fz="2rem">
          De Mol Quiz - Week {week}
        </Title>
        <Text size="lg">De antwoorden zijn opgeslagen.</Text>
        <Button component={Link} to={tL("/scoreboard")} variant="default">
          Bekijk het scorebord
        </Button>
      </Paper>
    </Center>
  );
};

export default SavedState;
