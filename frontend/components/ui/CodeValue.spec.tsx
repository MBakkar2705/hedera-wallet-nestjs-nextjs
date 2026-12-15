import { act, fireEvent, render, screen } from "@testing-library/react";
import { CodeValue } from "./CodeValue";

const VALUE = "0.0.5";
const DELAY_MS = 2500;

let writeText: jest.Mock;

beforeEach(() => {
  jest.useFakeTimers();
  writeText = jest.fn().mockResolvedValue(undefined);
  // jsdom has no clipboard.
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText },
    configurable: true,
  });
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
  Reflect.deleteProperty(navigator, "clipboard");
});

async function clickCopy(): Promise<void> {
  await act(async () => {
    fireEvent.click(screen.getByRole("button"));
  });
}

function wait(ms: number): void {
  act(() => {
    jest.advanceTimersByTime(ms);
  });
}

describe("CodeValue", () => {
  it("shows the label, the value and a Copy button", () => {
    render(<CodeValue label="Account ID" value={VALUE} />);

    expect(screen.getByText("Account ID")).toBeInTheDocument();
    expect(screen.getByText(VALUE)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy" })).toBeInTheDocument();
  });

  it("shows the warning only when there is one", () => {
    const { rerender } = render(
      <CodeValue label="Key" value={VALUE} warning="Careful" />,
    );
    expect(screen.getByText("Careful")).toBeInTheDocument();

    rerender(<CodeValue label="Key" value={VALUE} />);
    expect(screen.queryByText("Careful")).not.toBeInTheDocument();
  });

  it("copies the value and says so", async () => {
    render(<CodeValue label="Account ID" value={VALUE} />);

    await clickCopy();

    expect(writeText).toHaveBeenCalledWith(VALUE);
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();
  });

  it("goes back to Copy after 2.5 seconds", async () => {
    render(<CodeValue label="Account ID" value={VALUE} />);
    await clickCopy();

    wait(DELAY_MS - 1);
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();

    wait(1);
    expect(screen.getByRole("button", { name: "Copy" })).toBeInTheDocument();
  });

  it("restarts the delay when it is copied again", async () => {
    render(<CodeValue label="Account ID" value={VALUE} />);

    await clickCopy();
    wait(2000);
    await clickCopy();
    wait(2000);
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();

    wait(500);
    expect(screen.getByRole("button", { name: "Copy" })).toBeInTheDocument();
  });

  it("tells how to copy by hand when the copy is refused", async () => {
    writeText.mockRejectedValueOnce(new Error("denied"));
    render(<CodeValue label="Account ID" value={VALUE} />);

    await clickCopy();

    expect(screen.getByRole("status")).toHaveTextContent(
      "Could not copy. Select the text and press Ctrl+C.",
    );
    expect(screen.getByRole("button", { name: "Copy" })).toBeInTheDocument();

    wait(DELAY_MS);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("says the same when the browser has no clipboard", async () => {
    Reflect.deleteProperty(navigator, "clipboard");
    render(<CodeValue label="Account ID" value={VALUE} />);

    await clickCopy();

    expect(screen.getByRole("status")).toHaveTextContent("Could not copy.");
  });

  it("clears its timer when it is removed from the page", async () => {
    const setTimer = jest.spyOn(globalThis, "setTimeout");
    const clearTimer = jest.spyOn(globalThis, "clearTimeout");
    const { unmount } = render(<CodeValue label="Account ID" value={VALUE} />);

    await clickCopy();
    const index = setTimer.mock.calls.findIndex(([, ms]) => ms === DELAY_MS);
    expect(index).toBeGreaterThanOrEqual(0);
    const timer = setTimer.mock.results[index].value;

    unmount();

    expect(clearTimer).toHaveBeenCalledWith(timer);
  });
});
