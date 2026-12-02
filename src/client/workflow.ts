import type { Message, Step } from "../shared";

const stages = [
  {
    id: "verify_identity",
    name: "Verify identity",
    sub: "Confirm account access",
  },
  {
    id: "get_subscription",
    name: "Check subscription",
    sub: "Resolve plan & entitlements",
  },
  {
    id: "get_contract",
    name: "Validate contract",
    sub: "Check status & eligibility",
  },
  {
    id: "retrieve_policies",
    name: "Find the right guidance",
    sub: "Retrieve tier-specific policies",
  },
  {
    id: "resolution",
    name: "Resolve or take action",
    sub: "Answer, act, or hand off",
  },
];

export function workflowFor(message?: Message) {
  if (
    message?.steps?.some((step) =>
      ["understand_request", "interpret_request"].includes(step.id),
    ) &&
    !message.steps.some((step) => step.id === "verify_identity")
  ) {
    const understanding =
      message.steps.find((step) => step.id === "understand_request") ||
      message.steps.find((step) => step.id === "interpret_request");
    return [
      {
        id: "understand_request",
        name: "Understand your request",
        sub: "Find the right next step",
        status: understanding?.status,
      },
      {
        id: "resolution",
        name:
          message.resolution === "clarification"
            ? "Ask a focused question"
            : "Continue the conversation",
        sub: "No account changes requested",
        status: message.interrupted
          ? ("error" as const)
          : message.content
            ? ("done" as const)
            : undefined,
      },
    ];
  }
  return stages.map((stage) => {
    let status: Step["status"] | undefined;
    if (stage.id !== "resolution") {
      status = message?.steps?.find((step) => step.id === stage.id)?.status;
    } else if (message?.interrupted) {
      status = "error";
    } else if (
      message?.steps?.some(
        (step) =>
          step.status === "running" &&
          [
            "execute_action",
            "generate_answer",
            "create_handoff",
            "verify_grounding",
          ].includes(step.id),
      )
    ) {
      status = "running";
    } else if (message?.content) {
      status = message.escalated ? "error" : "done";
    }
    if (message?.interrupted && status === "running") status = "error";
    return { ...stage, status };
  });
}
