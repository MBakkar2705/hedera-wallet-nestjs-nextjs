import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import {
  createTopic,
  getMessages,
  sendMessage,
  type CreatedTopic,
  type SentMessage,
  type TopicMessage,
} from "@/lib/topics";
import {
  deferred,
  fill,
  getPanel,
  type User,
  signedInAs,
} from "@/lib/test-utils";
import TopicsPage from "./page";

jest.mock("@/lib/topics", () => ({
  ...jest.requireActual("@/lib/topics"),
  createTopic: jest.fn(),
  getMessages: jest.fn(),
  sendMessage: jest.fn(),
}));

const createTopicMock = jest.mocked(createTopic);
const getMessagesMock = jest.mocked(getMessages);
const sendMessageMock = jest.mocked(sendMessage);

const TOPIC_ERROR = "Enter a topic ID like 0.0.123456.";
const INVALID_TOPIC_IDS = ["", "abc", "0.0", "0.0.abc", "0.0.1.2"];

const SENT: SentMessage = {
  topicId: "0.0.100",
  message: "hello",
  transactionId: "0.0.5@1700000002.000000003",
  createdAt: "2026-12-01T10:02:00.000Z",
};

const MESSAGES: TopicMessage[] = [
  {
    id: 1,
    topicId: "0.0.100",
    message: "first message",
    transactionId: "0.0.5@1700000000.000000001",
    createdAt: "2026-12-01T10:00:00.000Z",
  },
  {
    id: 2,
    topicId: "0.0.100",
    message: "second message",
    transactionId: "0.0.5@1700000001.000000002",
    createdAt: "2026-12-01T10:01:00.000Z",
  },
];

const createPanel = () => within(getPanel("Create a topic"));
const publishPanel = () => within(getPanel("Publish a message"));
const readPanel = () => within(getPanel("Messages of a topic"));

// The date as the page shows it, with the spaces normalized the way Testing
// Library normalizes the text of the page.
function showsDate(isoDate: string) {
  return new Date(isoDate).toLocaleString().replace(/\s+/g, " ");
}

async function createWithMemo(user: User, memo: string) {
  await fill(user, createPanel().getByLabelText("Memo (optional)"), memo);
  await user.click(createPanel().getByRole("button", { name: "Create topic" }));
}

async function publish(user: User, topicId: string, message: string) {
  await fill(user, publishPanel().getByLabelText("Topic ID"), topicId);
  await fill(user, publishPanel().getByLabelText("Message"), message);
  await user.click(publishPanel().getByRole("button", { name: "Publish" }));
}

async function loadMessagesOf(user: User, topicId: string) {
  await fill(user, readPanel().getByLabelText("Topic ID"), topicId);
  await user.click(readPanel().getByRole("button", { name: "Load messages" }));
}

afterEach(() => {
  jest.resetAllMocks();
});

jest.mock("@/lib/auth", () => ({ useAuth: jest.fn() }));
const READ_ONLY =
  "Your account can only read. This action needs the writer role.";

// The forms are tested as a writer sees them. What a reader sees is at the end.
beforeEach(() => jest.mocked(useAuth).mockReturnValue(signedInAs(true)));

describe("TopicsPage", () => {
  it("shows the title and the three panels", () => {
    render(<TopicsPage />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Topics" }),
    ).toBeInTheDocument();
    expect(getPanel("Create a topic")).toBeInTheDocument();
    expect(getPanel("Publish a message")).toBeInTheDocument();
    expect(getPanel("Messages of a topic")).toBeInTheDocument();
  });

  describe("create a topic", () => {
    it("sends the memo without its spaces", async () => {
      createTopicMock.mockResolvedValue({ topicId: "0.0.100" });
      const user = userEvent.setup();
      render(<TopicsPage />);

      await createWithMemo(user, "  My topic  ");

      expect(createTopicMock).toHaveBeenCalledWith("My topic");
      await createPanel().findByText(/created/);
    });

    it("sends no memo when the field only has spaces", async () => {
      createTopicMock.mockResolvedValue({ topicId: "0.0.100" });
      const user = userEvent.setup();
      render(<TopicsPage />);

      await createWithMemo(user, "   ");

      expect(createTopicMock).toHaveBeenCalledWith(undefined);
      await createPanel().findByText(/created/);
    });

    it("shows the new topic with its memo", async () => {
      createTopicMock.mockResolvedValue({
        topicId: "0.0.100",
        memo: "My topic",
      });
      const user = userEvent.setup();
      render(<TopicsPage />);

      await createWithMemo(user, "My topic");

      expect(await createPanel().findByText(/created/)).toHaveTextContent(
        'Topic 0.0.100 created with the memo "My topic".',
      );
      expect(createPanel().getByText("Topic ID")).toBeInTheDocument();
      expect(
        createPanel().getByText("0.0.100", { selector: "code" }),
      ).toBeInTheDocument();
    });

    it("shows the new topic without a memo", async () => {
      createTopicMock.mockResolvedValue({ topicId: "0.0.101" });
      const user = userEvent.setup();
      render(<TopicsPage />);

      await createWithMemo(user, "");

      expect(await createPanel().findByText(/created/)).toHaveTextContent(
        /^Topic 0\.0\.101 created\.$/,
      );
    });

    it("fills the topic ID of the two other forms", async () => {
      createTopicMock.mockResolvedValue({ topicId: "0.0.100" });
      const user = userEvent.setup();
      render(<TopicsPage />);

      await createWithMemo(user, "");
      await createPanel().findByText(/created/);

      const publishField = publishPanel().getByLabelText("Topic ID");
      const readField = readPanel().getByLabelText("Topic ID");
      expect(publishField).toHaveValue("0.0.100");
      expect(readField).toHaveValue("0.0.100");
    });

    it("removes the messages of the previous topic", async () => {
      getMessagesMock.mockResolvedValue(MESSAGES);
      createTopicMock.mockResolvedValue({ topicId: "0.0.200" });
      const user = userEvent.setup();
      render(<TopicsPage />);
      await loadMessagesOf(user, "0.0.100");
      await readPanel().findByText("first message");

      await createWithMemo(user, "");
      await createPanel().findByText(/created/);

      expect(readPanel().queryByText("first message")).not.toBeInTheDocument();
    });

    it("disables the button while the topic is created", async () => {
      const request = deferred<CreatedTopic>();
      createTopicMock.mockReturnValue(request.promise);
      const user = userEvent.setup();
      render(<TopicsPage />);

      await createWithMemo(user, "");

      expect(
        createPanel().getByRole("button", { name: "Creating..." }),
      ).toBeDisabled();

      await act(async () => {
        request.resolve({ topicId: "0.0.100" });
      });

      expect(
        await createPanel().findByRole("button", { name: "Create topic" }),
      ).toBeEnabled();
    });

    it("shows the error of the backend and no topic", async () => {
      createTopicMock.mockRejectedValue(new ApiError(500, "Hedera is down."));
      const user = userEvent.setup();
      render(<TopicsPage />);

      await createWithMemo(user, "");

      expect(await createPanel().findByRole("alert")).toHaveTextContent(
        "Hedera is down.",
      );
      expect(createPanel().queryByText(/created/)).not.toBeInTheDocument();
    });
  });

  describe("publish a message", () => {
    it.each(INVALID_TOPIC_IDS)("refuses the topic ID %j", async (id) => {
      const user = userEvent.setup();
      render(<TopicsPage />);

      await publish(user, id, "hello");

      expect(publishPanel().getByRole("alert")).toHaveTextContent(TOPIC_ERROR);
      expect(sendMessageMock).not.toHaveBeenCalled();
    });

    it.each(["", "   "])("refuses the message %j", async (message) => {
      const user = userEvent.setup();
      render(<TopicsPage />);

      await publish(user, "0.0.100", message);

      expect(publishPanel().getByRole("alert")).toHaveTextContent(
        "Enter a message.",
      );
      expect(sendMessageMock).not.toHaveBeenCalled();
    });

    it("checks the topic ID before the message", async () => {
      const user = userEvent.setup();
      render(<TopicsPage />);

      await publish(user, "abc", "");

      expect(publishPanel().getByRole("alert")).toHaveTextContent(TOPIC_ERROR);
    });

    it("sends the topic ID and the message without their spaces", async () => {
      sendMessageMock.mockResolvedValue(SENT);
      getMessagesMock.mockResolvedValue(MESSAGES);
      const user = userEvent.setup();
      render(<TopicsPage />);

      await publish(user, " 0.0.100 ", "  hello  ");

      expect(sendMessageMock).toHaveBeenCalledWith("0.0.100", "hello");
      await publishPanel().findByText("Message published to topic 0.0.100.");
    });

    it("shows the result and empties the message field", async () => {
      sendMessageMock.mockResolvedValue(SENT);
      getMessagesMock.mockResolvedValue(MESSAGES);
      const user = userEvent.setup();
      render(<TopicsPage />);

      await publish(user, "0.0.100", "hello");

      expect(
        await publishPanel().findByText("Message published to topic 0.0.100."),
      ).toBeInTheDocument();
      expect(publishPanel().getByText("Transaction ID")).toBeInTheDocument();
      expect(publishPanel().getByText(SENT.transactionId)).toBeInTheDocument();
      expect(publishPanel().getByLabelText("Message")).toHaveValue("");
    });

    it("then shows the messages of the topic", async () => {
      sendMessageMock.mockResolvedValue(SENT);
      getMessagesMock.mockResolvedValue(MESSAGES);
      const user = userEvent.setup();
      render(<TopicsPage />);

      await publish(user, "0.0.100", "hello");

      expect(await readPanel().findByText("first message")).toBeInTheDocument();
      expect(getMessagesMock).toHaveBeenCalledWith("0.0.100");
      expect(readPanel().getByLabelText("Topic ID")).toHaveValue("0.0.100");
    });

    it("keeps the result when the messages cannot be loaded", async () => {
      sendMessageMock.mockResolvedValue(SENT);
      getMessagesMock.mockRejectedValue(new ApiError(500, "Server error."));
      const user = userEvent.setup();
      render(<TopicsPage />);

      await publish(user, "0.0.100", "hello");

      expect(await readPanel().findByRole("alert")).toHaveTextContent(
        "Server error.",
      );
      expect(
        publishPanel().getByText("Message published to topic 0.0.100."),
      ).toBeInTheDocument();
    });

    it("shows the error of the backend and keeps the message", async () => {
      sendMessageMock.mockRejectedValue(new ApiError(404, "Topic not found."));
      const user = userEvent.setup();
      render(<TopicsPage />);

      await publish(user, "0.0.100", "hello");

      expect(await publishPanel().findByRole("alert")).toHaveTextContent(
        "Topic not found.",
      );
      expect(publishPanel().getByLabelText("Message")).toHaveValue("hello");
      expect(getMessagesMock).not.toHaveBeenCalled();
    });

    it("disables the button while the message is sent", async () => {
      const request = deferred<SentMessage>();
      sendMessageMock.mockReturnValue(request.promise);
      getMessagesMock.mockResolvedValue([]);
      const user = userEvent.setup();
      render(<TopicsPage />);

      await publish(user, "0.0.100", "hello");

      expect(
        publishPanel().getByRole("button", { name: "Publishing..." }),
      ).toBeDisabled();

      await act(async () => {
        request.resolve(SENT);
      });

      expect(
        await publishPanel().findByRole("button", { name: "Publish" }),
      ).toBeEnabled();
    });
  });

  describe("read the messages of a topic", () => {
    it.each(INVALID_TOPIC_IDS)("refuses the topic ID %j", async (id) => {
      const user = userEvent.setup();
      render(<TopicsPage />);

      await loadMessagesOf(user, id);

      expect(readPanel().getByRole("alert")).toHaveTextContent(TOPIC_ERROR);
      expect(getMessagesMock).not.toHaveBeenCalled();
    });

    it("loads the messages of the topic without its spaces", async () => {
      getMessagesMock.mockResolvedValue(MESSAGES);
      const user = userEvent.setup();
      render(<TopicsPage />);

      await loadMessagesOf(user, " 0.0.100 ");

      expect(getMessagesMock).toHaveBeenCalledWith("0.0.100");
      await readPanel().findByText("first message");
    });

    it("shows the number of messages and each message", async () => {
      getMessagesMock.mockResolvedValue(MESSAGES);
      const user = userEvent.setup();
      render(<TopicsPage />);

      await loadMessagesOf(user, "0.0.100");

      await readPanel().findByText("first message");
      expect(readPanel().getByText("0.0.100").parentElement).toHaveTextContent(
        "Topic 0.0.100: 2 messages",
      );
      for (const item of MESSAGES) {
        expect(readPanel().getByText(item.message)).toBeInTheDocument();
        expect(readPanel().getByText(item.transactionId)).toBeInTheDocument();
        expect(readPanel().getByText(showsDate(item.createdAt))).toBeVisible();
      }
    });

    it("uses the singular for one message", async () => {
      getMessagesMock.mockResolvedValue([MESSAGES[0]]);
      const user = userEvent.setup();
      render(<TopicsPage />);

      await loadMessagesOf(user, "0.0.100");

      await readPanel().findByText("first message");
      expect(readPanel().getByText("0.0.100").parentElement).toHaveTextContent(
        /^Topic 0\.0\.100: 1 message$/,
      );
    });

    it("explains that a topic can have no message", async () => {
      getMessagesMock.mockResolvedValue([]);
      const user = userEvent.setup();
      render(<TopicsPage />);

      await loadMessagesOf(user, "0.0.100");

      expect(
        await readPanel().findByText(
          "No message is stored for this topic. Only the messages published through this application appear here.",
        ),
      ).toBeInTheDocument();
      expect(readPanel().getByText("0.0.100").parentElement).toHaveTextContent(
        "Topic 0.0.100: 0 messages",
      );
    });

    it("disables the button while the messages are loaded", async () => {
      const request = deferred<TopicMessage[]>();
      getMessagesMock.mockReturnValue(request.promise);
      const user = userEvent.setup();
      render(<TopicsPage />);

      await loadMessagesOf(user, "0.0.100");

      expect(
        readPanel().getByRole("button", { name: "Loading..." }),
      ).toBeDisabled();

      await act(async () => {
        request.resolve(MESSAGES);
      });

      expect(
        await readPanel().findByRole("button", { name: "Load messages" }),
      ).toBeEnabled();
    });

    it("replaces the messages by the error of the backend", async () => {
      getMessagesMock.mockResolvedValueOnce(MESSAGES);
      getMessagesMock.mockRejectedValueOnce(new ApiError(500, "Server error."));
      const user = userEvent.setup();
      render(<TopicsPage />);
      await loadMessagesOf(user, "0.0.100");
      await readPanel().findByText("first message");

      await user.click(
        readPanel().getByRole("button", { name: "Load messages" }),
      );

      expect(await readPanel().findByRole("alert")).toHaveTextContent(
        "Server error.",
      );
      expect(readPanel().queryByText("first message")).not.toBeInTheDocument();
    });
  });

  describe("for a reader", () => {
    beforeEach(() => jest.mocked(useAuth).mockReturnValue(signedInAs(false)));

    it.each(["Create a topic", "Publish a message"])(
      "shows a message instead of the form: %s",
      (title) => {
        render(<TopicsPage />);

        const panel = within(getPanel(title));
        expect(panel.getByText(READ_ONLY)).toBeInTheDocument();
        expect(panel.queryByRole("button")).not.toBeInTheDocument();
        expect(panel.queryByRole("textbox")).not.toBeInTheDocument();
      },
    );

    it("can still read the messages of a topic", () => {
      render(<TopicsPage />);

      expect(
        readPanel().getByRole("button", { name: "Load messages" }),
      ).toBeEnabled();
      expect(readPanel().queryByText(READ_ONLY)).not.toBeInTheDocument();
    });
  });
});
