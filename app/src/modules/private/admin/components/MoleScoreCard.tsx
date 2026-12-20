import {
  applyMoleBonus,
  getMoleCalculation,
  type MoleResult,
} from "@services/moleAwards";
import type { Contestant } from "@data/contestants";
import { Button, Paper, Title, Table, Group, Select, Box, Text } from "@mantine/core";
import { useCallback, useEffect, useMemo, useState } from "react";



type Props = {
  contestants: Contestant[];
  onApplied: () => void;
};

const MoleScoreCard = ({ contestants, onApplied }: Props) => {
  const [molCalculationOutput, setMoleCalculationOutput] = useState<MoleResult[]>();
  const [mole, setMole] = useState<string | null>()
  const [message, setMessage] = useState("")

  const handleCalculation = useCallback(async () => {
    setMessage("")
    try {
      setMoleCalculationOutput(await getMoleCalculation(mole ?? ''))
    } catch {
      setMessage("Berekenen mislukt: zijn er antwoorden dit seizoen?")
    }
  }, [mole])

  const handleSubmission = useCallback(async () => {
    try {
      await applyMoleBonus(mole ?? '')
      setMoleCalculationOutput(undefined)
      setMessage("Punten toegekend.")
      onApplied()
    } catch {
      setMessage("Toepassen mislukt: werden de punten dit seizoen al toegekend?")
    }
  }, [mole, onApplied])

  const dataForSelect = useMemo(() => {
    return contestants.map((contestant) => {
      return contestant.name
    })
  }, [contestants])

  useEffect(() => {
    setMole(contestants[0]?.name ?? null)
  }, [contestants])

  return (<Paper withBorder p="md" >
    <Title order={4} mb="md">
      Punten berekenen voor molvragen.
    </Title>
    <Box mb="1rem">
      <Select maw="20rem" data={dataForSelect} value={mole} onChange={(value) => { setMole(value); setMoleCalculationOutput(undefined) }} />
    </Box>

    {molCalculationOutput != null && <Table.ScrollContainer minWidth={320}><Table>
      <Table.Thead>
        <Table.Tr>
          <Table.Th>Naam</Table.Th>
          <Table.Th>Oude score</Table.Th>
          <Table.Th>Nieuwe score</Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {molCalculationOutput.map((item) => (
          <Table.Tr key={item.user.id}>
            <Table.Td>{item.user.name}</Table.Td>
            <Table.Td>{item.oldScore}</Table.Td>
            <Table.Td>{item.newScore}</Table.Td>
          </Table.Tr>
        ))}
      </Table.Tbody>
    </Table></Table.ScrollContainer>}
    {message && <Text mb="sm">{message}</Text>}
    <Group justify="flex-end">
      <Button onClick={handleCalculation}>Berekenen</Button>
      {molCalculationOutput != null && <Button onClick={handleSubmission}>Toepassen</Button>}
    </Group>
  </Paper>)
};

export default MoleScoreCard;
