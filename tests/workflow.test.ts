import { describe, expect, it } from "vitest";
import { workflowFor } from "../src/client/workflow";
import type { Message, Step } from "../src/shared";

function response(steps: Step[], extra: Partial<Message> = {}): Message {
  return {
    id: "response",
    role: "assistant",
    content: "",
    createdAt: "2026-12-01T00:00:00Z",
    steps,
    ...extra,
  };
}
describe("Customer-visible workflow", () => {
  it("keeps five stages even when the server emits additional verification tools", () => {
    const steps = [
      "verify_identity",
      "get_subscription",
      "get_contract",
      "retrieve_policies",
      "verify_grounding",
      "generate_answer",
    ].map((id) => ({
      id,
      name: id,
      status: "done" as const,
      detail: "Complete",
    }));
    const workflow = workflowFor(
      response(steps, { content: "Verified answer" }),
    );
    expect(workflow).toHaveLength(5);
    expect(workflow.filter((stage) => stage.status === "done")).toHaveLength(5);
  });
  it("shows answer generation as running before the first answer arrives", () => {
    expect(
      workflowFor(
        response([
          {
            id: "generate_answer",
            name: "Generate answer",
            status: "running",
            detail: "Waiting",
          },
        ]),
      ).at(-1)?.status,
    ).toBe("running");
  });
  it("does not claim completion or keep a spinner after interruption", () => {
    const workflow = workflowFor(
      response(
        [
          {
            id: "retrieve_policies",
            name: "Retrieve",
            status: "running",
            detail: "Waiting",
          },
        ],
        { content: "Partial", interrupted: true },
      ),
    );
    expect(workflow.some((stage) => stage.status === "running")).toBe(false);
    expect(workflow.at(-1)?.status).toBe("error");
  });
  it("shows a specialist handoff as requiring attention", () => {
    expect(
      workflowFor(
        response([], { content: "Review required", escalated: true }),
      ).at(-1)?.status,
    ).toBe("error");
  });
});
