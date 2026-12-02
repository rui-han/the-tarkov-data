import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DataError from "@/components/layout/DataError";
import { GameModeProvider, STORAGE_KEY } from "@/contexts/GameModeContext";
import { TarkovFetchError } from "@/lib/tarkovApi";

const renderError = (error: unknown) =>
  render(
    <GameModeProvider>
      <DataError error={error} what="tasks" />
    </GameModeProvider>,
  );

beforeEach(() => window.localStorage.clear());

describe("DataError", () => {
  it("offers a way back when a mode's file does not exist", async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(STORAGE_KEY, "pvp-season");
    renderError(new TarkovFetchError("missing", 404));

    expect(
      await screen.findByText("No PvP Season data right now"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Switch to PvP" }));
    await waitFor(() =>
      expect(window.localStorage.getItem(STORAGE_KEY)).toBe("regular"),
    );
  });

  it("shows the plain message for other failures", async () => {
    window.localStorage.setItem(STORAGE_KEY, "pvp-season");
    renderError(new TarkovFetchError("down", 503));

    expect(
      await screen.findByText("Failed to load tasks. Please try again later."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("shows the plain message for a 404 in the default mode", () => {
    renderError(new TarkovFetchError("missing", 404));

    expect(
      screen.getByText("Failed to load tasks. Please try again later."),
    ).toBeInTheDocument();
  });
});
