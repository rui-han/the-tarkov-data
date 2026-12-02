"use client";

import { Alert, AlertTitle, Box, Button } from "@mui/material";
import { useGameMode } from "@/contexts/GameModeContext";
import {
  DEFAULT_GAME_MODE,
  GAME_MODE_LABELS,
  isNotFoundError,
} from "@/lib/tarkovApi";

/**
 * What a data page shows when its data could not be loaded. A file that does
 * not exist (404) in a mode other than PvP usually means that mode has no data
 * right now (no season running); the chosen mode is remembered across visits,
 * so the way back is one click away instead of a dead end.
 */
export default function DataError({
  error,
  what,
}: {
  error: unknown;
  /** plural noun for the message, e.g. "tasks" or "hideout data" */
  what: string;
}) {
  const { gameMode, setGameMode } = useGameMode();

  if (isNotFoundError(error) && gameMode !== DEFAULT_GAME_MODE) {
    const label = GAME_MODE_LABELS[gameMode].full;
    const home = GAME_MODE_LABELS[DEFAULT_GAME_MODE].full;

    return (
      <Box sx={{ p: 4 }}>
        <Alert
          severity="info"
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => setGameMode(DEFAULT_GAME_MODE)}
            >
              Switch to {home}
            </Button>
          }
        >
          <AlertTitle>No {label} data right now</AlertTitle>
          The {what} for {label} are not published at the moment
          {gameMode === "pvp-season" ? " (a season may not be running)" : ""}.
          Your choice is remembered, so switch back to {home} to keep browsing.
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 4 }}>
      <Alert severity="error">
        Failed to load {what}. Please try again later.
      </Alert>
    </Box>
  );
}
